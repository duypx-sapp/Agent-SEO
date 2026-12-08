// Đồng bộ dữ liệu Search Console + GA4 (đọc qua Chrome) vào bảng trang: logic thuần, kiểm thử được.

export type GscPageRow = { url: string; clicks: number; impressions: number; ctr: number; position: number };
export type Ga4Row = { path: string; views: number; users: number; engagementSeconds: number; keyEvents: number };

/** Đường dẫn chuẩn hoá (chữ thường, không query/hash, không dấu / cuối) để ghép URL của GSC với pagePath của GA4. */
export const normPath = (u: string): string => {
  let p = u.trim();
  try { p = new URL(u, "https://x.invalid").pathname; } catch { /* giữ nguyên */ }
  p = p.replace(/[#?].*$/, "").replace(/\/+$/, "").toLowerCase();
  return p || "/";
};

/** URL nào cần đọc truy vấn chi tiết: vị trí trung bình 4–20, hiển thị đủ cao, là trang nội dung (bỏ trang chủ và LMS). */
export function pickSyncTargets(rows: GscPageRow[], opts: { minImpressions?: number; max?: number; host?: string } = {}): GscPageRow[] {
  const min = opts.minImpressions ?? 50;
  const host = opts.host?.replace(/^www\./, "").toLowerCase();
  const seen = new Set<string>();
  return rows
    .filter((r) => r.position >= 4 && r.position <= 20 && r.impressions >= min)
    .filter((r) => { try { const u = new URL(r.url); return u.pathname.length > 1 && (!host || u.hostname.replace(/^www\./, "").toLowerCase() === host); } catch { return false; } })
    .filter((r) => { const k = normPath(r.url); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => b.impressions - a.impressions)
    .slice(0, opts.max ?? 20);
}

/** Ghép dòng GA4 vào các URL đã biết theo đường dẫn; GA4 cộng dồn nếu nhiều dòng cùng đường dẫn (vd có/không dấu / cuối). */
export function matchGa4(urls: string[], rows: Ga4Row[]): Map<string, { views: number; users: number; engagementSeconds: number; keyEvents: number }> {
  const byPath = new Map<string, { views: number; users: number; eng: number; weight: number; keyEvents: number }>();
  for (const r of rows) {
    const k = normPath(r.path);
    const e = byPath.get(k) ?? { views: 0, users: 0, eng: 0, weight: 0, keyEvents: 0 };
    e.views += r.views; e.users += r.users; e.keyEvents += r.keyEvents;
    e.eng += r.engagementSeconds * r.users; e.weight += r.users; // thời gian tương tác: trung bình có trọng số theo người dùng
    byPath.set(k, e);
  }
  const out = new Map<string, { views: number; users: number; engagementSeconds: number; keyEvents: number }>();
  for (const u of urls) {
    const e = byPath.get(normPath(u));
    if (e) out.set(u, { views: e.views, users: e.users, engagementSeconds: e.weight ? Math.round(e.eng / e.weight) : 0, keyEvents: e.keyEvents });
  }
  return out;
}

/**
 * GSC_PROPERTY chấp nhận nhiều dạng người dùng hay dán: "sc-domain:sapp.edu.vn", "sc-domain:sapp.edu.vn/" (thừa dấu /),
 * "https://sapp.edu.vn/" (property tiền tố URL) hoặc cả link báo cáo Search Console (lấy tham số resource_id).
 */
export function normalizeGscProperty(raw: string | undefined): string {
  let v = (raw ?? "").trim();
  if (!v) return "";
  if (/^https?:\/\/search\.google\.com\//i.test(v)) {
    try { v = new URL(v).searchParams.get("resource_id") ?? ""; } catch { return ""; }
  }
  v = v.trim();
  if (/^sc-domain:/i.test(v)) return "sc-domain:" + v.slice("sc-domain:".length).replace(/\/+$/, "").toLowerCase();
  return v; // property tiền tố URL giữ nguyên (cần dấu / cuối)
}

/** Ngày dạng YYYYMMDD cho URL báo cáo GA4. */
export const ymd = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
export const monthsAgo = (n: number, from = new Date()) => { const d = new Date(from); d.setMonth(d.getMonth() - n); return d; };

/** Link trực tiếp tới các báo cáo (đã kiểm tra mở được trên Search Console và GA4 thật). */
export const gscUrl = (property: string, months: number, opts: { page?: string; breakdown?: "page" | "query" } = {}) =>
  "https://search.google.com/search-console/performance/search-analytics?" +
  `resource_id=${encodeURIComponent(property)}&num_of_months=${months}` +
  (opts.page ? `&page=*${encodeURIComponent(opts.page)}` : "") +
  `&metrics=CLICKS%2CIMPRESSIONS%2CCTR%2CPOSITION` +
  (opts.breakdown === "page" ? "&breakdown=page" : "");

export const ga4Url = (propertyId: string, accountId: string | undefined, start: string, end: string) =>
  `https://analytics.google.com/analytics/web/#/${accountId ? `a${accountId}` : ""}p${propertyId}/reports/explorer?params=_u..nav%3Dmaui%26_u.date00%3D${start}%26_u.date01%3D${end}&r=all-pages-and-screens`;
