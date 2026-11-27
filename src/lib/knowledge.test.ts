import test from "node:test";
import assert from "node:assert/strict";
import { detectProduct, docTypeOf } from "./knowledge";

test("nhận diện khoá học từ từ khoá", () => {
  assert.equal(detectProduct("học phí CFA 2026"), "cfa");
  assert.equal(detectProduct("lộ trình ACCA cho người đi làm"), "acca");
  assert.equal(detectProduct("chứng chỉ CGMA là gì"), "cgma");
  assert.equal(detectProduct("IFRS 17 cho kế toán"), "ifrs");
  assert.equal(detectProduct("short course tài chính"), "shortcourse");
  assert.equal(detectProduct("kế toán trưởng làm gì"), null);
  assert.equal(detectProduct("cmake build"), null); // không nhầm 'cma' trong từ khác
});
test("phân loại tài liệu theo tên file", () => {
  assert.equal(docTypeOf("5-product-pricing-acca-v1-1.md"), "pricing");
  assert.equal(docTypeOf("11__objection-library_CMA_v2.md"), "objection");
  assert.equal(docTypeOf("brd-02-cfa-compliance.md"), "compliance");
  assert.equal(docTypeOf("13-tone-and-voice.md"), "tone");
  assert.equal(docTypeOf("zzz.md"), "other");
});
