import { checkFinding, htmlToText, parseSitemapLocs, pickSiteLinks, type SourceStatus } from "@/lib/enrich";

const UA = "Mozilla/5.0 (compatible; seo-os-checker)";

async function get(url: string, ms = 12_000): Promise<{ ok: boolean; status: number; text: string }> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html,application/xml,*/*" }, redirect: "follow", signal: ctrl.signal });
    const ct = r.headers.get("content-type") || "";
    const text = /image|pdf|octet-stream|zip|video|audio/i.test(ct) ? "" : await r.text(); // thiếu Content-Type vẫn đọc như văn bản
    return { ok: r.ok, status: r.status, text };
  } catch {
    return { ok: false, status: 0, text: "" };
  } finally {
    clearTimeout(t);
  }
}

/** Danh sách URL của website lấy từ sitemap công khai (Yoast/WordPress), ưu tiên cùng danh mục với bài đang viết. */
export async function fetchSiteLinks(base: string, prefer: string[], log: (m: string) => void): Promise<{ url: string; title: string }[]> {
  const root = base.replace(/\/+$/, "");
  const all: string[] = [];
  for (const path of ["/sitemap_index.xml", "/wp-sitemap.xml", "/sitemap.xml"]) {
    const r = await get(root + path);
    if (!r.ok || !r.text.includes("<loc>")) continue;
    const locs = parseSitemapLocs(r.text);
    const subs = locs.filter((u) => /\.xml(\?|$)/i.test(u));
    if (!subs.length) { all.push(...locs); break; }
    // ưu tiên sitemap bài viết/trang, bỏ sitemap tag/danh mục/tác giả
    for (const s of subs.filter((u) => /post|page|bai-viet|blog/i.test(u) && !/tag|category|author/i.test(u)).slice(0, 8)) {
      const sr = await get(s);
      if (sr.ok) all.push(...parseSitemapLocs(sr.text).filter((u) => !/\.xml(\?|$)/i.test(u)));
      if (all.length > 5000) break;
    }
    break;
  }
  const picked = pickSiteLinks(all, root, prefer);
  log(all.length ? `Sitemap: ${all.length} URL, chọn ${picked.length} URL để gợi ý internal link` : "⚠ Không đọc được sitemap của website — bài sẽ không có internal link");
  return picked;
}

export type Finding = { need: string; claim: string; value: string; sourceUrl: string; sourceTitle: string; publisher: string; date: string; sourceType: string; excerpt: string };
export type CheckedFinding = Finding & { status: SourceStatus; httpStatus: number };

/** Tải từng trang nguồn (có giới hạn) và đối chiếu trích dẫn/con số. Trang không tải được → unconfirmed (không kết luận). */
export async function verifyFindings(findings: Finding[], log: (m: string) => void): Promise<CheckedFinding[]> {
  const cache = new Map<string, { status: number; text: string | null }>();
  const out: CheckedFinding[] = [];
  for (const f of findings) {
    if (!cache.has(f.sourceUrl)) {
      const r = await get(f.sourceUrl);
      cache.set(f.sourceUrl, { status: r.status, text: r.ok && r.text ? (/pdf/i.test(f.sourceUrl) ? null : htmlToText(r.text)) : null });
    }
    const c = cache.get(f.sourceUrl)!;
    out.push({ ...f, status: checkFinding(c.text, f), httpStatus: c.status });
  }
  const n = (s: SourceStatus) => out.filter((o) => o.status === s).length;
  log(`Kiểm chứng nguồn: ${n("verified")} khớp nguyên văn, ${n("partial")} khớp con số, ${n("unconfirmed")} chưa xác nhận được (trang chặn/lỗi), ${n("mismatch")} KHÔNG khớp (loại bỏ)`);
  return out;
}
