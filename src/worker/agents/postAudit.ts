import { z } from "zod";
import { ChangeLog, LinkProposal, PageDoc, PostAudit } from "@/lib/models";
import { validateProposals, pageKey, MAX_LINKS_PER_PAGE, type SourcePage } from "@/lib/linkRules";
import { placeholdersIn, selectCandidates, missingQueries, sameUrl, unsupportedNumbers, type Candidate, type PageQ } from "@/lib/postAudit";
import { knowledgeFor } from "@/lib/knowledge";
import { askClaudeJson } from "../drivers/claudeWeb";
import { readSerp } from "../drivers/serp";
import { readPage } from "../drivers/pageReader";
import { updatePost } from "../drivers/wordpress";
import { J, str, strs, type Ctx } from "./common";

// ───────────────────────── 9. AUDIT POST AGENT ─────────────────────────
const MIN_IMPRESSIONS = () => Number(process.env.POST_AUDIT_MIN_IMPRESSIONS ?? 50) || 50;
const MAX_COMPETITORS = 3;
const MAX_LINK_SOURCES = 3;

const AuditSchema = z.object({
  searchIntent: z.object({ kind: str, summary: str }).default({ kind: "", summary: "" }),
  intentGap: str, // vì sao chưa vào Top 3 so với đối thủ
  contentGaps: strs, // luận điểm/entity/số liệu/cấu trúc đối thủ có mà bài thiếu
  eeatAio: strs, // điểm yếu E-E-A-T & AI Overview readiness
  titleProposal: z.object({ needed: z.boolean().default(false), proposal: str, reason: str }).default({ needed: false, proposal: "", reason: "" }),
  outlineAdditions: z.array(z.object({ afterHeading: str, newHeading: str, note: str, entities: strs })).default([]),
  cannibalActions: z.array(z.object({ query: str, action: str, note: str })).default([]),
});

const EditSchema = z.object({
  outlineUpdate: strs,
  additions: z.array(z.object({ afterHeading: str, heading: str, html: str })).default([]),
  entitiesUsed: strs,
  needsInternalData: strs,
});

const LinkSchema = z.object({ links: z.array(z.object({ anchor: str, context: str })).default([]) });

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const tokens = (s: string) => new Set(s.toLowerCase().normalize("NFC").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2));

