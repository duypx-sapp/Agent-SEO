import { withPage, waitForHuman, jitter } from "../browser";
import { isBridge, bridgeCall, GscSchema, GscPagesSchema } from "@/lib/bridge";
import { gscUrl, normalizeGscProperty } from "@/lib/searchSync";
import type { GscPageRow } from "@/lib/searchSync";

export type GscRow = { q: string; clicks: number; impressions: number; ctr: number; position: number };

const num = (s: string) => Number(s.replace(/[^\d.,-]/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", ".")) || 0;

/**
 * Best-effort: mở báo cáo Hiệu suất của GSC cho một URL và đọc bảng truy vấn.
 * Giao diện GSC thay đổi thường xuyên — nếu thất bại, dùng nhập CSV (/audit) làm nguồn chính.
 */
export async function readGscQueries(pageUrl: string, log: (m: string) => void, months = 3): Promise<GscRow[]> {
  const prop = normalizeGscProperty(process.env.GSC_PROPERTY);
  if (isBridge()) return (await bridgeCall("gsc", { pageUrl, months, property: prop, url: gscUrl(prop, months, { page: pageUrl }), limit: 100 }, GscSchema, log)).rows;
  const url =
    `https://search.google.com/search-console/performance/search-analytics?resource_id=${encodeURIComponent(prop)}` +
    `&num_of_months=${months}&page=*${encodeURIComponent(pageUrl)}&metrics=CLICKS,IMPRESSIONS,CTR,POSITION`;
  return withPage(async (page) => {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await waitForHuman(page, async () => (await page.locator("table tbody tr").count()) > 0, "Đăng nhập Search Console / chọn đúng property", log);
    await jitter(1500, 2500);
    const rows = await page.$$eval("table tbody tr", (trs) =>
      trs.map((tr) => Array.from(tr.querySelectorAll("td")).map((td) => (td as HTMLElement).innerText.trim()))
    );
    return rows
      .filter((r) => r.length >= 5)
      .map((r) => ({ q: r[0], clicks: num(r[1]), impressions: num(r[2]), ctr: num(r[3]) / (r[3].includes("%") ? 100 : 1), position: num(r[4]) }));
  });
}

/** Danh sách trang (clicks, hiển thị, CTR, vị trí trung bình) của property, đọc qua Chrome. Chỉ chạy ở chế độ Chrome. */
export async function readGscPages(log: (m: string) => void, months = 3, limit = 500, pathPrefix = ""): Promise<GscPageRow[]> {
  const prop = normalizeGscProperty(process.env.GSC_PROPERTY);
  if (!prop || /example\.com/.test(prop)) throw new Error("GSC_PROPERTY chưa đặt đúng (ví dụ sc-domain:sapp.edu.vn)");
  if (!isBridge()) throw new Error("Đồng bộ GSC qua Chrome cần chế độ Chrome (npm run worker:chrome + /seo-worker)");
  return (await bridgeCall("gsc_pages", { property: prop, months, limit, url: gscUrl(prop, months, { breakdown: "page", ...(pathPrefix ? { page: pathPrefix } : {}) }) }, GscPagesSchema, log, 15 * 60_000)).rows;
}
