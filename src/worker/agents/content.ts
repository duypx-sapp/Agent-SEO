import { z } from "zod";
import { PageDoc, QAReview } from "@/lib/models";
import { askClaudeJson } from "../drivers/claudeWeb";
import { publishPost } from "../drivers/wordpress";
import { J, brandFor, latestArtifact, lessonsFor, saveArtifact, str, strs, type Ctx } from "./common";
import { nextStep, type Stage } from "@/lib/pipeline";
import { skillName, SEMANTIC_WRITER } from "@/lib/semanticSeo";
import { categoryOf } from "@/lib/categories";
import { generateImages, applyImages } from "../drivers/images";
import { Measurement } from "@/lib/models";

// ───────────────────────── 6. WRITER ─────────────────────────
const DraftSchema = z.object({
  title: str,
  h1: str,
  metaDescription: str,
  html: str,
  usedClaims: strs,
  schemaType: str,
});

const stripTags = (h: string) => h.replace(/<[^>]+>/g, " ");

export async function writer(ctx: Ctx) {
  const { topic, project, log } = ctx;
  const [brief, comp, gap, pkg] = await Promise.all(
    ["research_brief", "competitor_intel", "content_gap", "knowledge_package"].map((t) => latestArtifact(topic._id, t))
  );
  if (!brief || !comp || !gap || !pkg) throw new Error("Thiếu đầu vào cho Writer");
  const allowed = new Set<string>(pkg.payload.verified.map((c: any) => c.id));
  const prevReview = topic.qaRound > 0 ? await QAReview.findOne({ topicId: topic._id }).sort({ createdAt: -1 }).lean() : null;
  const prevDraft = prevReview ? await latestArtifact(topic._id, "draft") : null;

  const sem = brief.payload.semantic;
  const skill = skillName();
  const prompt = `Bạn là Writer Agent. Phần suy nghĩ chiến lược đã được các Agent trước chuẩn bị. Việc của bạn: biến intelligence thành một tài liệu hữu ích cho con người.
QUY TẮC CỨNG:
- CHỈ được nêu dữ kiện/số liệu có trong KNOWLEDGE PACKAGE. Mỗi dữ kiện phải kèm mã [C#] ngay sau câu (ví dụ "... [C3]"). Không bịa, không thêm số liệu ngoài package.
- Giải quyết đúng search intent và các information gap; không nhồi từ khoá.

Từ khoá chính: "${topic.keyword}"
Research Brief: ${J({ intent: brief.payload.searchIntent, type: brief.payload.intentType, entities: brief.payload.entities, questions: brief.payload.questions }, 4000)}
${sem?.outline ? `TITLE KHUYẾN NGHỊ (Research Agent, skill content-seo-semantic): ${sem.recommendedTitle}
Ý định chính: ${sem.centralIntent} (${sem.intentKind}); ý phụ: ${(sem.secondaryIntents || []).join(" | ")}
BẢN ĐỒ INTENT cần phủ (mỗi intent phải có chỗ trả lời trong bài): ${J(sem.intents ?? [], 2500)}
OUTLINE (bám đúng tên và thứ tự heading):
${J(sem.outline, 4500)}` : ""}
Competitor Intelligence: ${J({ rankingLogic: comp.payload.rankingLogic, weaknesses: comp.payload.weaknesses }, 2500)}
Content Gap: ${J(gap.payload, 3500)}
KNOWLEDGE PACKAGE (đã kiểm chứng): ${J(pkg.payload.verified, 7000)}
${await brandFor(ctx, "writer")}${await lessonsFor("writer")}
${prevReview ? `\nBÀI TRƯỚC BỊ SEO QA REJECT (vòng ${topic.qaRound}). Lý do:\n- ${(prevReview as any).issues.join("\n- ")}\nBản trước: ${J(prevDraft?.payload?.html ?? "", 6000)}\nHãy sửa đúng các lý do trên.\n` : ""}
Trả về HTML sạch (h2/h3/p/ul/ol/table, không <html>/<body>). Chỗ đặt ảnh viết đúng dạng văn bản [Ảnh: mô tả hình cần vẽ] trên một dòng riêng (không dùng thẻ img).${skill ? SEMANTIC_WRITER : ""}
JSON: {"title":"","h1":"","metaDescription":"≤160 ký tự","html":"","usedClaims":["C1"],"schemaType":"Article|FAQPage|HowTo"}`;

  for (let attempt = 0; attempt < 2; attempt++) {
    const d = await askClaudeJson(prompt, DraftSchema, log, { skill });
    const cited = [...new Set([...d.html.matchAll(/\[(C\d+)\]/g)].map((m) => m[1]))];
    const unknown = cited.filter((id) => !allowed.has(id));
    if (unknown.length || !cited.length) {
      log(`⚠ Writer dùng claim ngoài package / không trích dẫn: ${unknown.join(",") || "không có [C#]"} — viết lại`);
      continue;
    }
    d.html = d.html.replace(/<a[^>]*>([\s\S]*?)<\/a>/gi, "$1"); // Writer không có URL thật → gỡ mọi link tự bịa
    // giữ mã [C#] trong bản nháp để QA đối chiếu; bản publish sẽ bỏ
    await saveArtifact(ctx, "writer", "draft", { ...d, usedClaims: cited, wordCount: stripTags(d.html).split(/\s+/).filter(Boolean).length });
    return;
  }
  throw new Error("Writer liên tục dùng dữ kiện ngoài knowledge package");
}

