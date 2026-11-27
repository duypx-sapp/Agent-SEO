// Ràng buộc cứng cho Audit Agent (mục 2.3 trong Agent-SEO.txt).
// Mọi đề xuất phải qua validateProposals() trước khi lưu.

export type Proposal = {
  sourceUrl: string;
  targetUrl: string;
  anchor: string;
  keyword: string;
  position: number;
  context: string; // câu/đoạn chứa anchor trong nội dung nguồn
};

export type SourcePage = {
  url: string;
  title: string;
  paragraphs: string[]; // phần thân, theo thứ tự (đoạn 0 = đoạn mở đầu)
  existingLinks: { href: string; anchor: string }[];
};

export const MAX_LINKS_PER_PAGE = 5;
export const MIN_POS = 4;
export const MAX_POS = 15;

const norm = (u: string) => u.replace(/[#?].*$/, "").replace(/\/+$/, "").toLowerCase();

export function validateProposals(
  proposals: Proposal[],
  pages: Map<string, SourcePage>
): { accepted: Proposal[]; rejected: { proposal: Proposal; reason: string }[] } {
  const accepted: Proposal[] = [];
  const rejected: { proposal: Proposal; reason: string }[] = [];
  const perSource = new Map<string, Set<string>>();

  for (const p of proposals) {
    const reject = (reason: string) => rejected.push({ proposal: p, reason });
    const src = pages.get(norm(p.sourceUrl));
    if (!src) { reject("Không có nội dung URL nguồn"); continue; }
    if (norm(p.sourceUrl) === norm(p.targetUrl)) { reject("Tự liên kết đến chính bài viết"); continue; }
    if (p.position < MIN_POS || p.position > MAX_POS) { reject(`Thứ hạng ${p.position} ngoài Top ${MIN_POS}–${MAX_POS}`); continue; }
    if (!p.anchor.trim() || p.anchor.length > 80) { reject("Anchor rỗng hoặc quá dài"); continue; }
    if (norm(p.anchor) === norm(p.keyword) && p.anchor.split(/\s+/).length > 6) { reject("Anchor nhồi từ khoá"); continue; }

    // phải nằm trong thân bài, KHÔNG phải đoạn mở đầu (đoạn 0)
    const idx = src.paragraphs.findIndex((para) => para.includes(p.anchor));
    if (idx === -1) { reject("Anchor không xuất hiện trong nội dung (không được tự sửa nội dung để ép chèn)"); continue; }
    if (idx === 0) { reject("Anchor nằm ở đoạn mở đầu"); continue; }
    if (!src.paragraphs[idx].includes(p.context) && p.context) { reject("Ngữ cảnh không khớp nội dung nguồn"); continue; }

    // không đè lên link hiện có
    if (src.existingLinks.some((l) => l.anchor.includes(p.anchor) || p.anchor.includes(l.anchor))) {
      reject("Anchor chồng lên link hiện có"); continue;
    }
    // không trùng URL đích (kể cả link đã có và đề xuất đã nhận)
    const used = perSource.get(norm(p.sourceUrl)) ?? new Set(src.existingLinks.map((l) => norm(l.href)));
    if (used.has(norm(p.targetUrl))) { reject("Trùng URL đích trong cùng một bài"); continue; }
    const count = accepted.filter((a) => norm(a.sourceUrl) === norm(p.sourceUrl)).length;
    if (count >= MAX_LINKS_PER_PAGE) { reject(`Vượt tối đa ${MAX_LINKS_PER_PAGE} link/bài`); continue; }
    used.add(norm(p.targetUrl));
    perSource.set(norm(p.sourceUrl), used);
    accepted.push(p);
  }
  return { accepted, rejected };
}

export function pageKey(url: string) {
  return norm(url);
}

/** Chèn link vào HTML chỉ ở lần xuất hiện đầu tiên của anchor trong thân bài (không đụng thẻ <a>/<h*>). */
export function insertLink(html: string, anchor: string, href: string): string | null {
  const escaped = anchor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // tách theo thẻ <a>...</a> và <h1-6>...</h> để không chèn vào đó
  const parts = html.split(/(<a\b[^>]*>[\s\S]*?<\/a>|<h[1-6]\b[^>]*>[\s\S]*?<\/h[1-6]>|<[^>]+>)/gi);
  const re = new RegExp(escaped);
  let done = false;
  const out = parts.map((part, i) => {
    if (done || i % 2 === 1) return part; // phần tử lẻ = thẻ/khối bị bỏ qua
    if (re.test(part)) {
      done = true;
      return part.replace(re, `<a href="${href}">${anchor}</a>`);
    }
    return part;
  });
  return done ? out.join("") : null;
}
