import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { BrainSchema, brainCard, normQuote, verifyBrain } from "./brain";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "brain-"));
fs.mkdirSync(path.join(root, "cma"));
fs.writeFileSync(path.join(root, "cma", "pricing.md"), "# Học phí\n\n| Gói | Giá |\n|---|---|\n| **CMA trọn gói** | 25.000.000 đồng — đã gồm “Part 1” và Part 2 |\n");

const base = () =>
  BrainSchema.parse({
    product: "cma", label: "CMA",
    facts: [{ id: "F1", topic: "pricing", statement: "CMA trọn gói 25 triệu", quote: "CMA trọn gói | 25.000.000 đồng - đã gồm Part 1 và Part 2", source: "cma/pricing.md" }],
    intents: [{ intent: "Học phí CMA", type: "Boolean", funnel: "MOFU", answerWith: ["F1"] }],
    compliance: { mustNotSay: ["cam kết đậu 100%"] },
  });

test("chuẩn hoá trích dẫn: bỏ markdown, ngoặc kép, gạch dài", () => {
  assert.equal(normQuote("**CMA**  “trọn gói” — 25"), "cma trọn gói - 25");
});

test("trích dẫn khớp nguyên văn (kể cả định dạng markdown) → hợp lệ", () => {
  const r = verifyBrain(base(), root);
  assert.equal(r.ok, true, r.errors.join("; "));
  assert.equal(r.stats.quotesOk, 1);
});

test("quote bịa, file không tồn tại, tham chiếu fact sai đều bị phát hiện", () => {
  const b = base();
  b.facts.push({ id: "F2", topic: "pricing", statement: "x", quote: "Học phí CMA chỉ 5.000.000 đồng", source: "cma/pricing.md", status: "current" });
  b.facts.push({ id: "F3", topic: "other", statement: "y", quote: "một câu dài đủ mười hai ký tự", source: "cma/khong-co.md", status: "current" });
  b.intents.push({ intent: "z", type: "", funnel: "", answerWith: ["F99"], notes: "" });
  const r = verifyBrain(b, root);
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => e.includes("fact F2") && e.includes("KHÔNG có nguyên văn")));
  assert.ok(r.errors.some((e) => e.includes("fact F3") && e.includes("không tồn tại")));
  assert.ok(r.errors.some((e) => e.includes("F99")));
});

test("thẻ theo vai trò: QA thấy điều không được nói, ảnh chỉ thấy nhận diện hình ảnh, có giới hạn ký tự", () => {
  const b = base();
  b.visual = { palette: [{ name: "Xanh", hex: "#009C67", role: "chính" }], style: "phẳng", imagery: [], avoid: ["ảnh stock cười"], typography: "", source: "" };
  assert.ok(brainCard(b, "seo_qa").includes("cam kết đậu 100%"));
  const img = brainCard(b, "image");
  assert.ok(img.includes("#009C67") && !img.includes("25 triệu"));
  assert.ok(brainCard(b, "writer", 120).length < 400);
});

test("thẻ Writer luôn giữ phần tuân thủ và giọng văn dù dữ kiện rất dài; dữ kiện xếp theo từ khoá", () => {
  const b = base();
  b.facts = Array.from({ length: 60 }, (_, i) => ({ id: `F${i + 1}`, topic: (i === 59 ? "pricing" : "other") as "pricing" | "other", statement: `Dữ kiện số ${i + 1} ` + "nội dung dài ".repeat(20), quote: "x".repeat(20), source: "cma/pricing.md", status: "current" as const }));
  b.compliance.mustNotSay = ["công bố học phí cụ thể", "cam kết đậu 100%"];
  b.voice.dont = ["lên gân"];
  const card = brainCard(b, "writer", 5000, "học phí CMA");
  assert.ok(card.includes("công bố học phí cụ thể") && card.includes("lên gân"), "tuân thủ + giọng văn còn nguyên");
  assert.ok(card.includes("[F60]"), "dữ kiện về học phí được đưa lên đầu dù nằm cuối danh sách");
  assert.ok(card.length <= 5400, "không vượt ngân sách: " + card.length);
});
