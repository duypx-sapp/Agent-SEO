import test from "node:test";
import assert from "node:assert/strict";
import { authorize, describeRequest, PageInfoSchema, GscSchema, type Kind } from "./bridge";

test("endpoint cầu nối chỉ nhận localhost khi không có token", () => {
  delete process.env.BRIDGE_TOKEN;
  assert.equal(authorize(new Request("http://localhost:3000/api/bridge/next")), true);
  assert.equal(authorize(new Request("http://127.0.0.1:3000/api/bridge/next")), true);
  assert.equal(authorize(new Request("https://agent-seo.vercel.app/api/bridge/next")), false);
});

test("có BRIDGE_TOKEN thì bắt buộc đúng header, kể cả từ xa", () => {
  process.env.BRIDGE_TOKEN = "s3cret";
  assert.equal(authorize(new Request("https://x.vn/api/bridge/next", { headers: { "x-bridge-token": "s3cret" } })), true);
  assert.equal(authorize(new Request("https://x.vn/api/bridge/next", { headers: { "x-bridge-token": "sai" } })), false);
  assert.equal(authorize(new Request("http://localhost:3000/api/bridge/next")), false);
  delete process.env.BRIDGE_TOKEN;
});

test("mọi loại việc đều có hướng dẫn và mẫu kết quả, kèm đúng dữ kiện của request", () => {
  const cases: [Kind, any, string][] = [
    ["ask", {}, "FILE_PROMPT"],
    ["serp", { keyword: "học phí cfa" }, "học phí cfa"],
    ["page", { url: "https://a.com/x", light: true }, "https://a.com/x"],
    ["gsc", { pageUrl: "https://a.com/x", months: 3, property: "sc-domain:a.com" }, "sc-domain:a.com"],
    ["wp_edit", { pageUrl: "https://a.com/x" }, "https://a.com/x"],
    ["wp_rollback", { pageUrl: "https://a.com/x", editedAt: "2026-11-30" }, "2026-11-30"],
    ["wp_publish", { category: { wpName: "Bài viết CMA" } }, "Bài viết CMA"],
    ["image", { fileName: "a.png" }, "a.png"],
    ["wp_update_post", { pageUrl: "https://a.com/x", title: "Title mới" }, "Title mới"],
  ];
  for (const [k, p, needle] of cases) {
    const d = describeRequest(k, p);
    assert.ok(d.instruction.includes(needle), `${k} thiếu "${needle}"`);
    assert.ok(d.resultShape.length > 5, `${k} thiếu mẫu kết quả`);
  }
  assert.ok(describeRequest("page", { url: "u", light: true }).instruction.includes("Chế độ nhẹ"));
  assert.ok(describeRequest("page", { url: "u" }).instruction.includes("NGUYÊN VĂN"));
});

test("schema kết quả chấp nhận dữ liệu thiếu trường (có mặc định) nhưng từ chối sai kiểu", () => {
  assert.equal(PageInfoSchema.parse({ error: "404" }).paragraphs.length, 0);
  assert.equal(GscSchema.parse({ rows: [{ q: "a", clicks: "5", impressions: "100", ctr: "0.05", position: "7.2" }] }).rows[0].position, 7.2);
  assert.throws(() => GscSchema.parse({ rows: [{ clicks: 1 }] }));
});

test("wp_publish buộc tick danh mục chính và kiểm tra URL; không có danh mục thì dừng", () => {
  const d = describeRequest("wp_publish", { category: { wpName: "Bài viết CFA" }, images: [{ marker: "[[ANH:1]]" }] });
  assert.match(d.instruction, /Bài viết CFA/);
  assert.match(d.instruction, /404/);
  assert.match(d.instruction, /\[\[ANH:1\]\]/);
  assert.match(describeRequest("wp_publish", {}).instruction, /thiếu/);
});

test("ask kèm skill thì hướng dẫn nạp skill; không kèm thì không nhắc", () => {
  assert.match(describeRequest("ask", { skill: "content-seo-semantic" }).instruction, /content-seo-semantic/);
  assert.doesNotMatch(describeRequest("ask", {}).instruction, /skill `/);
});