/** Phân tích sâu MỘT URL (input.url): báo cáo 9.3 + nội dung cần bổ sung 9.4 + kế hoạch internal link. KHÔNG sửa gì, chờ duyệt. */
export async function postAudit(ctx: Ctx) {
  const { job, project, log } = ctx;
  const url: string = job.input?.url;
  if (!url) throw new Error("Thiếu URL cần audit");

  const pages = (await PageDoc.find({ projectId: project._id }).lean()) as any[];
  const pq: PageQ[] = pages.map((p) => ({ url: p.url, title: p.title, queries: p.queries || [] }));
  const cand: Candidate | undefined = selectCandidates(pq, { minImpressions: MIN_IMPRESSIONS(), max: 1000 }).find((c) => sameUrl(c.url, url));
  if (!cand) throw new Error(`${url} không còn trong nhóm Top 4–15 có hiển thị đủ cao (≥ ${MIN_IMPRESSIONS()}). Nhập lại dữ liệu GSC mới nhất.`);
  log(`Audit ${url} — từ khoá chính "${cand.main.q}" (vị trí ${cand.main.position.toFixed(1)}, ${cand.main.impressions} hiển thị)`);

  // ── đọc bài hiện tại ──
  const info = await readPage(url, { log });
  if (info.error || !info.paragraphs.length) throw new Error(`Không đọc được nội dung bài: ${info.error || "rỗng"}`);
  const fullText = info.paragraphs.join("\n");
  const missing = missingQueries(fullText, [cand.main, ...cand.secondary]);

  // ── SERP + đối thủ Top 10 (đọc 3 đối thủ đầu, không phải trang của mình) ──
  log(`Đọc SERP cho "${cand.main.q}"`);
  const serp = await readSerp(cand.main.q, log);
  const own = host(url);
  const comps: any[] = [];
  for (const o of serp.organic.filter((o) => host(o.url) && host(o.url) !== own).slice(0, MAX_COMPETITORS)) {
    log(`Đọc đối thủ #${o.position}: ${o.url}`);
    const p = await readPage(o.url, { light: true, log });
    if (!p.error) comps.push({ position: o.position, url: o.url, title: p.title, wordCount: p.wordCount, headings: p.headings.slice(0, 40), schemaTypes: p.schemaTypes });
  }

  const ga4 = (pages.find((p) => sameUrl(p.url, url)) as any)?.ga4;
  const ga4Line = ga4 ? `GA4 (${ga4.organic ? "lượng truy cập tự nhiên" : "tất cả kênh"}, 3 tháng): ${ga4.views} lượt xem, ${ga4.users} người dùng, thời gian tương tác TB ${ga4.engagementSeconds}s, ${ga4.keyEvents} sự kiện quan trọng. Nếu thời gian tương tác thấp hoặc ít sự kiện quan trọng, hãy xét lại chất lượng đoạn mở đầu, CTA và độ khớp intent.` : "";
  const knowledge = await knowledgeFor("writer", `${cand.main.q} ${url}`);
  const sourceText = [fullText, knowledge, J(serp, 8000), J(comps, 8000)].join("\n");
  const headings = info.headings.map((h) => `H${h.level}: ${h.text}`);

  // ── 9.3: báo cáo audit ──
  const ctrNote = cand.lowCtr ? `CTR ${(cand.main.ctr * 100).toFixed(1)}% THẤP hơn mức kỳ vọng ${(cand.expectedCtr * 100).toFixed(1)}% cho vị trí ${Math.round(cand.main.position)} → nên đề xuất Title mới để tăng CTR.` : "CTR không thấp bất thường → chỉ đề xuất Title mới nếu thật sự cần.";
  const auditPrompt = `Bạn là Chuyên gia Chiến lược SEO & Content Audit cấp cao (Data-Driven SEO, Semantic SEO). Mục tiêu: đưa từ khoá tiềm năng của bài đã xuất bản lên Top 1–3. Không nhồi nhét từ khoá; bổ sung dựa trên ngữ nghĩa tự nhiên, giải quyết trọn vẹn vấn đề người dùng.
URL: ${url}
DỮ LIỆU GSC (3 tháng): truy vấn chính "${cand.main.q}" — vị trí ${cand.main.position.toFixed(1)}, ${cand.main.impressions} hiển thị, ${cand.main.clicks} click, CTR ${(cand.main.ctr * 100).toFixed(2)}%. ${ctrNote}
Truy vấn phụ tiềm năng: ${J(cand.secondary.map((q) => ({ q: q.q, pos: Math.round(q.position * 10) / 10, impr: q.impressions })), 2500)}
Truy vấn nhiều hiển thị nhưng CHƯA có trong bài: ${J(missing.map((q) => q.q), 1500)}
${ga4Line}
Cannibalization do hệ thống phát hiện (cùng truy vấn nhiều URL): ${J(cand.conflicts, 2500)} → với mỗi truy vấn xung đột hãy đề xuất URL giữ lại (Primary) và cách xử lý URL phụ: merge, redirect hoặc adjust_intent.
BÀI HIỆN TẠI: title="${info.title}" h1="${info.h1}" ~${info.wordCount} từ. Heading: ${J(headings, 2500)}
Đoạn mở đầu & vài đoạn đầu: ${J(info.paragraphs.slice(0, 6), 3000)}
TOP SERP THẬT: ${J(serp.organic.slice(0, 10).map((o) => ({ pos: o.position, title: o.title, url: o.url })), 2500)} | PAA: ${J(serp.paa, 1200)} | Tính năng SERP: ${J(serp.features)}
ĐỐI THỦ ĐÃ ĐỌC (cấu trúc): ${J(comps, 6000)}${await brandNote(knowledge)}

Phân tích: (1) Search intent thực tế (Informational/Commercial/Transactional/cần công cụ-bảng-biểu mẫu); (2) Content Gap — luận điểm, entity, số liệu, cấu trúc (H2/H3, FAQ, bảng) đối thủ Top 1–3 có mà bài thiếu hoặc viết sơ sài; (3) E-E-A-T & AI Overview readiness: có trải nghiệm thực tế, số liệu dẫn chứng rõ, câu trả lời trực diện (Direct Answer) chưa; (4) Title mới nếu cần; (5) mục cần bổ sung: mỗi mục nói rõ CHÈN SAU heading nào — afterHeading phải là chữ NGUYÊN VĂN một heading có trong danh sách heading ở trên.
JSON: {"searchIntent":{"kind":"","summary":""},"intentGap":"tóm tắt ngắn vì sao chưa vào Top 3","contentGaps":[],"eeatAio":[],"titleProposal":{"needed":false,"proposal":"≤65 ký tự, chứa từ khoá chính","reason":""},"outlineAdditions":[{"afterHeading":"heading có sẵn","newHeading":"H2/H3 mới","note":"cần viết gì","entities":[]}],"cannibalActions":[{"query":"","action":"keep_primary|merge|redirect|adjust_intent","note":""}]}`;
  const rep = await askClaudeJson(auditPrompt, AuditSchema, log);

  const known = new Set(info.headings.map((h) => h.text.trim().toLowerCase()));
  const goodAdds = rep.outlineAdditions.filter((a) => known.has(a.afterHeading.trim().toLowerCase()));
  const warnings: string[] = [];
  if (goodAdds.length < rep.outlineAdditions.length) warnings.push(`Bỏ ${rep.outlineAdditions.length - goodAdds.length} mục bổ sung vì "afterHeading" không khớp heading nào trong bài`);

  // ── 9.4: viết nội dung chi tiết ──
  let edit = { outlineUpdate: [] as string[], additions: [] as { afterHeading: string; heading: string; html: string }[], entitiesUsed: [] as string[], needsInternalData: [] as string[] };
  if (goodAdds.length) {
    const editPrompt = `Bạn là Biên tập viên Nội dung SEO cấp cao (Semantic SEO, Entity-based SEO, E-E-A-T). Dựa trên kết quả audit, VIẾT CHI TIẾT từng phần nội dung cần bổ sung cho bài mục tiêu để giải quyết trọn vẹn Search Intent và vượt đối thủ Top 1–3.
URL: ${url}
Từ khoá chính & phụ (GSC): ${J([cand.main.q, ...cand.secondary.map((q) => q.q)], 1500)}. Từ khoá có hiển thị cao nhưng chưa có trong bài: ${J(missing.map((q) => q.q), 1000)}
Luận điểm/Content Gap cần bổ sung: ${J({ intentGap: rep.intentGap, contentGaps: rep.contentGaps, eeatAio: rep.eeatAio }, 3500)}
Các mục cần viết (afterHeading = chèn vào cuối phần của heading đó): ${J(goodAdds, 3500)}
Văn phong bài gốc (phân tích giọng văn, cách xưng hô, độ sâu chuyên môn): ${J(info.paragraphs.slice(0, 10), 3500)}
Heading bài gốc: ${J(headings, 2000)}${await brandNote(knowledge)}

NGUYÊN TẮC:
1. Answer-First: ngay dưới mỗi H2/H3 dạng câu hỏi hoặc định nghĩa, câu đầu đi thẳng vào câu trả lời cốt lõi 40–60 từ, súc tích, không rào đón. Chuyển đoạn dài thành bullet, danh sách đánh số (quy trình) hoặc bảng HTML (so sánh ưu/nhược, thông số, chi phí). Bảng phải có câu giới thiệu ngữ cảnh.
2. Dùng tự nhiên từ khoá phụ, từ đồng nghĩa và entity liên quan; KHÔNG nhồi từ khoá.
3. Experience: viết như người trực tiếp triển khai ("Trong quá trình triển khai thực tế…", "Một lỗi phổ biến…") nhưng KHÔNG bịa trải nghiệm hay case cụ thể.
4. ZERO HALLUCINATION: tuyệt đối không bịa số liệu thống kê hoặc trích dẫn. CHỈ dùng dữ kiện có trong: bài gốc, tài liệu nội bộ SAPP ở trên, dữ liệu SERP/đối thủ đã cung cấp. Chỗ cần số liệu nội bộ, case study, hình ảnh thực tế của doanh nghiệp mà không có trong nguồn: đặt đúng thẻ [CHÈN DỮ LIỆU THỰC TẾ: mô tả loại số liệu/ảnh/case cần điền].
5. Khớp văn phong bài gốc, không chắp vá, không lặp ý đã có. KHÔNG đặt internal link/anchor trong nội dung này (link do kế hoạch riêng xử lý).
6. Mỗi html là HTML sạch (h2/h3/p/ul/ol/table, không <html>/<body>), bắt đầu bằng heading mới.
JSON: {"outlineUpdate":["Chèn sau H2 '…': thêm H2/H3 …"],"additions":[{"afterHeading":"nguyên văn heading có sẵn","heading":"heading mới","html":"…"}],"entitiesUsed":[],"needsInternalData":["vị trí cần đội nội bộ bổ sung số liệu/ảnh thực tế"]}`;
    edit = await askClaudeJson(editPrompt, EditSchema, log);
  }
  const additions = edit.additions.filter((a) => a.html.trim() && known.has(a.afterHeading.trim().toLowerCase()));
  const addedHtml = additions.map((a) => a.html).join("\n");
  const bad = unsupportedNumbers(addedHtml, sourceText);
  if (bad.length) warnings.push(`Số liệu trong nội dung mới KHÔNG có trong nguồn đã đọc — kiểm tra hoặc xoá: ${bad.join(", ")}`);
  if (/<a\b/i.test(addedHtml)) warnings.push("Nội dung mới có chứa link — link phải đi theo kế hoạch internal link, hãy xem lại");

  // ── lưu kế hoạch ──
  await PostAudit.deleteMany({ projectId: project._id, url, status: { $in: ["proposed", "rejected", "failed"] } });
  const batch = new Date().toISOString();
  const doc = await PostAudit.create({
    projectId: project._id,
    url,
    batch,
    main: cand.main,
    secondary: cand.secondary,
    conflicts: cand.conflicts.map((c) => ({ ...c, ...(rep.cannibalActions.find((a) => a.query.toLowerCase() === c.query.toLowerCase()) ?? {}) })),
    report: { searchIntent: rep.searchIntent, intentGap: rep.intentGap, contentGaps: rep.contentGaps, eeatAio: rep.eeatAio, missingQueries: missing.map((q) => q.q), lowCtr: cand.lowCtr, expectedCtr: cand.expectedCtr, competitors: comps.map((c) => ({ position: c.position, url: c.url, wordCount: c.wordCount })) },
    title: { needed: rep.titleProposal.needed && !!rep.titleProposal.proposal, current: info.title, proposal: rep.titleProposal.proposal, reason: rep.titleProposal.reason },
    additions,
    outlineUpdate: edit.outlineUpdate,
    checklist: { entities: edit.entitiesUsed, needsInternalData: edit.needsInternalData },
    warnings,
  });

  // ── Bước 4: internal link về URL này (qua luật cứng của Audit Internal Link) ──
  const linkBatch = `post-audit:${doc._id}`;
  const added = await proposeInboundLinks(ctx, cand, pages, linkBatch);
  await PostAudit.updateOne({ _id: doc._id }, { linkBatch: added ? linkBatch : "" });
  log(`Xong audit ${url}: ${additions.length} mục nội dung, ${placeholdersIn(addedHtml).length} chỗ cần số liệu thực tế, ${added} link đề xuất. Chờ phê duyệt ở trang Audit Post.`);
}

