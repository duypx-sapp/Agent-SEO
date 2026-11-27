import test from "node:test";
import assert from "node:assert/strict";
import { detectProduct, docTypeOf, prioritize } from "./knowledge";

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
test("ý định từ khoá đẩy loại tài liệu liên quan lên đầu", () => {
  assert.equal(prioritize("writer", "học phí CFA 2026")[0], "pricing");
  assert.deepEqual(prioritize("writer", "lộ trình ACCA").slice(0, 2), ["curriculum", "career"]);
  assert.equal(prioritize("writer", "CFA")[0], "tone"); // không có ý định → thứ tự mặc định
  assert.equal(prioritize("seo_qa", "học phí CFA")[0], "tone"); // QA không bị boost
});
