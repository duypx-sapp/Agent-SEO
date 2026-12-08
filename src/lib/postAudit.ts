// Audit Post Agent (mục 9 trong Agent-SEO.txt): logic thuần, kiểm thử được, không phụ thuộc DB/trình duyệt.

export type Q = { q: string; position: number; impressions: number; clicks: number; ctr: number };
export type PageQ = { url: string; title?: string; queries: Q[] };

export const SD_MIN = 4; // "Striking Distance": vị trí trung bình 4–15
export const SD_MAX = 15;
export const PLACEHOLDER_RE = /\[CHÈN DỮ LIỆU THỰC TẾ:[^\]]*\]/g;

const norm = (u: string) => u.replace(/[#?].*$/, "").replace(/\/+$/, "").toLowerCase();
const normQ = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const strip = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
export const sameUrl = (a: string, b: string) => norm(a) === norm(b);

/** CTR kỳ vọng theo vị trí (đường chuẩn ngành xấp xỉ, dùng để đánh dấu Title cần cải thiện CTR). */
export function expectedCtr(position: number): number {
  const p = Math.round(position);
  const table: Record<number, number> = { 1: 0.28, 2: 0.15, 3: 0.1, 4: 0.065, 5: 0.05, 6: 0.04, 7: 0.032, 8: 0.027, 9: 0.023, 10: 0.02 };
  return table[p] ?? (p <= 15 ? 0.012 : 0.006);
}

export type Conflict = {
  query: string;
  urls: { url: string; position: number; impressions: number; clicks: number }[];
  primary: string; // URL nên giữ lại: nhiều click nhất, hoà thì thứ hạng tốt nhất
};

/** Keyword Cannibalization: cùng một truy vấn có từ 2 URL trở lên cùng xuất hiện (thứ hạng ≤ 30) với hiển thị đáng kể. */
export function findConflicts(pages: PageQ[], minImpressions = 10): Conflict[] {
  const byQuery = new Map<string, { query: string; urls: Map<string, Conflict["urls"][number]> }>();
  for (const p of pages)
    for (const q of p.queries || []) {
      if (!q.q || q.position > 30 || q.impressions < minImpressions) continue;
      const key = normQ(q.q);
      const e = byQuery.get(key) ?? { query: q.q, urls: new Map() };
      e.urls.set(norm(p.url), { url: p.url, position: q.position, impressions: q.impressions, clicks: q.clicks });
      byQuery.set(key, e);
    }
  const out: Conflict[] = [];
  for (const e of byQuery.values()) {
    if (e.urls.size < 2) continue;
    const urls = [...e.urls.values()].sort((a, b) => b.clicks - a.clicks || a.position - b.position);
    out.push({ query: e.query, urls, primary: urls[0].url });
  }
  return out.sort((a, b) => b.urls.reduce((s, u) => s + u.impressions, 0) - a.urls.reduce((s, u) => s + u.impressions, 0));
}

export type Candidate = {
  url: string;
  title: string;
  main: Q; // truy vấn chính: trong 4–15, nhiều hiển thị nhất
  secondary: Q[]; // cụm từ khoá phụ tiềm năng (nhiều hiển thị)
  conflicts: Conflict[];
  lowCtr: boolean; // đang Top 4–7 nhưng CTR thấp hơn mức kỳ vọng
  expectedCtr: number;
};

/** Bước 1: lọc URL Striking Distance, ưu tiên nhiều hiển thị. */
export function selectCandidates(pages: PageQ[], opts: { minImpressions?: number; max?: number } = {}): Candidate[] {
  const minImpr = opts.minImpressions ?? 50;
  const conflicts = findConflicts(pages);
  const out: Candidate[] = [];
  for (const p of pages) {
    const sd = (p.queries || []).filter((q) => q.position >= SD_MIN && q.position <= SD_MAX && q.impressions >= minImpr);
    if (!sd.length) continue;
    const main = [...sd].sort((a, b) => b.impressions - a.impressions)[0];
    const secondary = (p.queries || [])
      .filter((q) => q !== main && q.position <= 30 && q.impressions >= Math.max(10, minImpr / 3))
      .sort((a, b) => b.impressions - a.impressions)
      .slice(0, 8);
    const exp = expectedCtr(main.position);
    out.push({
      url: p.url,
      title: p.title || "",
      main,
      secondary,
      conflicts: conflicts.filter((c) => c.urls.some((u) => sameUrl(u.url, p.url))),
      lowCtr: main.position <= 7 && main.ctr < exp,
      expectedCtr: exp,
    });
  }
  return out.sort((a, b) => b.main.impressions - a.main.impressions).slice(0, opts.max ?? 10);
}

/** Truy vấn có nhiều hiển thị nhưng chưa xuất hiện trong nội dung bài (gợi ý LSI/semantic còn thiếu). */
export function missingQueries(text: string, queries: Q[], minImpressions = 20): Q[] {
  const body = normQ(text);
  return queries.filter((q) => q.impressions >= minImpressions && !body.includes(normQ(q.q)));
}

// ───────── chèn nội dung mới vào HTML bài ─────────

/**
 * Chèn `add` vào CUỐI phần (section) của heading có chữ `heading`: ngay trước heading kế tiếp cùng hoặc cao cấp hơn,
 * hoặc cuối bài nếu là phần cuối. Không động vào chữ nào khác. Trả null nếu không tìm thấy heading.
 * Bài dùng block editor (có <!-- wp: -->) thì bọc nội dung mới trong khối HTML để không làm hỏng block.
 */
export function insertAfterSection(html: string, heading: string, add: string): string | null {
  const want = normQ(strip(heading));
  if (!want) return null;
  const re = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
  const heads: { level: number; start: number; end: number; text: string }[] = [];
  for (let m: RegExpExecArray | null; (m = re.exec(html)); ) {
    // lùi start về comment mở block nếu ngay trước heading có <!-- wp:heading -->
    let start = m.index;
    const before = html.slice(0, start);
    const c = before.match(/<!--\s*wp:heading[^>]*-->\s*$/);
    if (c) start -= c[0].length;
    heads.push({ level: Number(m[1]), start, end: m.index + m[0].length, text: normQ(strip(m[2])) });
  }
  let i = heads.findIndex((h) => h.text === want);
  if (i === -1) i = heads.findIndex((h) => h.text.includes(want) || want.includes(h.text));
  if (i === -1) return null;
  const next = heads.slice(i + 1).find((h) => h.level <= heads[i].level);
  const at = next ? next.start : html.length;
  const block = /<!--\s*wp:/.test(html) ? `\n<!-- wp:html -->\n${add.trim()}\n<!-- /wp:html -->\n\n` : `\n${add.trim()}\n`;
  return html.slice(0, at) + block + html.slice(at);
}

// ───────── an toàn nội dung ─────────

export const placeholdersIn = (s: string): string[] => s.match(PLACEHOLDER_RE) ?? [];

/**
 * Số liệu trong nội dung mới mà KHÔNG có trong nguồn đã cung cấp (bài gốc, tài liệu nội bộ, SERP/đối thủ đã đọc).
 * Dùng để cảnh báo người duyệt (Zero Hallucination). Bỏ qua số nằm trong thẻ [CHÈN DỮ LIỆU THỰC TẾ: …].
 */
export function unsupportedNumbers(added: string, source: string): string[] {
  const text = strip(added).replace(PLACEHOLDER_RE, " ");
  const digits = (s: string) => s.replace(/[.,\s]/g, "");
  const known = new Set((source.match(/\d[\d.,]*/g) ?? []).map(digits));
  const out = new Set<string>();
  for (const m of text.match(/\d[\d.,]*\s?%?/g) ?? []) {
    const d = digits(m.replace("%", ""));
    if (d.length < 2 && !m.includes("%")) continue; // bỏ số 1 chữ số (đánh số mục, "3 bước")
    if (!known.has(d)) out.add(m.trim());
  }
  return [...out];
}
