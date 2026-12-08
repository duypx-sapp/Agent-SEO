import { z } from "zod";
import { QAReview } from "@/lib/models";
import { bridgeCall, isBridge, ResearchSchema } from "@/lib/bridge";
import { categoryOf, slugOf } from "@/lib/categories";
import { numbersNotInSources, sanitizeLinks } from "@/lib/enrich";
import { askClaudeJson } from "../drivers/claudeWeb";
import { fetchSiteLinks, verifyFindings, type CheckedFinding } from "../drivers/site";
import { J, brandFor, latestArtifact, saveArtifact, str, strs, type Ctx } from "./common";

// ───────────────────────── AUDIT POST — LÀM GIÀU BÀI (sau khi SEO QA duyệt lượt 1) ─────────────────────────
// Nhận bản nháp đã qua QA, đối chiếu bản đồ intent đầy đủ với SERP/đối thủ, nghiên cứu bằng chứng (Firecrawl → Exa → tab Claude),
// kiểm chứng nguồn bằng code, viết lại bài đầy đủ hơn rồi trả cho SEO QA duyệt lần cuối. Không giới hạn độ dài trên.

const PlanSchema = z.object({
  intents: z
    .array(z.object({ id: str, intent: str, type: str, coverage: str, where: str }))
    .default([]), // coverage: đủ | sơ sài | thiếu
  needs: z.array(z.object({ id: str, question: str, type: str })).default([]),
  notes: str,
});

const WriteSchema = z.object({
  title: str,
  h1: str,
  metaDescription: str,
  html: str,
  schemaType: str,
  changes: z.array(z.object({ type: str, heading: str, note: str })).default([]),
  needsHuman: strs,
});

