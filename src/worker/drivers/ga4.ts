import { isBridge, bridgeCall, Ga4PagesSchema } from "@/lib/bridge";
import { ga4Url, monthsAgo, ymd, type Ga4Row } from "@/lib/searchSync";

/**
 * Báo cáo "Trang và màn hình" của GA4 (lượt xem, người dùng, thời gian tương tác, sự kiện quan trọng theo đường dẫn),
 * ưu tiên lượng truy cập tự nhiên (Organic Search). Đọc qua Chrome đã đăng nhập; chỉ chạy ở chế độ Chrome.
 */
export async function readGa4Pages(log: (m: string) => void, months = 3, limit = 300): Promise<{ rows: Ga4Row[]; organicApplied: boolean; note?: string }> {
  const propertyId = (process.env.GA4_PROPERTY_ID || "").trim();
  if (!propertyId) throw new Error("GA4_PROPERTY_ID chưa đặt trong .env");
  if (!isBridge()) throw new Error("Đọc GA4 qua Chrome cần chế độ Chrome (npm run worker:chrome + /seo-worker)");
  const now = new Date();
  const url = ga4Url(propertyId, (process.env.GA4_ACCOUNT_ID || "").trim() || undefined, ymd(monthsAgo(months, now)), ymd(now));
  const r = await bridgeCall("ga4_pages", { propertyId, months, limit, url, organicOnly: true }, Ga4PagesSchema, log, 20 * 60_000);
  return { rows: r.rows, organicApplied: r.organicApplied, note: r.note };
}
