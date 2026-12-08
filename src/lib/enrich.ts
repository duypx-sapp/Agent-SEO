// Làm giàu bài (Audit Post, lượt 2): logic thuần để kiểm chứng nguồn, làm sạch link, đọc sitemap. Không phụ thuộc DB/trình duyệt.

const strip = (h: string) => h.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const normText = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const normUrl = (u: string) => u.replace(/[#?].*$/, "").replace(/\/+$/, "").toLowerCase();
const hostOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };

// ───────── công cụ nghiên cứu ─────────
export type Engine = "firecrawl" | "exa" | "claude_web" | "chrome";
const KNOWN: Engine[] = ["firecrawl", "exa", "claude_web", "chrome"];

/** Thứ tự công cụ nghiên cứu: Firecrawl trước, hết token thì Exa, không có MCP thì tab Claude trên Chrome. */
export function enginesFromEnv(raw = process.env.RESEARCH_ENGINES): Engine[] {
  const list = (raw ?? "firecrawl,exa,claude_web").split(",").map((s) => s.trim().toLowerCase()).filter((s): s is Engine => (KNOWN as string[]).includes(s));
  return [...new Set(list)].length ? [...new Set(list)] : ["firecrawl", "exa", "claude_web"];
}

// ───────── kiểm chứng nguồn bằng code ─────────
export type SourceStatus = "verified" | "partial" | "unconfirmed" | "mismatch";

/**
 * Đối chiếu một dữ kiện với văn bản trang nguồn đã tải về.
 * verified = trích dẫn nguyên văn có trong trang; partial = không thấy trích dẫn nhưng mọi con số đều có;
 * mismatch = trang mở được nhưng không có trích dẫn lẫn con số (không được dùng); unconfirmed = không tải được trang (bị chặn/lỗi mạng), chưa kết luận.
 */
export function checkFinding(pageText: string | null, f: { excerpt?: string; value?: string; claim?: string }): SourceStatus {
  if (!pageText) return "unconfirmed";
  const page = normText(pageText);
  const ex = normText(f.excerpt ?? "").replace(/[“”"']/g, "");
  const pageNoQuote = page.replace(/[“”"']/g, "");
  if (ex.length >= 20 && pageNoQuote.includes(ex)) return "verified";
  // trích dẫn dài có thể khác dấu câu/khoảng trắng: so khớp theo 8 từ liên tiếp
  const w = ex.split(/\s+/).filter(Boolean);
  if (w.length >= 8) for (let i = 0; i + 8 <= w.length; i += 4) if (pageNoQuote.includes(w.slice(i, i + 8).join(" "))) return "verified";
  const digits = (s: string) => s.replace(/[.,\s]/g, "");
  const pageDigits = new Set((page.match(/\d[\d.,]*/g) ?? []).map(digits));
  const nums = ((f.value ?? "") + " " + (f.claim ?? "")).match(/\d[\d.,]*/g)?.map(digits).filter((d) => d.length >= 2) ?? [];
  if (nums.length && nums.every((n) => pageDigits.has(n))) return "partial";
  return "mismatch";
}

/** Chữ thuần từ HTML tải về (bỏ script/style/menu cơ bản). */
export function htmlToText(html: string): string {
  return strip(html.replace(/<(script|style|noscript|svg|nav|footer|header)\b[\s\S]*?<\/\1>/gi, " ").replace(/<br\s*\/?>|<\/p>|<\/h[1-6]>|<\/li>/gi, "\n"));
}

// ───────── sitemap ─────────
export function parseSitemapLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)\s*(?:\]\]>)?\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, "&"));
}

const SKIP_PATH = /\/(tag|category|author|page|feed|wp-json|wp-content|attachment|tim-kiem|search)\b|\.(jpg|jpeg|png|gif|webp|pdf|xml)$/i;

/** Lọc URL bài viết/trang của chính website, ưu tiên cùng danh mục (slug) với bài đang viết. */
export function pickSiteLinks(urls: string[], base: string, prefer: string[] = [], max = 80): { url: string; title: string }[] {
  const host = hostOf(base);
  const seen = new Set<string>();
  const items = urls
    .filter((u) => hostOf(u) === host && !SKIP_PATH.test(new URL(u).pathname) && new URL(u).pathname.length > 1)
    .filter((u) => { const k = normUrl(u); if (seen.has(k)) return false; seen.add(k); return true; })
    .map((url) => ({ url, title: titleFromSlug(url) }));
  const hit = (u: string) => prefer.some((p) => p && normUrl(u).includes(`/${p}/`));
  return [...items.filter((i) => hit(i.url)), ...items.filter((i) => !hit(i.url))].slice(0, max);
}