// ───────────────────────── 7. SEO QA ─────────────────────────
const QASchema = z.object({
  verdict: z.enum(["approve", "reject"]),
  intentSolved: z.boolean().default(true),
  missingEntities: strs,
  keywordStuffing: strs,
  unsupportedClaims: strs,
  cannibalization: strs,
  internalLinkSuggestions: z.array(z.object({ targetUrl: str, anchor: str })).default([]),
  titleH1MetaSchemaIssues: strs,
  issues: strs,
});

export async function seoQa(ctx: Ctx) {
  const { topic, project, log } = ctx;
  const [draft, brief, pkg] = await Promise.all(["draft", "research_brief", "knowledge_package"].map((t) => latestArtifact(topic._id, t)));
  if (!draft || !brief || !pkg) throw new Error("Thiếu bản nháp để QA");
  const d = draft.payload;
  const enr = d.enriched ? await latestArtifact(topic._id, "enrichment") : null;

  // ── kiểm tra bằng code (không phụ thuộc AI) ──
  const codeIssues: string[] = [];
  const text = stripTags(d.html).toLowerCase();
  const kw = topic.keyword.toLowerCase();
  const kwCount = text.split(kw).length - 1;
  const density = (kwCount * kw.split(/\s+/).length) / Math.max(1, text.split(/\s+/).length);
  if (density > 0.03) codeIssues.push(`Mật độ từ khoá ${(density * 100).toFixed(1)}% > 3% (nhồi từ khoá)`);
  if (!d.title?.toLowerCase().includes(kw.split(" ")[0])) codeIssues.push("Title không chứa từ khoá chính");
  if (d.title?.length > 65) codeIssues.push(`Title dài ${d.title.length} ký tự (>65)`);
  if (!d.metaDescription || d.metaDescription.length > 165) codeIssues.push("Meta description thiếu hoặc quá 160 ký tự");
  if (!/<h2/i.test(d.html)) codeIssues.push("Bài không có H2");
  const allowed = new Set(pkg.payload.verified.map((c: any) => c.id));
  const bad = (d.usedClaims as string[]).filter((id) => !allowed.has(id));
  if (bad.length) codeIssues.push(`Claim không thuộc knowledge package: ${bad.join(",")}`);

  // cannibalization: bài có sẵn cùng intent/từ khoá
  const own = await PageDoc.find({ projectId: project._id }).lean();
  const cannibal = own
    .filter((p: any) => (p.queries || []).some((q: any) => q.q?.toLowerCase() === kw && q.position <= 30) || p.title?.toLowerCase().includes(kw))
    .map((p: any) => ({ url: p.url, title: p.title }));

  const prompt = `Bạn là SEO QA Agent, đóng vai SEO Editor. Bạn CÓ QUYỀN REJECT bài của Writer. Một hệ thống không có phản biện chỉ là dây chuyền sản xuất nhanh hơn — hãy khắt khe.
Từ khoá: "${topic.keyword}" | Search intent: ${brief.payload.searchIntent} (${brief.payload.intentType})
Entity quan trọng cần có: ${J(brief.payload.entities, 2000)}
BẢN NHÁP: title="${d.title}" | h1="${d.h1}" | meta="${d.metaDescription}" | schema=${d.schemaType}
HTML: ${J(d.html, 12000)}
Knowledge package (claim hợp lệ): ${J(pkg.payload.verified.map((c: any) => ({ id: c.id, claim: c.claim })), 4000)}
URL của website đang có thể cạnh tranh cùng intent: ${J(cannibal)}
Các bài của website (để gợi ý internal link): ${J(own.slice(0, 40).map((p: any) => ({ url: p.url, title: p.title })), 3000)}
Kiểm tra: (1) search intent có thực sự được giải quyết? (2) entity quan trọng thiếu? (3) đoạn nào viết chỉ để nhồi keyword? (4) claim nào không có evidence trong package? (5) URL nào đang cạnh tranh cùng intent? (6) internal link nên đi đâu? (7) title/H1/schema/meta phù hợp chưa?
${await brandFor(ctx, "seo_qa")}
${brief.payload.semantic?.outline ? `Outline Research đã chốt (bài phải khớp số lượng và thứ tự H2): ${J(brief.payload.semantic.outline, 3000)}
` : ""}Kiểm tra thêm: bài có đúng tone of voice, thuật ngữ và quy định tuân thủ trong tài liệu nội bộ ở trên không? Vi phạm → reject và nêu rõ.
${enr ? `ĐÂY LÀ BẢN ĐÃ LÀM GIÀU (Audit Post). NGUỒN NGOÀI đã nghiên cứu và kiểm chứng bằng code: ${J(enr.payload.sources, 3500)}. Dữ kiện có link <a> tới các nguồn này được coi là CÓ evidence (không reject vì "không có trong knowledge package"); dữ kiện/số liệu KHÔNG có link nguồn và không nằm trong knowledge package mới là unsupported. Cảnh báo của hệ thống: ${J(enr.payload.warnings, 1500)}. Bản đồ intent và độ phủ trước làm giàu: ${J(enr.payload.intents, 3000)} — reject nếu còn intent quan trọng chưa được trả lời, bảng/so sánh thiếu ngữ cảnh, hoặc nguồn yếu bị dùng cho số liệu quan trọng.
` : ""}Lỗi do hệ thống đã phát hiện: ${J(codeIssues)}
JSON: {"verdict":"approve|reject","intentSolved":true,"missingEntities":[],"keywordStuffing":[],"unsupportedClaims":[],"cannibalization":[],"internalLinkSuggestions":[{"targetUrl":"","anchor":""}],"titleH1MetaSchemaIssues":[],"issues":["mỗi lý do reject, cụ thể và có thể sửa"]}`;
  const r = await askClaudeJson(prompt, QASchema, log);

  const issues = [...codeIssues, ...r.issues, ...r.unsupportedClaims.map((x) => `Claim không có evidence: ${x}`)];
  // code có quyền reject kể cả khi AI duyệt
  const verdict: "approve" | "reject" = codeIssues.length || r.verdict === "reject" || !r.intentSolved ? "reject" : "approve";
  if (verdict === "reject" && !issues.length) issues.push("Intent chưa được giải quyết đầy đủ");

  const round = topic.qaRound;
  await QAReview.create({ topicId: topic._id, draftId: draft._id, verdict, issues, round });
  await saveArtifact(ctx, "seo_qa", "qa_report", { ...r, codeIssues, cannibalization: [...r.cannibalization, ...cannibal.map((c: any) => `${c.url}`)], verdict, density }, draft._id);
  const t = nextStep("seo_qa", round, verdict);
  log(`SEO QA: ${verdict.toUpperCase()} (${issues.length} vấn đề) → ${t.stage}${t.status === "needs_human" ? " — cần người xem" : ""}`);
}

