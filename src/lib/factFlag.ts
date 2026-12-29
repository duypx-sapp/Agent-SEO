// Quy tắc "quá cũ" (stale) của Fact Check. Hàm thuần để kiểm thử.
//
// Nguồn thứ cấp (blog, tin tức, bài tổng hợp) quá 2 năm thì coi là cũ. Nhưng NGUỒN GỐC của chuẩn mực hoặc văn bản pháp luật
// (IASB/IFRS, Bộ Tài chính, văn bản nhà nước...) mang ngày ban hành cũ chứ không phải là lỗi thời: IFRS 4 ban hành 2004 vẫn là
// nguồn chính thống nhất về IFRS 4. Việc đối chiếu trích dẫn (evidence) với nội dung trang vẫn áp dụng cho mọi nguồn.
//
// Nhận diện nguồn gốc chỉ dựa vào tên miền trong danh sách này (code quyết định, không nghe AI tự khai), nên một nguồn
// kém chất lượng không thể tự nhận là nguồn gốc.

export const STALE_YEARS = 2;

type Primary = { host: string; pathIncludes?: string };
const PRIMARY: Primary[] = [
  { host: "ifrs.org" },
  { host: "iasplus.com", pathIncludes: "/standards/" }, // trang chuẩn mực; tin tức của IAS Plus vẫn là nguồn thứ cấp
  { host: "ifac.org" },
  { host: "accaglobal.com" },
  { host: "cfainstitute.org" },
  { host: "aicpa-cima.com" },
  { host: "imanet.org" },
  { host: "vacpa.org.vn" },
];

const hostOf = (url: string): { host: string; path: string } | null => {
  try {
    const u = new URL(url);
    return { host: u.hostname.toLowerCase().replace(/^www\./, ""), path: u.pathname.toLowerCase() };
  } catch {
    return null;
  }
};
const hostIs = (host: string, domain: string) => host === domain || host.endsWith("." + domain);

/** Nguồn gốc của chuẩn mực/văn bản pháp luật: cơ quan chính thống (*.gov.vn) hoặc tổ chức ban hành chuẩn trong danh sách. */
export function isPrimarySource(url: string): boolean {
  const h = hostOf(url);
  if (!h) return false;
  if (hostIs(h.host, "gov.vn")) return true;
  return PRIMARY.some((p) => hostIs(h.host, p.host) && (!p.pathIncludes || h.path.includes(p.pathIncludes)));
}

/** true = dữ kiện bị gắn nhãn "stale". `year` là năm hiện tại. Không có năm trong ngày nguồn thì không kết luận là cũ. */
export function isStale(c: { source: string; date: string }, year: number): boolean {
  if (isPrimarySource(c.source)) return false;
  const y = Number((c.date.match(/\d{4}/) || [])[0]);
  return !!y && year - y >= STALE_YEARS;
}
