import fs from "node:fs";
import path from "node:path";
import { z } from "zod";

/**
 * Brain map: bản đồ tri thức có cấu trúc cho TỪNG sản phẩm, dựng từ Knowledge nội bộ (knowledge/<sản phẩm>/*.md).
 * Mỗi dữ kiện kèm `quote` NGUYÊN VĂN và `source` để máy kiểm tra lại (verifyBrain) — không có quote khớp thì không được tin.
 * Agent dùng "thẻ" gọn theo vai trò (brainCard) thay vì phải đọc cắt ngắn từng tài liệu.
 */
export const BRAIN_DIR = () => path.resolve(process.cwd(), "knowledge", "_brain");
export const KNOWLEDGE_DIR = () => path.resolve(process.cwd(), "knowledge");

const s = z.string().default("");
const ss = z.array(z.string()).default([]);

export const FactSchema = z.object({
  id: z.string(), // F1, F2…
  topic: z.enum(["pricing", "duration", "exam", "requirements", "outcomes", "curriculum", "faculty", "policy", "positioning", "other"]).default("other"),
  statement: z.string(),
  quote: z.string(), // trích NGUYÊN VĂN từ file nguồn
  source: z.string(), // đường dẫn tương đối trong knowledge/, vd "cma/1-product-overview-cma-v2.md"
  status: z.enum(["current", "needs_confirm"]).default("current"), // needs_confirm: tài liệu có dấu hiệu cũ/mâu thuẫn
});

export const BrainSchema = z.object({
  product: z.string(), // acca | cfa | cgma | cma | ifrs | shortcourse
  label: z.string(),
  version: s,
  builtFrom: ss, // các file nguồn đã đọc
  identity: z.object({ oneLiner: s, whatItIs: s, awardingBody: s, audience: ss, notFor: ss }).default({ oneLiner: "", whatItIs: "", awardingBody: "", audience: [], notFor: [] }),
  facts: z.array(FactSchema).default([]),
  entities: z.array(z.object({ name: z.string(), type: s, definition: s })).default([]),
  attributes: z.object({ root: ss, unique: ss, rare: ss }).default({ root: [], unique: [], rare: [] }), // phân loại thuộc tính cho Semantic SEO
  audience: z
    .array(z.object({ segment: z.string(), pains: ss, goals: ss, objections: ss }))
    .default([]),
  intents: z
    .array(z.object({ intent: z.string(), type: s, funnel: s, answerWith: ss, notes: s })) // answerWith: id fact hoặc file nguồn
    .default([]),
  comparisons: z
    .array(z.object({ vs: z.string(), axes: z.array(z.object({ axis: z.string(), thisProduct: s, other: s })).default([]), stance: s, quote: s, source: s }))
    .default([]),
  messaging: z
    .object({ positioning: s, tagline: s, pillars: z.array(z.object({ name: z.string(), summary: s })).default([]), proofPoints: z.array(z.object({ point: z.string(), quote: s, source: s })).default([]) })
    .default({ positioning: "", tagline: "", pillars: [], proofPoints: [] }),
  voice: z.object({ do: ss, dont: ss, notes: s }).default({ do: [], dont: [], notes: "" }),
  compliance: z
    .object({ mustSay: ss, mustNotSay: ss, disclaimers: ss, rules: z.array(z.object({ rule: z.string(), quote: s, source: s })).default([]) })
    .default({ mustSay: [], mustNotSay: [], disclaimers: [], rules: [] }),
  visual: z
    .object({
      palette: z.array(z.object({ name: s, hex: s, role: s })).default([]),
      style: s,
      imagery: ss,
      avoid: ss,
      typography: s,
      source: s,
    })
    .default({ palette: [], style: "", imagery: [], avoid: [], typography: "", source: "" }),
  related: z.array(z.object({ product: z.string(), relation: z.string() })).default([]),
  docIndex: z.array(z.object({ file: z.string(), docType: s, covers: ss, useFor: ss })).default([]),
  gaps: ss, // điều Knowledge CHƯA có / mâu thuẫn, để người bổ sung
});
export type Brain = z.infer<typeof BrainSchema>;

