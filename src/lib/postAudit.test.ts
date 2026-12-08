import test from "node:test";
import assert from "node:assert/strict";
import { expectedCtr, findConflicts, insertAfterSection, missingQueries, placeholdersIn, selectCandidates, unsupportedNumbers, type PageQ } from "./postAudit";

const q = (q: string, position: number, impressions: number, clicks = 0, ctr = 0.01) => ({ q, position, impressions, clicks, ctr });

const pages: PageQ[] = [
  { url: "https://a.vn/cma-la-gi/", title: "CMA là gì", queries: [q("cma là gì", 6, 900, 20, 0.02), q("chứng chỉ cma", 9, 300), q("cma học phí", 20, 120)] },
  { url: "https://a.vn/hoc-phi-cma", queries: [q("học phí cma", 12, 500), q("cma là gì", 14, 200, 1)] },
  { url: "https://a.vn/top3", queries: [q("acca", 2, 5000)] }, // đã Top 3 → không phải Striking Distance
  { url: "https://a.vn/it", queries: [q("abc", 8, 10)] }, // hiển thị quá thấp
];

test("chọn URL Striking Distance 4–15 có hiển thị cao, sắp theo hiển thị", () => {
  const c = selectCandidates(pages);
  assert.deepEqual(c.map((x) => x.url), ["https://a.vn/cma-la-gi/", "https://a.vn/hoc-phi-cma"]);
  assert.equal(c[0].main.q, "cma là gì");
  assert.deepEqual(c[0].secondary.map((s) => s.q), ["chứng chỉ cma", "cma học phí"]);
});

test("Cannibalization: cùng truy vấn ở ≥2 URL, giữ URL nhiều click nhất", () => {
  const cs = findConflicts(pages);
  assert.equal(cs.length, 1);
  assert.equal(cs[0].query, "cma là gì");
  assert.equal(cs[0].primary, "https://a.vn/cma-la-gi/");
  const c = selectCandidates(pages);
  assert.equal(c[0].conflicts.length, 1);
  assert.equal(c[1].conflicts.length, 1);
});

test("đánh dấu CTR thấp khi Top 4–7 và CTR dưới kỳ vọng", () => {
  const c = selectCandidates(pages);
  assert.equal(c[0].lowCtr, true); // vị trí 6, CTR 2% < 4%
  assert.equal(c[1].lowCtr, false); // vị trí 12
  assert.ok(expectedCtr(5) > expectedCtr(12));
});

test("truy vấn nhiều hiển thị nhưng chưa có trong bài", () => {
  const miss = missingQueries("CMA là gì? Chứng chỉ CMA do IMA cấp.", [q("chứng chỉ cma", 9, 300), q("cma ra làm gì", 9, 250), q("x", 9, 5)]);
  assert.deepEqual(miss.map((m) => m.q), ["cma ra làm gì"]);
});

const gut = `<!-- wp:heading -->\n<h2>CMA là gì?</h2>\n<!-- /wp:heading -->\n<!-- wp:paragraph --><p>a</p><!-- /wp:paragraph -->\n<!-- wp:heading -->\n<h3>Chi tiết</h3>\n<!-- /wp:heading -->\n<p>b</p>\n<!-- wp:heading -->\n<h2>Học phí</h2>\n<!-- /wp:heading -->\n<p>c</p>`;

test("chèn vào cuối phần của heading, trước heading cùng cấp kế tiếp, bọc khối HTML", () => {
  const out = insertAfterSection(gut, "CMA là gì?", "<h3>Mới</h3><p>x</p>")!;
  const iNew = out.indexOf("<h3>Mới</h3>");
  assert.ok(iNew > out.indexOf("<p>b</p>"), "sau phần H3 con");
  assert.ok(iNew < out.indexOf("<h2>Học phí</h2>"), "trước H2 kế tiếp");
  assert.ok(out.includes("<!-- wp:html -->"));
  assert.ok(out.includes("<!-- wp:heading -->\n<h2>Học phí") , "không phá comment block của heading kế");
});

test("heading cuối bài: chèn cuối; không thấy heading: null; HTML thường không bọc block", () => {
  assert.ok(insertAfterSection(gut, "Học phí", "<p>z</p>")!.trimEnd().endsWith("<!-- /wp:html -->"));
  assert.equal(insertAfterSection(gut, "Không có heading này", "<p>z</p>"), null);
  const plain = insertAfterSection("<h2>A</h2><p>1</p><h2>B</h2><p>2</p>", "A", "<p>NEW</p>")!;
  assert.ok(plain.indexOf("NEW") > plain.indexOf("<p>1</p>") && plain.indexOf("NEW") < plain.indexOf("<h2>B</h2>"));
  assert.ok(!plain.includes("wp:html"));
});

test("placeholder dữ liệu thực tế và số liệu không có nguồn", () => {
  assert.equal(placeholdersIn("a [CHÈN DỮ LIỆU THỰC TẾ: số học viên] b [CHÈN DỮ LIỆU THỰC TẾ: case]").length, 2);
  const src = "Học phí 25.000.000 đồng, 3 phần thi, năm 2026";
  const bad = unsupportedNumbers("<p>Học phí 25.000.000 đ, tỷ lệ đậu 87%, năm 2026, 3 bước [CHÈN DỮ LIỆU THỰC TẾ: 1.500 học viên]</p>", src);
  assert.deepEqual(bad, ["87%"]);
});
