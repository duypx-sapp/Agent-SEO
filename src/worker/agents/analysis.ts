import { z } from "zod";
import { Claim, PageDoc } from "@/lib/models";
import { askClaudeJson } from "../drivers/claudeWeb";
import { readSerp } from "../drivers/serp";
import { readPage } from "../drivers/pageReader";
import { skillName, SEMANTIC_RESEARCH } from "@/lib/semanticSeo";
import { categoryOf } from "@/lib/categories";
import { isStale } from "@/lib/factFlag";
import { J, brandFor, latestArtifact, lessonsFor, saveArtifact, str, strs, type Ctx } from "./common";

// ───────────────────────── 1. RESEARCH ─────────────────────────
const BriefSchema = z.object({
  searchIntent: str,
  intentType: z.string().default("informational"),
  queries: strs,
  entities: z.array(z.object({ name: str, why: str })).default([]),
  questions: strs,
  sources: z.array(z.object({ url: str, note: str })).default([]),
  trends: str,
  internalFindings: str,
  summary: str,
  // Bước 1–2 của skill content-seo-semantic (title + outline) — Writer bám theo
  semantic: z
    .object({
      centralIntent: z.string().default(""),
      intentKind: z.string().default(""),
      secondaryIntents: strs,
      titleOptions: z.array(z.object({ title: str, analysis: z.string().default("") })).default([]),
      recommendedTitle: z.string().default(""),
      rootAttributes: strs,
      uniqueAttributes: strs,
      rareAttributes: strs,
      intents: z.array(z.object({ intent: str, type: str, priority: z.coerce.number().default(3) })).default([]), // bản đồ intent đầy đủ
      outline: z.string().default(""),
    })
    .optional(),
});

export async function research(ctx: Ctx) {
  const { topic, project, log } = ctx;
  if (!categoryOf(topic.category)) throw new Error("Chủ đề chưa có danh mục blog (CMA/CFA/ACCA/IFRS/CGMA/Tài chính cho Lãnh đạo): chọn danh mục rồi chạy lại Research");
  log(`Mở Google đọc SERP cho "${topic.keyword}"`);
  const serp = await readSerp(topic.keyword, log);
  const own = await PageDoc.find({ projectId: project._id }).limit(200).lean();
  const ownRelated = own
    .filter((p: any) => p.queries?.some((q: any) => q.q?.includes(topic.keyword.split(" ")[0])) || p.title?.toLowerCase().includes(topic.keyword.toLowerCase()))
    .slice(0, 10)
    .map((p: any) => ({ url: p.url, title: p.title, queries: (p.queries || []).slice(0, 5) }));

  const prompt = `Bạn là Research Agent của hệ thống SEO. KHÔNG viết bài. Nhiệm vụ: hiểu thị trường và tạo Research Brief có bằng chứng.
Từ khoá: "${topic.keyword}" | Danh mục blog: ${categoryOf(topic.category)!.label}
${await brandFor(ctx, "research")}

DỮ LIỆU SERP THẬT (đọc từ Google):
${J(serp, 6000)}

DỮ LIỆU NỘI BỘ (bài của website đã có liên quan):
${J(ownRelated, 3000)}${await lessonsFor("research")}

Hãy phân tích: search intent → query liên quan → entity quan trọng → câu hỏi người dùng (từ PAA/related) → nguồn đáng tin → xu hướng → phát hiện từ dữ liệu nội bộ.
Chỉ dựa vào dữ liệu trên và kiến thức chắc chắn; nếu không chắc, nói rõ. JSON dạng:
{"searchIntent":"","intentType":"informational|commercial|transactional|navigational","queries":[],"entities":[{"name":"","why":""}],"questions":[],"sources":[{"url":"","note":""}],"trends":"","internalFindings":"","summary":"","semantic":{"centralIntent":"","intentKind":"Boolean|Definition|Grouping|Comparison|How-to","secondaryIntents":[],"titleOptions":[{"title":"","analysis":""}],"recommendedTitle":"","rootAttributes":[],"uniqueAttributes":[],"rareAttributes":[],"intents":[{"intent":"điều người dùng muốn biết","type":"Boolean|Definition|Grouping|Comparison|How-to","priority":1}],"outline":"văn bản outline: MAIN CONTENT (H2/H3 dạng câu hỏi, ghi loại câu hỏi) rồi SUPPLEMENTARY CONTENT (1 H2 + tối đa 4 H3)"}}`;
  const skill = skillName();
  const brief = await askClaudeJson(prompt + (skill ? SEMANTIC_RESEARCH : ""), BriefSchema, log, { skill });
  await saveArtifact(ctx, "research", "research_brief", { ...brief, serp, ownRelated });
}