const stripTags = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
const normUrl = (u: string) => u.replace(/[#?].*$/, "").replace(/\/+$/, "").toLowerCase();

export async function enrichDraft(ctx: Ctx) {
  const { topic, log } = ctx;
  if (!topic) throw new Error("Làm giàu cần một chủ đề");
  const [draftA, brief, comp, gap, pkg] = await Promise.all(
    ["draft", "research_brief", "competitor_intel", "content_gap", "knowledge_package"].map((t) => latestArtifact(topic._id, t))
  );
  if (!draftA || !brief) throw new Error("Thiếu bản nháp hoặc Research Brief");
  const draft = draftA.payload;
  const cat = categoryOf(topic.category);
  const prevReview: any = topic.enriched ? await QAReview.findOne({ topicId: topic._id }).sort({ createdAt: -1 }).lean() : null;
  const sem = brief.payload.semantic ?? {};

  // ── internal link thật từ sitemap ──
  const base = (process.env.WP_URL || "").replace(/\/+$/, "");
  const siteLinks = base && !/example\.com/.test(base) ? await fetchSiteLinks(base, cat ? [slugOf(cat.wpName)] : [], log) : [];

  // ── 1) Bản đồ intent + đối chiếu độ phủ của bài hiện tại ──
  const headings = [...draft.html.matchAll(/<h([23])[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => `H${m[1]}: ${stripTags(m[2])}`);
  const planPrompt = `Bạn là Audit Post Agent (Senior SEO Strategist, Semantic SEO). Bài dưới đây đã được SEO QA duyệt lượt 1 nhưng thường còn mỏng. Nhiệm vụ: làm giàu để bài trả lời ĐẦY ĐỦ mọi intent của người tìm từ khoá này.
Từ khoá: "${topic.keyword}" | Danh mục: ${cat?.label ?? ""}
BƯỚC 1 — Bản đồ intent: liệt kê MỌI điều người dùng thật sự muốn biết khi tìm từ khoá này (ý định chính + phụ), mỗi intent ghi loại câu hỏi (Boolean / Definition / Grouping / Comparison / How-to). Suy ra từ SERP, câu hỏi "Mọi người cũng hỏi", heading của đối thủ và hành trình quyết định của người đọc. Với từ khoá hướng nghiệp ("học X ra làm gì"), người đọc thường còn quan tâm: các nhóm vị trí công việc, mức lương, cơ hội thăng tiến, học có khó không và mất bao lâu, so sánh hướng nghề nghiệp với chứng chỉ khác và chứng chỉ hành nghề trong nước (Comparison), điều kiện/chi phí, những trường hợp CHƯA nên học, các nhầm lẫn thường gặp. Chỉ giữ intent có thật trong dữ liệu hoặc hiển nhiên với người đọc; không bịa intent.
BƯỚC 2 — Với mỗi intent, đánh giá bài hiện tại: coverage = "đủ" | "sơ sài" | "thiếu", và where = heading đang trả lời (nếu có).
BƯỚC 3 — needs: các câu hỏi cần DỮ KIỆN CÓ NGUỒN (số liệu, mốc thời gian, quy định, so sánh) để viết tốt intent thiếu/sơ sài, và để thay những chỗ bài hiện tại nói chung chung. Mỗi need cụ thể, tìm được trên web (id n1, n2…; tối đa 12).
Research Brief: ${J({ intent: brief.payload.searchIntent, questions: brief.payload.questions, entities: brief.payload.entities, outline: sem.outline, intents: sem.intents }, 5000)}
SERP: ${J((brief.payload.serp?.organic ?? []).slice(0, 10).map((o: any) => ({ pos: o.position, title: o.title })), 1800)} | PAA: ${J(brief.payload.serp?.paa ?? [], 1500)}
Heading đối thủ: ${J((comp?.payload?.rawPages ?? []).map((p: any) => ({ title: p.title, wordCount: p.wordCount, headings: (p.headings ?? []).slice(0, 30).map((h: any) => h.text) })), 5500)}
Content Gap đã có: ${J(gap?.payload?.gaps ?? [], 2500)}
BÀI HIỆN TẠI (~${draft.wordCount} từ). Heading: ${J(headings, 2500)}. Nội dung: ${J(stripTags(draft.html), 6000)}${prevReview ? `\nSEO QA ĐÃ REJECT BẢN LÀM GIÀU TRƯỚC, lý do cần xử lý: ${J(prevReview.issues, 2500)}` : ""}
JSON: {"intents":[{"id":"i1","intent":"","type":"Boolean|Definition|Grouping|Comparison|How-to","coverage":"đủ|sơ sài|thiếu","where":""}],"needs":[{"id":"n1","question":"","type":"số liệu|quy định|so sánh|thời gian|chi phí|khác"}],"notes":""}`;
  const plan = await askClaudeJson(planPrompt, PlanSchema, log);
  const gaps = plan.intents.filter((i) => i.coverage !== "đủ");
  log(`Bản đồ intent: ${plan.intents.length} intent, ${gaps.length} cần bổ sung/viết sâu; ${plan.needs.length} nhu cầu cần nguồn`);

  // ── 2) Nghiên cứu bằng chứng (Firecrawl → Exa → tab Claude) ──
  let checked: CheckedFinding[] = [];
  let engine = "";
  let pagesRead = 0;
  if (plan.needs.length) {
    if (!isBridge()) throw new Error("Làm giàu cần chế độ Chrome (npm run worker:chrome + /seo-worker) để nghiên cứu bằng Firecrawl/Exa/Claude. Hoặc dùng nút \"Bỏ qua làm giàu\" ở trang chủ đề.");
    log(`Nghiên cứu bằng chứng cho ${plan.needs.length} nhu cầu…`);
    const r = await bridgeCall("research", { keyword: topic.keyword, needs: plan.needs }, ResearchSchema, log, 40 * 60_000, 1);
    engine = r.engine || "";
    pagesRead = r.pagesRead.length;
    log(`Công cụ nghiên cứu: ${engine || "không rõ"} — ${r.findings.length} dữ kiện từ ${pagesRead} trang đã đọc`);
    checked = await verifyFindings(r.findings, log);
  }
  const usable = checked.filter((c) => c.status !== "mismatch");
  const excluded = checked.filter((c) => c.status === "mismatch");
  // đánh số nguồn theo URL
  const srcIds = new Map<string, string>();
  usable.forEach((c) => { if (!srcIds.has(normUrl(c.sourceUrl))) srcIds.set(normUrl(c.sourceUrl), `S${srcIds.size + 1}`); });
  const sources = [...srcIds.entries()].map(([k, id]) => {
    const fs = usable.filter((c) => normUrl(c.sourceUrl) === k);
    return { id, url: fs[0].sourceUrl, title: fs[0].sourceTitle, publisher: fs[0].publisher, date: fs[0].date, type: fs[0].sourceType, status: fs.some((f) => f.status === "verified") ? "verified" : fs.some((f) => f.status === "partial") ? "partial" : "unconfirmed" };
  });
  const findingsForWriter = usable.map((c) => ({ source: srcIds.get(normUrl(c.sourceUrl)), need: c.need, claim: c.claim, value: c.value, date: c.date, publisher: c.publisher, check: c.status }));

  // ── 3) Viết lại bài đầy đủ ──
  const brand = await brandFor(ctx, "writer", "enrich");
  const writePrompt = `Bạn là Biên tập viên Nội dung SEO cấp cao (Semantic SEO, Entity-based SEO, E-E-A-T) của SAPP. LÀM GIÀU bài dưới đây thành bài đầy đủ nhất, trả lời trọn vẹn MỌI intent trong bản đồ intent. Độ dài KHÔNG giới hạn trên (2.200 từ chỉ là mức tối thiểu): viết đủ để người đọc không cần tìm thêm bài khác; không độn chữ.
Từ khoá: "${topic.keyword}"
BẢN ĐỒ INTENT + độ phủ hiện tại: ${J(plan.intents, 3500)}
BÀI HIỆN TẠI (HTML, giữ phần tốt): ${J(draft.html, 14000)}
DỮ KIỆN ĐÃ NGHIÊN CỨU CÓ NGUỒN (chỉ được dùng các dữ kiện này cho số liệu mới; "check": verified = khớp nguyên văn, partial = khớp con số, unconfirmed = nguồn chưa tải lại được nên diễn đạt "theo [nguồn]"): ${J(findingsForWriter, 12000)}
BẢNG NGUỒN: ${J(sources.map((s) => ({ id: s.id, url: s.url, title: s.title, publisher: s.publisher, date: s.date })), 4000)}
Claim đã kiểm chứng của hệ thống (đang có mã [C#] trong bài — giữ nguyên mã): ${J((pkg?.payload?.verified ?? []).map((c: any) => ({ id: c.id, claim: c.claim })), 2500)}
URL TRONG WEBSITE (chỉ được link nội bộ tới các URL này, đúng nguyên văn): ${J(siteLinks, 6500)}
${brand}${prevReview ? `\nSEO QA ĐÃ REJECT BẢN TRƯỚC, phải sửa: ${J(prevReview.issues, 2500)}` : ""}

NGUYÊN TẮC:
1. Cấu trúc: mỗi intent có chỗ trả lời rõ, Main Content (câu hỏi H2/H3 theo Root Attributes) rồi Supplementary (1 H2 + tối đa 4 H3). Dưới mỗi H2/H3 dạng câu hỏi/định nghĩa: câu đầu trả lời trực diện 40–60 từ (Answer-First), rồi chi tiết. Giữ tên heading tốt của bài cũ; thêm/sửa heading để phủ đủ intent. Thêm mục "Khi nào CHƯA nên học/chưa phù hợp" và FAQ nếu intent đòi hỏi.
2. Dạng trình bày: chuyển đoạn dài thành bullet/danh sách đánh số; dùng bảng HTML (<table>) cho so sánh, lương theo cấp bậc, chi phí, thông số — mỗi bảng có câu giới thiệu ngữ cảnh ngay trước.
3. ZERO HALLUCINATION: số liệu, quy định, mốc thời gian MỚI chỉ lấy từ "DỮ KIỆN ĐÃ NGHIÊN CỨU" hoặc tài liệu nội bộ SAPP ở trên hoặc bài hiện tại. Mỗi dữ kiện từ nguồn phải kèm link ngay trong câu: <a href="URL nguồn đúng nguyên văn">Tên nguồn, năm</a>. Không có dữ kiện cho một ý thì viết định tính, nói rõ giới hạn hoặc đưa vào needsHuman; KHÔNG bịa con số, KHÔNG để chỗ trống/placeholder trong html. Giữ giọng trung lập; với lương/thu nhập nêu rõ đây là số tham chiếu, phụ thuộc kinh nghiệm/ngành/năm.
4. Internal link: 3–6 link, CHỈ tới URL trong danh sách website, anchor tự nhiên và đa dạng (exact/partial/cụm tự nhiên), đặt trong thân đoạn văn: KHÔNG trong heading, KHÔNG trong sapo/100 chữ đầu, mỗi URL tối đa 1 lần, không nhồi từ khoá. Link ngoài chỉ tới các nguồn trong BẢNG NGUỒN.
5. Giữ văn phong SAPP (chuyên nghiệp, đồng hành, không lên gân, không hard-sell; soft CTA cuối bài). Không lặp một câu ở nhiều chỗ. Mỗi H2 có một dòng [Ảnh: mô tả hình cần vẽ] (nếu cần chữ trong ảnh thì ghi rõ nhãn chữ trong mô tả).
6. HTML sạch (h2/h3/p/ul/ol/table/a, không <html>/<body>/<img>). title ≤ 65 ký tự chứa từ khoá chính; metaDescription ≤ 160 ký tự.
changes: liệt kê từng thay đổi lớn, type = giữ | sửa | mới. needsHuman: những chỗ cần đội SAPP bổ sung (số liệu nội bộ, ảnh thực tế, ý kiến chuyên gia…).
JSON: {"title":"","h1":"","metaDescription":"","html":"","schemaType":"Article|FAQPage|HowTo","changes":[{"type":"giữ|sửa|mới","heading":"","note":""}],"needsHuman":[]}`;
  const out = await askClaudeJson(writePrompt, WriteSchema, log);

  // ── 4) Kiểm tra bằng code, không tin AI ──
  const site = hostOf(base);
  const links = sanitizeLinks(out.html, {
    host: site,
    internalAllowed: new Set(siteLinks.map((l) => normUrl(l.url))),
    externalAllowed: new Set(sources.map((s) => normUrl(s.url))),
    maxInternal: 6,
  });
  links.removed.forEach((r) => log(`✗ gỡ link: ${r.href} (${r.reason})`));
  let html = links.html;
  const leftover = html.match(/\[CHÈN DỮ LIỆU THỰC TẾ[^\]]*\]/g) ?? [];
  if (leftover.length) html = html.replace(/\[CHÈN DỮ LIỆU THỰC TẾ[^\]]*\]/g, "");
  const sourceText = [stripTags(draft.html), brand, ...usable.map((c) => `${c.claim} ${c.value} ${c.excerpt}`), J(pkg?.payload?.verified ?? [], 6000)].join("\n");
  const unsupported = numbersNotInSources(html, sourceText);
  const warnings: string[] = [];
  if (unsupported.length) warnings.push(`Số liệu không tìm thấy trong nguồn đã nghiên cứu/tài liệu nội bộ — cần kiểm tra: ${unsupported.join(", ")}`);
  if (leftover.length) warnings.push(`Đã xoá ${leftover.length} chỗ placeholder còn sót trong html`);
  if (!links.internal) warnings.push(siteLinks.length ? "Bài chưa có internal link hợp lệ nào" : "Không có danh sách URL website nên chưa có internal link (kiểm tra WP_URL và sitemap)");
  if (!sources.length && plan.needs.length) warnings.push("Không có nguồn nào dùng được từ bước nghiên cứu");
  if (excluded.length) warnings.push(`${excluded.length} dữ kiện bị loại vì trang nguồn không chứa trích dẫn/con số`);
  const cited = [...new Set([...html.matchAll(/\[(C\d+)\]/g)].map((m) => m[1]))];

  const wordCount = stripTags(html).split(/\s+/).filter(Boolean).length;
  const newDraft = await saveArtifact(ctx, "post_audit", "draft", {
    title: out.title || draft.title, h1: out.h1 || draft.h1, metaDescription: out.metaDescription || draft.metaDescription,
    html, usedClaims: cited, schemaType: out.schemaType || draft.schemaType, wordCount, enriched: true,
  }, draftA._id);
  await saveArtifact(ctx, "post_audit", "enrichment", {
    intents: plan.intents, needs: plan.needs, notes: plan.notes, engine, pagesRead,
    sources: sources.map((s) => ({ ...s })), excluded: excluded.map((c) => ({ url: c.sourceUrl, claim: c.claim })),
    changes: out.changes, needsHuman: out.needsHuman, warnings, removedLinks: links.removed,
    stats: { wordsBefore: draft.wordCount, wordsAfter: wordCount, tables: (html.match(/<table/gi) ?? []).length, internalLinks: links.internal, externalLinks: links.external, h2: (html.match(/<h2/gi) ?? []).length },
  }, newDraft._id);

  topic.enriched = true;
  log(`Làm giàu xong: ${draft.wordCount} → ${wordCount} từ, ${links.internal} link nội bộ, ${links.external} link nguồn, ${sources.length} nguồn. Chuyển SEO QA duyệt lần cuối.`);
}
