import test from "node:test";
import assert from "node:assert/strict";
import { parseGscCsv } from "./csv";

test("parse CSV tiếng Anh", () => {
  const r = parseGscCsv("Page,Query,Clicks,Impressions,CTR,Position\nhttps://a.com/x,học phí cfa,10,500,2%,8.4\n");
  assert.deepEqual(r[0], { url: "https://a.com/x", q: "học phí cfa", clicks: 10, impressions: 500, ctr: 0.02, position: 8.4 });
});
test("parse CSV tiếng Việt, dấu ; và số kiểu vi", () => {
  const r = parseGscCsv('Trang hàng đầu;Truy vấn hàng đầu;Số lần nhấp;Số lần hiển thị;CTR;Vị trí\nhttps://a.com/y;"cma là gì";5;1.200;0,5%;12,3');
  assert.equal(r[0].impressions, 1200);
  assert.equal(r[0].position, 12.3);
  assert.equal(r[0].ctr, 0.005);
});
test("thiếu cột → lỗi rõ ràng", () => {
  assert.throws(() => parseGscCsv("a,b\n1,2"), /cần các cột/);
});
