import test from "node:test";
import assert from "node:assert/strict";
import { validateProposals, insertLink, type SourcePage, type Proposal } from "./linkRules";

const page: SourcePage = {
  url: "https://a.com/x",
  title: "Bài X",
  paragraphs: ["Mở đầu về CFA.", "Học phí khoá học CFA khá cao.", "Lộ trình thi ACCA rất dài."],
  existingLinks: [{ href: "https://a.com/acca", anchor: "ACCA" }],
};
const pages = new Map([["https://a.com/x", page]]);
const base: Proposal = { sourceUrl: "https://a.com/x", targetUrl: "https://a.com/hocphi", anchor: "Học phí khoá học", keyword: "học phí cfa", position: 8, context: "Học phí khoá học CFA khá cao." };

test("chấp nhận đề xuất hợp lệ", () => {
  assert.equal(validateProposals([base], pages).accepted.length, 1);
});
test("từ chối tự link, đoạn mở đầu, ngoài Top, trùng đích, đè link", () => {
  const cases: [Proposal, RegExp][] = [
    [{ ...base, targetUrl: "https://a.com/x" }, /Tự liên kết/],
    [{ ...base, anchor: "Mở đầu", context: "" }, /mở đầu/],
    [{ ...base, position: 2 }, /ngoài Top/],
    [{ ...base, targetUrl: "https://a.com/acca" }, /Trùng URL/],
    [{ ...base, anchor: "thi ACCA", targetUrl: "https://a.com/n", context: "" }, /chồng lên/],
    [{ ...base, anchor: "không có", context: "" }, /không xuất hiện/],
  ];
  for (const [p, re] of cases) {
    const r = validateProposals([p], pages);
    assert.equal(r.accepted.length, 0);
    assert.match(r.rejected[0].reason, re);
  }
});
test("không trùng URL đích giữa các đề xuất & tối đa 5", () => {
  const r = validateProposals([base, { ...base, anchor: "khá cao", context: "" }], pages);
  assert.equal(r.accepted.length, 1);
});
test("insertLink bỏ qua thẻ a và heading", () => {
  const html = '<h2>Học phí</h2><p><a href="/z">Học phí</a> và Học phí</p>';
  const out = insertLink(html, "Học phí", "/hp")!;
  assert.equal(out, '<h2>Học phí</h2><p><a href="/z">Học phí</a> và <a href="/hp">Học phí</a></p>');
  assert.equal(insertLink("<p>abc</p>", "xyz", "/"), null);
});
