import test from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES, categoryOf } from "./categories";
import { applyImages, placeholdersOf } from "../worker/drivers/images";

test("đủ 6 danh mục, tên WordPress khớp danh sách thật", () => {
  assert.deepEqual(CATEGORIES.map((c) => c.key), ["CMA", "CFA", "ACCA", "IFRS", "CGMA", "LEADER"]);
  assert.equal(categoryOf("CMA")?.wpName, "Bài viết CMA");
  assert.equal(categoryOf("LEADER")?.wpName, "Tài chính cho Lãnh đạo");
  assert.equal(categoryOf("abc"), undefined);
  assert.equal(categoryOf(undefined), undefined);
});

test("placeholder ảnh: thay bằng marker nếu đã tạo, ngược lại gỡ bỏ", () => {
  const html = "<h2>A</h2><p>[Ảnh: sơ đồ lộ trình]</p><p>x</p><p>[Ảnh: bảng so sánh]</p>";
  assert.deepEqual(placeholdersOf(html), ["sơ đồ lộ trình", "bảng so sánh"]);
  const out = applyImages(html, [{ idx: 1, marker: "[[ANH:2]]", role: "body", alt: "", prompt: "", savedPath: "x" }]);
  assert.equal(out, "<h2>A</h2><p>x</p><p>[[ANH:2]]</p>");
  assert.equal(applyImages(html, []), "<h2>A</h2><p>x</p>");
});

test("mô tả ảnh yêu cầu chữ (sơ đồ, nhãn, tiêu đề…) thì chèn chữ; mô tả thuần hình thì không", async () => {
  const { wantsText } = await import("../worker/drivers/images");
  assert.equal(wantsText("Sơ đồ bốn nhóm vai trò toả ra từ chứng chỉ CMA"), true);
  assert.equal(wantsText("Checklist bốn điều cần biết trước khi học CMA"), true);
  assert.equal(wantsText("Lộ trình từ chuyên viên phân tích tài chính lên quản lý"), true);
  assert.equal(wantsText("Tiêu đề \"CMA là gì\" in lớn ở giữa ảnh"), true);
  assert.equal(wantsText("Ba chân dung người học: kế toán tổng hợp, quản lý team"), false);
});

test("đường dẫn chuyên mục và lọc URL theo chuyên mục", async () => {
  const { pathPrefixOf, inCategory } = await import("./categories");
  const { gscUrl } = await import("./searchSync");
  assert.equal(pathPrefixOf("CMA"), "/bai-viet-cma/");
  assert.equal(pathPrefixOf("LEADER"), "/tai-chinh-cho-lanh-dao/");
  assert.equal(pathPrefixOf(""), "");
  assert.equal(pathPrefixOf("abc"), "");
  assert.equal(inCategory("https://sapp.edu.vn/bai-viet-cma/hoc-cma/?utm=1", "CMA"), true);
  assert.equal(inCategory("https://sapp.edu.vn/Bai-Viet-CMA", "CMA"), true);
  assert.equal(inCategory("https://sapp.edu.vn/bai-viet-acca/thi-acca/", "CMA"), false);
  assert.equal(inCategory("https://sapp.edu.vn/bai-viet-cmax/x/", "CMA"), false);
  assert.equal(inCategory("https://sapp.edu.vn/bai-viet-acca/thi-acca/", ""), true);
  assert.ok(gscUrl("sc-domain:sapp.edu.vn", 3, { breakdown: "page", page: "/bai-viet-cma/" }).includes("&page=*%2Fbai-viet-cma%2F"));
});