// ───────── đọc ─────────
export function loadBrain(product: string): Brain | null {
  const f = path.join(BRAIN_DIR(), `${product}.json`);
  if (!fs.existsSync(f)) return null;
  try { return BrainSchema.parse(JSON.parse(fs.readFileSync(f, "utf8"))); } catch { return null; }
}
export const listBrains = (): string[] =>
  fs.existsSync(BRAIN_DIR()) ? fs.readdirSync(BRAIN_DIR()).filter((f) => f.endsWith(".json") && !f.startsWith("_")).map((f) => f.replace(/\.json$/, "")) : [];

// ───────── kiểm chứng trích dẫn ─────────
export const normQuote = (t: string) =>
  t
    .normalize("NFC")
    .toLowerCase()
    .replace(/[“”„‟"']/g, "")
    .replace(/[–—−]/g, "-")
    .replace(/[*_`\\>#|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export type VerifyResult = { ok: boolean; errors: string[]; warnings: string[]; stats: { facts: number; quotes: number; quotesOk: number; entities: number; intents: number } };

export function verifyBrain(b: Brain, root = KNOWLEDGE_DIR()): VerifyResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const cache = new Map<string, string | null>();
  const text = (rel: string) => {
    if (!cache.has(rel)) {
      const p = path.join(root, rel);
      cache.set(rel, fs.existsSync(p) ? normQuote(fs.readFileSync(p, "utf8")) : null);
    }
    return cache.get(rel)!;
  };
  let quotes = 0, quotesOk = 0;
  const check = (what: string, quote: string, source: string) => {
    if (!quote.trim() && !source.trim()) return; // mục không bắt buộc trích dẫn
    quotes++;
    const t = text(source);
    if (t == null) return void errors.push(`${what}: file nguồn không tồn tại: ${source}`);
    const q = normQuote(quote);
    if (q.length < 12) return void errors.push(`${what}: quote quá ngắn (<12 ký tự) để kiểm chứng`);
    if (!t.includes(q)) return void errors.push(`${what}: quote KHÔNG có nguyên văn trong ${source}: "${quote.slice(0, 80)}"`);
    quotesOk++;
  };
  const ids = new Set<string>();
  for (const f of b.facts) {
    if (ids.has(f.id)) errors.push(`fact trùng id ${f.id}`);
    ids.add(f.id);
    if (!f.quote.trim() || !f.source.trim()) errors.push(`fact ${f.id}: thiếu quote/source`);
    else check(`fact ${f.id}`, f.quote, f.source);
  }
  b.comparisons.forEach((c, i) => check(`comparison #${i + 1} (${c.vs})`, c.quote, c.source));
  b.messaging.proofPoints.forEach((p, i) => check(`proofPoint #${i + 1}`, p.quote, p.source));
  b.compliance.rules.forEach((r, i) => check(`compliance rule #${i + 1}`, r.quote, r.source));
  for (const f of b.builtFrom) if (text(f) == null) errors.push(`builtFrom: file không tồn tại: ${f}`);
  for (const d of b.docIndex) if (text(d.file) == null) errors.push(`docIndex: file không tồn tại: ${d.file}`);
  for (const it of b.intents) for (const a of it.answerWith) if (/^F\d+$/.test(a) && !ids.has(a)) errors.push(`intent "${it.intent}": tham chiếu fact không có: ${a}`);
  if (b.facts.length < 8) warnings.push(`chỉ ${b.facts.length} fact (<8)`);
  if (!b.intents.length) warnings.push("chưa có intent nào");
  if (!b.compliance.mustNotSay.length && !b.compliance.rules.length) warnings.push("chưa có quy tắc tuân thủ/điều không được nói");
  if (!b.visual.palette.length && !b.visual.style) warnings.push("chưa có nhận diện hình ảnh (visual)");
  return { ok: errors.length === 0, errors, warnings, stats: { facts: b.facts.length, quotes, quotesOk, entities: b.entities.length, intents: b.intents.length } };
}

// ───────── thẻ gọn theo vai trò Agent ─────────
export type BrainView = "research" | "competitor" | "content_gap" | "fact_check" | "writer" | "seo_qa" | "enrich" | "image";

const line = (label: string, v: string | string[]) => {
  const t = Array.isArray(v) ? v.filter(Boolean).join("; ") : v;
  return t ? `- ${label}: ${t}` : "";
};
const cutText = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1) + "…" : t);

/** Từ khoá → loại dữ kiện cần đưa lên đầu (vd "học phí" → pricing). */
const TOPIC_HINTS: [RegExp, string[]][] = [
  [/học phí|giá|chi phí|bao nhiêu|lệ phí|ưu đãi|học bổng/i, ["pricing"]],
  [/lộ trình|môn học|chương trình|bao lâu|thời gian|thời lượng/i, ["duration", "curriculum"]],
  [/thi|đề|điều kiện|yêu cầu|tỷ lệ đỗ|pass/i, ["exam", "requirements"]],
  [/lương|việc làm|làm gì|nghề|thăng tiến|cơ hội|sau khi/i, ["outcomes"]],
  [/so sánh|khác|nên chọn|hay/i, ["positioning"]],
  [/giảng viên|mentor/i, ["faculty"]],
];
const words = (t: string) => new Set(t.normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2));