// ───────────────────────── 3. COMPETITOR ─────────────────────────
const CompSchema = z.object({
  competitors: z
    .array(
      z.object({
        url: str,
        topicCoverage: str,
        structure: str,
        entityCoverage: str,
        searchIntent: str,
        internalLinks: str,
        depth: str,
        freshness: str,
        authoritySignals: str,
        serpFeatures: str,
        whyWinning: str,
      })
    )
    .default([]),
  rankingLogic: strs,
  commonPatterns: strs,
  weaknesses: strs,
});

export async function competitor(ctx: Ctx) {
  const { topic, log } = ctx;
  const brief = await latestArtifact(topic._id, "research_brief");
  if (!brief) throw new Error("Thiếu Research Brief");
  const top = (brief.payload.serp?.organic || []).slice(0, 5);
  const pages = [];
  for (const o of top) {
    log(`Mở đối thủ #${o.position}: ${o.url}`);
    const p = await readPage(o.url, { light: true, log });
    pages.push({ position: o.position, ...p, paragraphs: undefined, linkCount: p.links.length, sampleLinks: p.links.slice(0, 15) });
  }
  const prompt = `Bạn là Competitor Agent. Hỏi: "Tại sao những website này đang thắng?" Mục tiêu KHÔNG phải "đối thủ 3.000 chữ thì mình 4.000 chữ" mà là tìm LOGIC phía sau thứ hạng.
Từ khoá: "${topic.keyword}"
Search intent (từ Research): ${brief.payload.searchIntent}
Features SERP: ${J(brief.payload.serp?.features)}
Dữ liệu cấu trúc các trang top (đọc thật từ trình duyệt): ${J(pages, 9000)}

Phân tích từng trang theo: topic coverage, content structure, entity coverage, search intent, internal links, content depth, freshness, authority signals, SERP features; rồi rút ra rankingLogic, commonPatterns, weaknesses (điểm yếu có thể khai thác).
JSON: {"competitors":[{"url":"","topicCoverage":"","structure":"","entityCoverage":"","searchIntent":"","internalLinks":"","depth":"","freshness":"","authoritySignals":"","serpFeatures":"","whyWinning":""}],"rankingLogic":[],"commonPatterns":[],"weaknesses":[]}`;
  const out = await askClaudeJson(prompt, CompSchema, log);
  await saveArtifact(ctx, "competitor", "competitor_intel", { ...out, rawPages: pages });
}

// ───────────────────────── 4. CONTENT GAP ─────────────────────────
const GapSchema = z.object({
  gaps: z
    .array(z.object({ question: str, whyUnsolved: str, evidence: str, priority: z.number().default(3), businessAngle: str }))
    .default([]),
  angle: str,
});

export async function contentGap(ctx: Ctx) {
  const { topic, project, log } = ctx;
  const brief = await latestArtifact(topic._id, "research_brief");
  const comp = await latestArtifact(topic._id, "competitor_intel");
  if (!brief || !comp) throw new Error("Thiếu Research hoặc Competitor");
  const own = await PageDoc.find({ projectId: project._id }).select("url title").limit(300).lean();
  const prompt = `Bạn là Content Gap Agent. KHÔNG hỏi "keyword nào volume cao?". Hãy hỏi: "Người dùng đang cần câu trả lời nào mà thị trường chưa giải quyết tốt?"
So sánh: Research × Competitor × Website hiện tại × Search intent × Business knowledge → tìm information gap.
Từ khoá: "${topic.keyword}"
Research: ${J({ intent: brief.payload.searchIntent, questions: brief.payload.questions, entities: brief.payload.entities })}
Competitor: ${J({ rankingLogic: comp.payload.rankingLogic, weaknesses: comp.payload.weaknesses, patterns: comp.payload.commonPatterns })}
Website hiện có (url/title): ${J(own, 4000)}
${await brandFor(ctx, "content_gap")}
JSON: {"gaps":[{"question":"","whyUnsolved":"","evidence":"","priority":1-5,"businessAngle":""}],"angle":"góc tiếp cận khác biệt cho bài"}`;
  const out = await askClaudeJson(prompt, GapSchema, log);
  await saveArtifact(ctx, "content_gap", "content_gap", out);
}

