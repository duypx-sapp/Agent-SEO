import test from "node:test";
import assert from "node:assert/strict";
import { checkFinding, enginesFromEnv, numbersNotInSources, parseSitemapLocs, pickSiteLinks, sanitizeLinks } from "./enrich";

test("thứ tự công cụ nghiên cứu: mặc định Firecrawl → Exa → tab Claude; chấp nhận cấu hình, bỏ giá trị lạ", () => {
  assert.deepEqual(enginesFromEnv(undefined), ["firecrawl", "exa", "claude_web"]);
  assert.deepEqual(enginesFromEnv("exa, firecrawl,claude_web"), ["exa", "firecrawl", "claude_web"]);
  assert.deepEqual(enginesFromEnv("abc,"), ["firecrawl", "exa", "claude_web"]);
  assert.deepEqual(enginesFromEnv("firecrawl,firecrawl,chrome"), ["firecrawl", "chrome"]);
});

const page = "Khảo sát lương IMA 2023 có 2.572 phản hồi hợp lệ từ 69 quốc gia. Tổng thu nhập trung vị của người có CMA là 86.955 USD.";
test("đối chiếu dữ kiện với trang nguồn", () => {
  assert.equal(checkFinding(page, { excerpt: "Tổng thu nhập trung vị của người có CMA là 86.955 USD" }), "verified");
  assert.equal(checkFinding(page, { excerpt: "", value: "86.955 USD", claim: "thu nhập trung vị 86.955 USD" }), "partial");
  assert.equal(checkFinding(page, { excerpt: "Lương CMA cao hơn 99%", value: "99%" }), "mismatch");
  assert.equal(checkFinding(null, { excerpt: "bất kỳ" }), "unconfirmed");
});

test("sitemap: đọc <loc>, lọc URL của site, ưu tiên cùng danh mục", () => {
  const xml = `<urlset><url><loc>https://sapp.edu.vn/bai-viet-cma/cma-part-1/</loc></url><url><loc>https://sapp.edu.vn/bai-viet-cfa/cfa-la-gi/</loc></url><url><loc>https://sapp.edu.vn/tag/cma/</loc></url><url><loc>https://khac.com/x</loc></url><url><loc>https://sapp.edu.vn/anh.jpg</loc></url></urlset>`;
  const urls = parseSitemapLocs(xml);
  assert.equal(urls.length, 5);
  const picked = pickSiteLinks(urls, "https://sapp.edu.vn", ["bai-viet-cma"]);
  assert.deepEqual(picked.map((p) => p.url), ["https://sapp.edu.vn/bai-viet-cma/cma-part-1/", "https://sapp.edu.vn/bai-viet-cfa/cfa-la-gi/"]);
  assert.equal(picked[0].title, "cma part 1");
});

const lorem = (n: number) => Array.from({ length: n }, (_, i) => `từ${i}`).join(" ");
test("làm sạch link: không trong heading/sapo, nội bộ phải có trong sitemap, không trùng, ngoài phải là nguồn đã nghiên cứu", () => {
  const html =
    `<p>Sapo có <a href="https://sapp.edu.vn/bai-viet-cma/cma-part-1/">link sapo</a> ${lorem(60)}</p>` +
    `<h2>Tiêu đề <a href="https://sapp.edu.vn/bai-viet-cma/cma-part-1/">link heading</a></h2>` +
    `<p>${lorem(120)} xem <a href="https://sapp.edu.vn/bai-viet-cma/cma-part-1/">CMA Part 1</a> và <a href="https://sapp.edu.vn/bai-viet-cma/cma-part-1/">lần hai</a>, ` +
    `<a href="https://sapp.edu.vn/khong-co/">bịa</a>, theo <a href="https://imanet.org/survey">IMA</a> và <a href="https://blog-la.com/x">blog lạ</a>.</p>`;
  const r = sanitizeLinks(html, {
    host: "sapp.edu.vn",
    internalAllowed: new Set(["https://sapp.edu.vn/bai-viet-cma/cma-part-1"]),
    externalAllowed: new Set(["https://imanet.org/survey"]),
  });
  assert.equal(r.internal, 1);
  assert.equal(r.external, 1);
  const reasons = r.removed.map((x) => x.reason).sort();
  assert.deepEqual(reasons, ["link không thuộc nguồn đã nghiên cứu".replace("link", "link ngoài"), "link trong đoạn mở đầu", "link trong heading", "trùng URL đích trong bài", "URL nội bộ không có trong sitemap"].sort());
  assert.ok(r.html.includes('rel="nofollow noopener"'), "link ngoài luôn nofollow");
  assert.ok(r.html.includes("link heading") && !/<h2>[^<]*<a/.test(r.html), "giữ chữ, gỡ thẻ a trong heading");
});

test("nguồn nghiên cứu nằm trên chính website vẫn được giữ như link nội bộ", () => {
  const html = `<p>${lorem(150)} xem <a href="https://sapp.edu.vn/khoa-hoc/cma/">trang khoá CMA</a>.</p>`;
  const r = sanitizeLinks(html, { host: "sapp.edu.vn", internalAllowed: new Set(), externalAllowed: new Set(["https://sapp.edu.vn/khoa-hoc/cma"]) });
  assert.equal(r.removed.length, 0);
  assert.equal(r.internal, 1);
});

test("giới hạn số link nội bộ", () => {
  const links = Array.from({ length: 8 }, (_, i) => `<a href="https://sapp.edu.vn/p${i}/">p${i}</a>`).join(" ");
  const html = `<p>${lorem(150)} ${links}</p>`;
  const allowed = new Set(Array.from({ length: 8 }, (_, i) => `https://sapp.edu.vn/p${i}`));
  const r = sanitizeLinks(html, { host: "sapp.edu.vn", internalAllowed: allowed, externalAllowed: new Set(), maxInternal: 5 });
  assert.equal(r.internal, 5);
  assert.equal(r.removed.length, 3);
});

test("số liệu không có trong nguồn bị cảnh báo; năm và số 1 chữ số thì bỏ qua", () => {
  const src = "IMA 2023: 2.572 phản hồi, thu nhập 86.955 USD";
  assert.deepEqual(numbersNotInSources("<p>Có 2.572 phản hồi, 86.955 USD, năm 2026, 3 phần thi, và tỷ lệ đỗ 45%</p>", src), ["45%"]);
});