/** Xếp dữ kiện theo độ liên quan tới từ khoá (trùng từ + đúng loại); dữ kiện cần xác nhận xếp sau cùng mức điểm. */
export function rankFacts(facts: Brain["facts"], keyword: string): Brain["facts"] {
  if (!keyword.trim()) return facts;
  const kw = words(keyword);
  const topics = new Set(TOPIC_HINTS.filter(([re]) => re.test(keyword)).flatMap(([, t]) => t));
  const score = (f: Brain["facts"][number]) => {
    let sc = topics.has(f.topic) ? 3 : 0;
    const w = words(f.statement);
    for (const k of kw) if (w.has(k)) sc += 1;
    return sc - (f.status === "needs_confirm" ? 0.5 : 0);
  };
  return facts.map((f, i) => ({ f, i, sc: score(f) })).sort((a, b) => b.sc - a.sc || a.i - b.i).map((x) => x.f);
}

type Section = { title: string; rows: string[]; cap: number };

/**
 * Thẻ gọn của brain map theo vai trò. Mỗi mục có HẠN MỨC riêng (cắt theo từng dòng, không cắt giữa dòng) nên
 * phần quan trọng nhất (tuân thủ, giọng văn) không bao giờ bị dữ kiện dài lấn mất. `keyword` dùng để xếp dữ kiện liên quan lên đầu.
 */