// ───────────────────────── 5. FACT CHECK ─────────────────────────
const FactSchema = z.object({
  claims: z
    .array(z.object({ claim: str, source: str, date: str, evidence: str, confidence: z.number().min(0).max(1).default(0.5), conflictGroup: str }))
    .default([]),
});

const words = (s: string) => new Set(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3));

export async function factCheck(ctx: Ctx) {
  const { topic, log } = ctx;
  const brief = await latestArtifact(topic._id, "research_brief");
  const gap = await latestArtifact(topic._id, "content_gap");
  if (!brief || !gap) throw new Error("Thiếu Research hoặc Content Gap");
  const prompt = `Bạn là Fact Check Agent — Agent quan trọng nhất. Writer KHÔNG được bịa kiến thức; hãy tạo lớp dữ liệu đã kiểm chứng.
Chủ đề: "${topic.keyword}". Các câu hỏi/gap cần có dữ kiện: ${J(gap.payload.gaps, 3000)}
Nguồn gợi ý từ Research: ${J(brief.payload.sources, 3000)}
Dùng tìm kiếm web nếu có thể. Với MỖI dữ kiện: Claim → Source (URL cụ thể) → Date (ngày nguồn, YYYY-MM-DD hoặc năm) → Evidence (trích NGUYÊN VĂN câu/đoạn trong nguồn) → Confidence (0–1).
Nếu hai nguồn mâu thuẫn, cho cùng "conflictGroup". Không có nguồn thì để source rỗng — KHÔNG bịa URL.
JSON: {"claims":[{"claim":"","source":"","date":"","evidence":"","confidence":0.0,"conflictGroup":""}]}`;
  const out = await askClaudeJson(prompt, FactSchema, log);

  // kiểm chứng thật: mở nguồn và đối chiếu evidence
  const verified = new Map<string, Set<string>>();
  for (const url of [...new Set(out.claims.map((c) => c.source).filter((s) => /^https?:\/\//.test(s)))].slice(0, 8)) {
    log(`Mở nguồn để đối chiếu: ${url}`);
    const p = await readPage(url, { log });
    verified.set(url, words([p.title, p.h1, ...p.paragraphs].join(" ")));
  }
  const groups = new Map<string, number>();
  out.claims.forEach((c) => c.conflictGroup && groups.set(c.conflictGroup, (groups.get(c.conflictGroup) || 0) + 1));
  const year = new Date().getFullYear();

  await Claim.deleteMany({ topicId: topic._id });
  const docs = [];
  for (const c of out.claims) {
    let flag: "ok" | "no_source" | "conflict" | "stale" = "ok";
    let confidence = c.confidence;
    const pageWords = verified.get(c.source);
    if (!/^https?:\/\//.test(c.source)) flag = "no_source";
    else if (pageWords) {
      const ev = words(c.evidence);
      const hit = [...ev].filter((w) => pageWords.has(w)).length;
      if (ev.size && hit / ev.size < 0.5) {
        flag = "no_source"; // nguồn mở được nhưng không chứa evidence
        confidence = Math.min(confidence, 0.2);
      }
    }
    if (flag === "ok" && (groups.get(c.conflictGroup) || 0) > 1) flag = "conflict";
    // nguồn gốc của chuẩn mực/văn bản pháp luật mang ngày ban hành cũ thì không phải là lỗi thời (xem src/lib/factFlag.ts)
    if (flag === "ok" && isStale(c, year)) flag = "stale";
    docs.push({ topicId: topic._id, claim: c.claim, source: c.source, date: c.date, evidence: c.evidence, confidence, flag });
  }
  const saved = await Claim.insertMany(docs);
  // knowledge package: chỉ claim đã kiểm chứng (ok, confidence ≥ 0.6) mới được Writer dùng
  const pkg = saved
    .filter((c: any) => c.flag === "ok" && c.confidence >= 0.6)
    .map((c: any, i: number) => ({ id: `C${i + 1}`, claim: c.claim, source: c.source, date: c.date, evidence: c.evidence }));
  await saveArtifact(ctx, "fact_check", "knowledge_package", {
    verified: pkg,
    flagged: saved.filter((c: any) => c.flag !== "ok" || c.confidence < 0.6).map((c: any) => ({ claim: c.claim, flag: c.flag, source: c.source })),
  });
  log(`Knowledge package: ${pkg.length} claim đã kiểm chứng, ${saved.length - pkg.length} bị đánh dấu`);
  if (!pkg.length) throw new Error("Không có claim nào được kiểm chứng — Writer không được phép viết. Cần người bổ sung nguồn.");
}
