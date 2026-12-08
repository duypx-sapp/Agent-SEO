import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { connectDB } from "./db";
import { KnowledgeDoc } from "./models";

export const PRODUCTS: Record<string, { label: string; match: RegExp; dirs?: string[] }> = {
  acca: { label: "ACCA", match: /\bacca\b/i },
  cfa: { label: "CFA", match: /\bcfa\b/i },
  cgma: { label: "CGMA", match: /\bcgma\b/i },
  cma: { label: "CMA", match: /\bcma\b/i },
  ifrs: { label: "IFRS", match: /\bifrs\b/i },
  shared: { label: "Dùng chung", match: /(?!)/, dirs: ["_shared"] }, // quy chuẩn chung (hình ảnh…), không bao giờ khớp từ khoá
  // thư mục đã đổi tên từ "shortcourse" → "tài chính cho lãnh đạo"; chấp nhận cả hai
  shortcourse: { label: "Tài chính cho Lãnh đạo", match: /short\s*course|khoá ngắn|khóa ngắn|làm chủ tài chính|tài chính cho lãnh đạo/i, dirs: ["tài chính cho lãnh đạo", "shortcourse"] },
};

/** Loại tài liệu suy ra từ tên file. */
export function docTypeOf(file: string): string {
  const f = file.toLowerCase();
  const rules: [RegExp, string][] = [
    [/quy-chuan-hinh-anh/, "image_standards"],
    [/design-system|moodboard|visual-identity/, "visual"],
    [/outline/, "outline"],
    [/prompt-gemini|prompt_gemini/, "prompt"],
    [/seo-input/, "seo_input"],
    [/index|readme/, "index"],
    [/overview|tong-quan/, "overview"],
    [/curriculum/, "curriculum"],
    [/outcome/, "outcomes"],
    [/differentiation|positioning|competit/, "differentiation"],
    [/pricing|offer/, "pricing"],
    [/icp|buyer-archetype|persona/, "icp"],
    [/journey|commitment-ladder/, "journey"],
    [/messaging/, "messaging"],
    [/pillar/, "pillars"],
    [/sales-script|sales_script/, "sales"],
    [/objection/, "objection"],
    [/faq/, "faq"],
    [/tone|voice/, "tone"],
    [/compliance/, "compliance"],
    [/glossary/, "glossary"],
    [/proof|social-proof/, "proof"],
    [/faculty/, "faculty"],
    [/competency|roadmap/, "career"],
    [/campaign|marketing-plan|plan/, "campaign"],
    [/biz-model|chien-luoc/, "strategy"],
    [/privacy/, "privacy"],
  ];
  return rules.find(([re]) => re.test(f))?.[1] ?? "other";
}