export const titleFromSlug = (u: string) => {
  try { return decodeURIComponent(new URL(u).pathname.split("/").filter(Boolean).pop() ?? "").replace(/[-_]+/g, " ").trim(); } catch { return ""; }
};

// ───────── làm sạch link trong bài ─────────
export type LinkRules = { host: string; internalAllowed: Set<string>; externalAllowed: Set<string>; maxInternal?: number; introWords?: number };

/**
 * Áp luật link lên HTML do AI viết (bắt buộc, không tin AI):
 * - không link trong heading; không link trong ~100 chữ đầu (sapo);
 * - link nội bộ chỉ được trỏ tới URL có trong sitemap; mỗi URL tối đa 1 lần; tối đa `maxInternal` link;
 * - link ngoài chỉ được trỏ tới nguồn đã nghiên cứu; luôn rel="nofollow noopener".
 * Link vi phạm bị gỡ thẻ <a> (giữ chữ) và được báo lại.
 */
export function sanitizeLinks(html: string, r: LinkRules): { html: string; removed: { href: string; reason: string }[]; internal: number; external: number } {
  const max = r.maxInternal ?? 6;
  const introWords = r.introWords ?? 100;
  const removed: { href: string; reason: string }[] = [];
  const usedInternal = new Set<string>();
  const usedExternal = new Set<string>();
  let internal = 0, external = 0;

  // tách thành [văn bản/thẻ khác][khối heading][...] để biết đang ở trong heading nào
  const parts = html.split(/(<h[1-6]\b[^>]*>[\s\S]*?<\/h[1-6]>)/gi);
  let words = 0;
  const out = parts.map((part, idx) => {
    const isHeading = idx % 2 === 1;
    const rebuilt = part.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (whole, attrs: string, inner: string, offset: number) => {
      const href = (attrs.match(/href\s*=\s*["']([^"']+)["']/i) ?? [])[1] ?? "";
      const before = strip(part.slice(0, offset)).split(/\s+/).filter(Boolean).length;
      const drop = (reason: string) => { removed.push({ href, reason }); return inner; };
      if (!/^https?:\/\//i.test(href)) return drop("link không hợp lệ");
      if (isHeading) return drop("link trong heading");
      if (words + before < introWords) return drop("link trong đoạn mở đầu");
      const key = normUrl(href);
      if (hostOf(href) === r.host) {
        if (!r.internalAllowed.has(key) && !r.externalAllowed.has(key)) return drop("URL nội bộ không có trong sitemap"); // nguồn nghiên cứu nằm trên chính website vẫn được giữ
        if (usedInternal.has(key)) return drop("trùng URL đích trong bài");
        if (internal >= max) return drop(`vượt tối đa ${max} link nội bộ`);
        usedInternal.add(key); internal++;
        return `<a href="${href}">${inner}</a>`;
      }
      if (!r.externalAllowed.has(key)) return drop("link ngoài không thuộc nguồn đã nghiên cứu");
      usedExternal.add(key); external++;
      return `<a href="${href}" rel="nofollow noopener" target="_blank">${inner}</a>`;
    });
    words += strip(part).split(/\s+/).filter(Boolean).length;
    return rebuilt;
  });
  return { html: out.join(""), removed, internal, external };
}

/** Số liệu trong `html` không xuất hiện trong nguồn đã cho (cảnh báo bịa số liệu). */
export function numbersNotInSources(html: string, sources: string): string[] {
  const text = strip(html);
  const digits = (s: string) => s.replace(/[.,\s]/g, "");
  const known = new Set((sources.match(/\d[\d.,]*/g) ?? []).map(digits));
  const out = new Set<string>();
  for (const m of text.match(/\d[\d.,]*\s?%?/g) ?? []) {
    const d = digits(m.replace("%", ""));
    if (d.length < 2 && !m.includes("%")) continue;
    if (/^(19|20)\d{2}$/.test(d)) continue; // năm
    if (!known.has(d)) out.add(m.trim());
  }
  return [...out];
}