// ───────────────────────── PUBLISH (do người bấm) ─────────────────────────
export async function publish(ctx: Ctx) {
  const { topic, log } = ctx;
  const draft = await latestArtifact(topic._id, "draft");
  if (!draft) throw new Error("Chưa có bản nháp");
  const category = categoryOf(topic.category);
  if (!category) throw new Error("Chủ đề chưa có danh mục blog: chọn danh mục ở trang chủ đề rồi đăng lại");
  const clean = draft.payload.html.replace(/\s*\[C\d+\]/g, "");
  // Ảnh: tạo bằng ChatGPT theo các dòng [Ảnh: …] trong bài (IMAGE_GEN=chatgpt); tắt thì chỉ gỡ placeholder
  const images = await generateImages(ctx, { title: draft.payload.title, html: clean }, log);
  const html = applyImages(clean, images);
  log(`Mở WordPress để đăng bài (danh mục: ${category.wpName}${images.length ? `, ${images.length} ảnh` : ""})`);
  const url = await publishPost(draft.payload.title, html, log, draft.payload.metaDescription || "", {
    category: { key: category.key, wpName: category.wpName },
    images: images.map((i) => ({ marker: i.marker, savedPath: i.savedPath, alt: i.alt, role: i.role })),
  });
  topic.publishedUrl = url;
  topic.publishedAt = new Date();
  topic.stage = "published" as Stage;
  topic.status = "done";
  await topic.save();
  const day = 86_400_000;
  await Measurement.insertMany([7, 30, 90].map((w) => ({ topicId: topic._id, pageUrl: url, window: w, dueAt: new Date(Date.now() + w * day) })));
  log(`Đã đăng ${url}; lên lịch Measurement 7/30/90 ngày`);
}