export const nameOf = (content: string, file: string) =>
  (content.match(/^#\s+(.+)$/m)?.[1] ?? file.replace(/\.md$/, "")).trim().slice(0, 140);

/** Đọc thư mục knowledge/<product>/*.md và upsert vào MongoDB (idempotent, theo hash). */
export async function importKnowledge(root = path.resolve(process.cwd(), "knowledge")) {
  await connectDB();
  const stats = { added: 0, updated: 0, unchanged: 0, removed: 0 };
  for (const product of Object.keys(PRODUCTS)) {
    const dir = (PRODUCTS[product].dirs ?? [product]).map((d) => path.join(root, d)).find((d) => fs.existsSync(d));
    if (!dir) continue;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith(".md"));
    for (const file of files) {
      const content = fs.readFileSync(path.join(dir, file), "utf8");
      const hash = crypto.createHash("md5").update(content).digest("hex");
      const cur: any = await KnowledgeDoc.findOne({ product, file });
      if (cur?.hash === hash && cur?.docType === docTypeOf(file)) { stats.unchanged++; continue; }
      await KnowledgeDoc.updateOne({ product, file }, { product, file, docType: docTypeOf(file), title: nameOf(content, file), content, hash }, { upsert: true });
      cur ? stats.updated++ : stats.added++;
    }
    const gone = await KnowledgeDoc.deleteMany({ product, file: { $nin: files } });
    stats.removed += gone.deletedCount || 0;
  }
  return stats;
}

export function detectProduct(keyword: string): string | null {
  for (const [k, v] of Object.entries(PRODUCTS)) if (v.match.test(keyword)) return k;
  return null;
}

/** Loại tài liệu nào mỗi Agent cần, theo thứ tự ưu tiên. */
export const NEEDS: Record<string, string[]> = {
  research: ["overview", "icp", "pillars", "journey", "outline", "seo_input"],
  competitor: ["differentiation", "overview"],
  content_gap: ["icp", "journey", "pillars", "differentiation", "faq", "overview"],
  fact_check: ["overview", "curriculum", "pricing", "outcomes", "faq"],
  writer: ["tone", "messaging", "overview", "outcomes", "differentiation", "curriculum", "faq", "pricing", "compliance", "glossary", "proof", "outline"],
  seo_qa: ["tone", "compliance", "glossary", "messaging"],
};

/** Loại tài liệu cần đưa lên đầu theo ý định của từ khoá (vd "học phí" → pricing). */
const INTENT_BOOST: [RegExp, string[]][] = [
  [/học phí|giá|chi phí|bao nhiêu|lệ phí|ưu đãi|học bổng/i, ["pricing"]],
  [/lộ trình|môn học|chương trình|syllabus|nội dung|thời gian học|bao lâu/i, ["curriculum", "career"]],
  [/việc làm|lương|cơ hội|nghề nghiệp|thăng tiến|sau khi/i, ["outcomes", "career"]],
  [/so sánh|khác nhau|hay|vs|nên chọn|có nên/i, ["differentiation"]],
  [/giảng viên|mentor|thầy|cô/i, ["faculty"]],
  [/là gì|có khó không|có đáng|câu hỏi|điều kiện/i, ["faq", "overview"]],
];

export function prioritize(agent: string, keyword: string): string[] {
  const base = NEEDS[agent] ?? ["overview"];
  if (agent === "seo_qa") return base; // QA ưu tiên tone/compliance, không theo ý định từ khoá
  const boost = INTENT_BOOST.filter(([re]) => re.test(keyword)).flatMap(([, t]) => t);
  return [...new Set([...boost, ...base])];
}

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n) + "\n…(cắt bớt)" : s);

/**
 * Chọn tài liệu theo khoá học của từ khoá + nhu cầu của Agent, giới hạn tổng số ký tự
 * (prompt được dán vào chat web nên không thể nhét toàn bộ ~3MB dữ liệu).
 */
export async function knowledgeFor(agent: string, keyword: string, budget = 14000, perDoc = 3500, productOverride?: string): Promise<string> {
  const product = productOverride ?? detectProduct(keyword);
  if (!product) return "";
  const docs: any[] = await KnowledgeDoc.find({ product }).select("docType title content").lean();
  if (!docs.length) return "";
  const order = prioritize(agent, keyword);
  const picked: any[] = [];
  for (const t of order) picked.push(...docs.filter((d) => d.docType === t && !picked.includes(d)));
  let used = 0;
  const parts: string[] = [];
  for (const d of picked) {
    const chunk = `### [${d.docType}] ${d.title}\n${cut(d.content.replace(/\n{3,}/g, "\n\n").trim(), perDoc)}`;
    if (used + chunk.length > budget) break;
    parts.push(chunk);
    used += chunk.length;
  }
  return parts.length ? `\n\nTÀI LIỆU NỘI BỘ SAPP — ${PRODUCTS[product].label} (nguồn sự thật về sản phẩm; không nói trái nội dung này):\n${parts.join("\n\n")}` : "";
}

/**
 * Tài liệu để rút PHONG CÁCH HÌNH ẢNH của một sản phẩm: nhận diện hình ảnh/visual identity trước,
 * rồi tone, đối tượng (ICP), trụ cột nội dung, tổng quan. Trả "" nếu sản phẩm chưa có knowledge.
 */
export async function imageBrandContext(product: string, budget = 7000, perDoc = 2800): Promise<string> {
  const docs: any[] = await KnowledgeDoc.find({ product }).select("docType title file content").lean();
  if (!docs.length) return "";
  const isVisual = (d: any) => /visual|identity|design-system|nhan-dien|brand-guide/i.test(`${d.file} ${d.title}`);
  const picked: any[] = [...docs.filter(isVisual)];
  for (const t of ["tone", "icp", "pillars", "messaging", "overview"]) picked.push(...docs.filter((d) => d.docType === t && !picked.includes(d)));
  let used = 0;
  const parts: string[] = [];
  for (const d of picked) {
    const chunk = `### ${d.title}\n${cut(d.content.replace(/\n{3,}/g, "\n\n").trim(), perDoc)}`;
    if (used + chunk.length > budget) break;
    parts.push(chunk);
    used += chunk.length;
  }
  return parts.join("\n\n");
}

