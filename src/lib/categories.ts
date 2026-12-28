/**
 * Danh mục blog bắt buộc chọn khi tạo chủ đề. `wpName` là TÊN HIỂN THỊ của danh mục trong WordPress
 * (mục "Tất cả danh mục" ở trang soạn bài) — dùng để tick đúng và đặt làm danh mục chính khi đăng.
 */
export const CATEGORIES = [
  { key: "CMA", label: "CMA", wpName: "Bài viết CMA", product: "cma" },
  { key: "CFA", label: "CFA", wpName: "Bài viết CFA", product: "cfa" },
  { key: "ACCA", label: "ACCA", wpName: "Bài viết ACCA", product: "acca" },
  { key: "IFRS", label: "IFRS", wpName: "Bài viết IFRS", product: "ifrs" },
  { key: "CGMA", label: "CGMA", wpName: "Bài viết CGMA", product: "cgma" },
  { key: "LEADER", label: "Tài chính cho Lãnh đạo", wpName: "Tài chính cho Lãnh đạo", product: "shortcourse" }, // product = thư mục knowledge
] as const;

export type CategoryKey = (typeof CATEGORIES)[number]["key"];

/** Slug danh mục trong URL WordPress (vd "Bài viết CMA" → "bai-viet-cma"), dùng để ưu tiên internal link cùng danh mục. */
export const slugOf = (wpName: string) =>
  wpName.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const categoryOf = (key: unknown) => CATEGORIES.find((c) => c.key === key);

/** Đường dẫn của chuyên mục trong URL, vd "/bai-viet-cma/"; chuỗi rỗng nếu key không hợp lệ hoặc trống (= tất cả chuyên mục). */
export const pathPrefixOf = (key: unknown): string => {
  const c = categoryOf(key);
  return c ? `/${slugOf(c.wpName)}/` : "";
};

/** URL có thuộc chuyên mục không: so theo đường dẫn (bỏ host, query, hash; không phân biệt hoa thường). Key trống = mọi URL. */
export function inCategory(url: string, key: unknown): boolean {
  const prefix = pathPrefixOf(key);
  if (!prefix) return true;
  let p = url;
  try { p = new URL(url, "https://x.invalid").pathname; } catch { /* giữ nguyên */ }
  return p.toLowerCase().replace(/\/*$/, "/").startsWith(prefix);
}