export function brainCard(b: Brain, view: BrainView, budget = 5000, keyword = ""): string {
  const idn = [line("Là gì", b.identity.whatItIs), line("Tóm tắt", b.identity.oneLiner), line("Đơn vị cấp", b.identity.awardingBody), line("Dành cho", b.identity.audience), line("KHÔNG dành cho", b.identity.notFor)];
  const facts = (topics?: string[]) =>
    rankFacts(b.facts.filter((f) => !topics || topics.includes(f.topic)), keyword).map((f) => `- [${f.id}] ${f.statement}${f.status === "needs_confirm" ? " (CẦN XÁC NHẬN: tài liệu có thể cũ/mâu thuẫn)" : ""} (nguồn: ${f.source})`);
  const intents = b.intents.map((i) => `- [${i.type}${i.funnel ? "/" + i.funnel : ""}] ${i.intent}${i.notes ? " — " + i.notes : ""}`);
  const cmp = b.comparisons.map((c) => `- vs ${c.vs}: ${c.stance}${c.axes.length ? " | " + c.axes.slice(0, 5).map((a) => `${a.axis}: ${a.thisProduct} / ${a.other}`).join("; ") : ""}`);
  const aud = b.audience.map((a) => `- ${a.segment}: nỗi đau ${a.pains.slice(0, 3).join(", ")}; mục tiêu ${a.goals.slice(0, 3).join(", ")}${a.objections.length ? "; băn khoăn " + a.objections.slice(0, 3).join(", ") : ""}`);
  const ent = b.entities.map((e) => `- ${e.name} (${e.type}): ${e.definition}`);
  const voice = [line("Nên", b.voice.do), line("Không nên", b.voice.dont), line("Ghi chú", b.voice.notes)];
  const compl = [line("KHÔNG được nói/làm", b.compliance.mustNotSay), line("Phải nói", b.compliance.mustSay), line("Disclaimer", b.compliance.disclaimers), ...b.compliance.rules.map((r) => `- ${r.rule}`)];
  const gaps = b.gaps.map((g) => `- ${g}`);
  const S = (title: string, rows: string[], cap: number): Section => ({ title, rows: rows.filter(Boolean), cap });
  let secs: Section[] = [];

  if (view === "image") {
    const v = b.visual;
    secs = [S("NHẬN DIỆN HÌNH ẢNH (từ tài liệu thương hiệu)", [line("Phong cách", v.style), line("Bảng màu", v.palette.map((p) => `${p.name} ${p.hex}${p.role ? ` (${p.role})` : ""}`.trim())), line("Hình ảnh nên có", v.imagery), line("Tránh", v.avoid), line("Chữ/typography", v.typography)], budget)];
  } else {
    const head = S(`BRAIN MAP — ${b.label}`, idn, view === "competitor" ? 600 : 800);
    if (view === "research")
      secs = [head, S("Intent người dùng thường có", intents, 1500), S("Đối tượng", aud, 900), S("Thực thể", ent.slice(0, 20), 700), S("Thuộc tính (Root/Unique/Rare)", [line("Root", b.attributes.root), line("Unique", b.attributes.unique), line("Rare", b.attributes.rare)], 500), S("Liên quan sản phẩm khác", b.related.map((r) => `- ${r.product}: ${r.relation}`), 300)];
    if (view === "competitor") secs = [head, S("So sánh/định vị", cmp, 2600), S("Định vị", [line("Định vị", b.messaging.positioning)], 600), S("Điều Knowledge CHƯA có", gaps, 500)];
    if (view === "content_gap") secs = [head, S("Đối tượng và nỗi đau", aud, 1300), S("Intent", intents, 1600), S("Điều Knowledge CHƯA có", gaps, 900)];
    if (view === "fact_check") secs = [head, S("Dữ kiện nội bộ đã có nguồn", facts(), 3300), S("Thực thể", ent.slice(0, 15), 800)];
    if (view === "writer" || view === "enrich")
      secs = [
        head,
        S("Tuân thủ (BẮT BUỘC, ưu tiên cao nhất)", compl, 1100),
        S("Giọng văn", voice, 600),
        S("Dữ kiện nội bộ (chỉ dùng đúng như ghi; có thể trích)", facts(), 1500),
        S("So sánh", cmp, 500),
        S("Định vị & trụ cột", [line("Định vị", b.messaging.positioning), ...b.messaging.pillars.map((p) => `- Trụ cột ${p.name}: ${p.summary}`)], 450),
        ...(view === "enrich" ? [S("Intent", intents, 450), S("Điều Knowledge CHƯA có (cần nguồn ngoài)", gaps, 300)] : []),
        S("Thuật ngữ", ent.slice(0, 12), 250),
      ];
    if (view === "seo_qa") secs = [S("Tuân thủ (reject nếu vi phạm)", compl, 1700), S("Giọng văn", voice, 700), S("Dữ kiện nội bộ để đối chiếu", facts(["pricing", "duration", "exam", "requirements", "outcomes", "policy"]), 1800), head];
  }

  let out = "";
  for (const sec of secs) {
    if (!sec.rows.length) continue;
    const room = Math.min(sec.cap, budget - out.length - sec.title.length - 4);
    if (room < 120) continue;
    let body = "";
    for (const r of sec.rows) {
      if (body.length + r.length + 1 > room) { if (!body) body = cutText(r, room); break; }
      body += r + "\n";
    }
    out += `${sec.title}:\n${body.trimEnd()}\n\n`;
  }
  return out.trim() ? `\n\nBRAIN MAP SẢN PHẨM (đã kiểm chứng trích dẫn; nguồn sự thật nội bộ):\n${out.trim()}` : "";
}