const brandNote = async (knowledge: string) => (knowledge ? `\n${knowledge}` : "");

/** Tìm bài liên quan trên web để trỏ internal link về URL cần đẩy Top; đề xuất phải qua validateProposals. */
async function proposeInboundLinks(ctx: Ctx, cand: Candidate, pages: any[], batch: string): Promise<number> {
  const { project, log } = ctx;
  const want = tokens(cand.main.q);
  const ranked = pages
    .filter((p) => !sameUrl(p.url, cand.url))
    .map((p) => {
      const t = tokens(`${p.url.split("/").filter(Boolean).pop() ?? ""} ${(p.queries || []).map((q: any) => q.q).join(" ")}`);
      return { p, score: [...want].filter((w) => t.has(w)).length };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_LINK_SOURCES);
  if (!ranked.length) { log("Chưa tìm thấy bài liên quan để đề xuất link"); return 0; }

  const loaded = new Map<string, SourcePage>();
  const all: any[] = [];
  for (const { p } of ranked) {
    log(`Đọc bài nguồn cho link: ${p.url}`);
    const info = await readPage(p.url, { log });
    if (info.error || !info.paragraphs.length) { log(`  bỏ qua (${info.error || "không có nội dung"})`); continue; }
    if (info.links.some((l) => pageKey(l.href) === pageKey(cand.url))) { log("  đã có link tới URL đích — bỏ qua"); continue; }
    loaded.set(pageKey(p.url), { url: p.url, title: info.title, paragraphs: info.paragraphs, existingLinks: info.links });
    const prompt = `Bạn là Audit Post Agent. Tìm MỘT chỗ có ngữ cảnh phù hợp trong bài nguồn để đặt internal link tới URL đích.
Quy tắc: anchor tự nhiên, đúng ngữ cảnh trang đích, là cụm từ CÓ SẴN NGUYÊN VĂN trong đoạn (không sửa chữ để ép chèn); không dùng đoạn mở đầu (đoạn số 0, ~100 chữ đầu); không nằm trong heading; không đè link hiện có; không link tới chính bài nguồn.
Anchor đa dạng (exact/partial match hoặc cụm tự nhiên), tránh lặp đúng từ khoá chính.
BÀI NGUỒN: ${p.url}
Các đoạn (đánh số): ${J(info.paragraphs.slice(0, 40).map((t, i) => `${i}: ${t}`), 9000)}
Link hiện có (không đè): ${J(info.links.slice(0, 40))}
URL ĐÍCH: ${cand.url} — từ khoá "${cand.main.q}" (vị trí ${cand.main.position.toFixed(1)}), từ khoá phụ ${J(cand.secondary.slice(0, 4).map((q) => q.q))}
Không có chỗ phù hợp thì trả links rỗng. Tối đa 1 link.
JSON: {"links":[{"anchor":"cụm nguyên văn","context":"nguyên văn đoạn chứa anchor"}]}`;
    const out = await askClaudeJson(prompt, LinkSchema, log);
    for (const l of out.links.slice(0, 1)) all.push({ sourceUrl: p.url, targetUrl: cand.url, anchor: l.anchor, keyword: cand.main.q, position: cand.main.position, context: l.context });
  }
  const { accepted, rejected } = validateProposals(all, loaded);
  rejected.forEach((r) => log(`✗ loại link: ${r.proposal.anchor} (${r.reason})`));
  const capped = accepted.slice(0, MAX_LINKS_PER_PAGE);
  if (capped.length) await LinkProposal.insertMany(capped.map((a) => ({ ...a, projectId: project._id, batch })));
  return capped.length;
}

/** Thực hiện các kế hoạch đã duyệt: chèn nội dung (+ SEO title) vào WordPress, ghi ChangeLog để khôi phục. */
export async function postAuditApply(ctx: Ctx) {
  const { project, log } = ctx;
  const approved = (await PostAudit.find({ projectId: project._id, status: "approved" }).lean()) as any[];
  for (const d of approved) {
    const html = (d.additions || []).map((a: any) => a.html).join("\n");
    const left = placeholdersIn(html);
    if (left.length) {
      await PostAudit.updateOne({ _id: d._id }, { status: "failed", error: `Còn ${left.length} chỗ [CHÈN DỮ LIỆU THỰC TẾ] chưa điền` });
      log(`✗ ${d.url}: còn ${left.length} chỗ cần số liệu thực tế — bỏ qua`);
      continue;
    }
    const insertions = (d.additions || []).map((a: any) => ({ afterHeading: a.afterHeading, html: a.html }));
    const title = d.title?.needed && d.title.proposal ? d.title.proposal : undefined;
    if (!insertions.length && !title) { await PostAudit.updateOne({ _id: d._id }, { status: "failed", error: "Kế hoạch không có gì để áp dụng" }); continue; }
    log(`Cập nhật ${d.url} (${insertions.length} mục${title ? " + SEO title" : ""})`);
    try {
      const r = await updatePost({ pageUrl: d.url, title, insertions }, log);
      r.failed.forEach((f) => log(`✗ không chèn được sau "${f.afterHeading}": ${f.reason}`));
      if (r.note) log(`Ghi chú: ${r.note}`);
      if (!r.applied.length && !r.titleApplied) {
        await PostAudit.updateOne({ _id: d._id }, { status: "failed", error: r.failed.map((f) => `${f.afterHeading}: ${f.reason}`).join("; ") || r.note || "không áp dụng được" });
        continue;
      }
      const change = await ChangeLog.create({ pageUrl: d.url, kind: "post_audit", proposalId: d._id, before: r.before ?? "", after: "", viaRevision: r.viaRevision });
      await PostAudit.updateOne({ _id: d._id }, { status: "applied", changeLogId: change._id, error: r.failed.length ? `Chưa chèn được: ${r.failed.map((f) => f.afterHeading).join(", ")}` : "" });
    } catch (e: any) {
      log(`✗ lỗi khi cập nhật ${d.url}: ${e.message}`);
      // chưa có phiên /seo-worker / hết hạn chờ: giữ "approved" để bấm Thực hiện lại, không đánh failed
      const transient = /quá thời gian chờ|chưa có phiên|timeout/i.test(String(e.message));
      await PostAudit.updateOne({ _id: d._id }, transient ? { error: "Chưa áp dụng được: chưa có phiên Chrome (/seo-worker). Mở phiên rồi bấm Thực hiện lại." } : { status: "failed", error: e.message });
    }
  }
}
