import test from "node:test";
import assert from "node:assert/strict";
import { ga4Url, gscUrl, matchGa4, monthsAgo, normalizeGscProperty, normPath, pickSyncTargets, ymd } from "./searchSync";

const row = (url: string, impressions: number, position: number) => ({ url, clicks: 1, impressions, ctr: 0.01, position });

test("chuẩn hoá đường dẫn để ghép GSC với GA4", () => {
  assert.equal(normPath("https://sapp.edu.vn/bai-viet-acca/thi-acca/?utm=1#x"), "/bai-viet-acca/thi-acca");
  assert.equal(normPath("/Bai-Viet-ACCA/thi-acca"), "/bai-viet-acca/thi-acca");
  assert.equal(normPath("https://sapp.edu.vn/"), "/");
});

test("chọn URL cần đọc truy vấn: vị trí 4–20, đủ hiển thị, đúng host, bỏ trang chủ/trùng, ưu tiên hiển thị cao", () => {
  const rows = [
    row("https://sapp.edu.vn/", 84092, 7), // trang chủ
    row("https://lms-pro.sapp.edu.vn/", 15361, 2.8), // khác host + vị trí 2,8
    row("https://sapp.edu.vn/bai-viet-acca/thi-acca/", 40515, 18.3),
    row("https://sapp.edu.vn/bai-viet-acca/thi-acca", 40000, 18.3), // trùng (không dấu /)
    row("https://sapp.edu.vn/bai-viet-acca/bang-nguyen-ly-ke-toan/", 37232, 5.0),
    row("https://sapp.edu.vn/bai-viet-acca/he-thong-15-mon-hoc-acca/", 36199, 28), // vị trí 28
    row("https://sapp.edu.vn/bai-viet-cma/it-hien-thi/", 10, 6), // hiển thị thấp
  ];
  const t = pickSyncTargets(rows, { minImpressions: 50, max: 10, host: "sapp.edu.vn" });
  assert.deepEqual(t.map((r) => r.url), ["https://sapp.edu.vn/bai-viet-acca/thi-acca/", "https://sapp.edu.vn/bai-viet-acca/bang-nguyen-ly-ke-toan/"]);
  assert.equal(pickSyncTargets(rows, { max: 1, host: "sapp.edu.vn" }).length, 1);
});

test("ghép GA4 theo đường dẫn, cộng dồn các dòng trùng, thời gian tương tác trung bình có trọng số", () => {
  const m = matchGa4(
    ["https://sapp.edu.vn/bai-viet-acca/thi-acca/", "https://sapp.edu.vn/khong-co/"],
    [
      { path: "/bai-viet-acca/thi-acca/", views: 100, users: 50, engagementSeconds: 30, keyEvents: 2 },
      { path: "/bai-viet-acca/thi-acca", views: 20, users: 50, engagementSeconds: 50, keyEvents: 1 },
    ]
  );
  assert.deepEqual(m.get("https://sapp.edu.vn/bai-viet-acca/thi-acca/"), { views: 120, users: 100, engagementSeconds: 40, keyEvents: 3 });
  assert.equal(m.has("https://sapp.edu.vn/khong-co/"), false);
});

test("link báo cáo đúng định dạng đã kiểm tra trên GSC/GA4 thật", () => {
  assert.equal(
    gscUrl("sc-domain:sapp.edu.vn", 3, { page: "https://sapp.edu.vn/a/", breakdown: undefined }),
    "https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Asapp.edu.vn&num_of_months=3&page=*https%3A%2F%2Fsapp.edu.vn%2Fa%2F&metrics=CLICKS%2CIMPRESSIONS%2CCTR%2CPOSITION"
  );
  assert.ok(gscUrl("sc-domain:sapp.edu.vn", 3, { breakdown: "page" }).endsWith("&breakdown=page"));
  assert.equal(ymd(new Date(2026, 11, 4)), "20261204");
  assert.equal(ymd(monthsAgo(3, new Date(2026, 11, 4))), "20260904");
  const g = ga4Url("387333961", "210554936", "20260904", "20261204");
  assert.ok(g.includes("#/a210554936p387333961/reports/explorer") && g.endsWith("r=all-pages-and-screens") && g.includes("_u.date00%3D20260904"));
});

test("GSC_PROPERTY: chấp nhận tên property, thừa dấu /, link báo cáo dán nguyên; giá trị trống hoặc link không có resource_id thì rỗng", () => {
  assert.equal(normalizeGscProperty("sc-domain:sapp.edu.vn"), "sc-domain:sapp.edu.vn");
  assert.equal(normalizeGscProperty(" sc-domain:SAPP.edu.vn/ "), "sc-domain:sapp.edu.vn");
  assert.equal(normalizeGscProperty("https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Asapp.edu.vn"), "sc-domain:sapp.edu.vn");
  assert.equal(normalizeGscProperty("https://sapp.edu.vn/"), "https://sapp.edu.vn/");
  assert.equal(normalizeGscProperty(""), "");
  assert.equal(normalizeGscProperty("https://search.google.com/search-console/about"), "");
});
