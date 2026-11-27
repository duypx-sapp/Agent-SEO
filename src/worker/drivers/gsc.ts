import { withPage, waitForHuman, jitter } from "../browser";

export type GscRow = { q: string; clicks: number; impressions: number; ctr: number; position: number };

const num = (s: string) => Number(s.replace(/[^\d.,-]/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", ".")) || 0;

/**
 * Best-effort: mở báo cáo Hiệu suất của GSC cho một URL và đọc bảng truy vấn.
 * Giao diện GSC thay đổi thường xuyên — nếu thất bại, dùng nhập CSV (/audit) làm nguồn chính.
 */
export async function readGscQueries(pageUrl: string, log: (m: string) => void, months = 3): Promise<GscRow[]> {
  const prop = process.env.GSC_PROPERTY || "";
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
