import test from "node:test";
import assert from "node:assert/strict";
import { MAX_STEPS, nextActions, validatePlan } from "./orchestrator";

const ok = { agent: "topic_pipeline", params: { keyword: "cfa là gì", category: "CFA" } };

test("chat thường: không có bước nào, giữ câu trả lời", () => {
  const p = validatePlan({ reply: "Chào bạn", steps: [] });
  assert.equal(p.steps.length, 0);
  assert.equal(p.reply, "Chào bạn");
});

test("kế hoạch hợp lệ: pipeline + post_audit + report", () => {
  const p = validatePlan({ steps: [ok, { agent: "post_audit", params: { url: "https://sapp.edu.vn/bai-viet-cfa/x/" } }, { agent: "report", params: {} }] });
  assert.deepEqual(p.steps.map((s) => s.agent), ["topic_pipeline", "post_audit", "report"]);
});

test("từ chối mọi bước ghi WordPress / đăng / rollback", () => {
  for (const agent of ["audit_apply", "post_audit_apply", "publish", "audit_rollback", "wp_rollback", "wp_edit", "wp_publish", "wp_update_post"])
    assert.throws(() => validatePlan({ steps: [{ agent, params: {} }] }), /không hợp lệ/, agent);
});

test("từ chối agent lạ và vượt quá giới hạn số bước", () => {
  assert.throws(() => validatePlan({ steps: [{ agent: "hack", params: {} }] }), /không hợp lệ/);
  assert.throws(() => validatePlan({ steps: Array(MAX_STEPS + 1).fill(ok) }), /vượt giới hạn/);
});

test("thiếu hoặc sai category / url", () => {
  assert.throws(() => validatePlan({ steps: [{ agent: "topic_pipeline", params: { keyword: "cfa" } }] }), /không hợp lệ/);
  assert.throws(() => validatePlan({ steps: [{ agent: "topic_pipeline", params: { keyword: "cfa", category: "XYZ" } }] }), /không hợp lệ/);
  assert.throws(() => validatePlan({ steps: [{ agent: "post_audit", params: { url: "khong-phai-url" } }] }), /không hợp lệ/);
});

test("post_audit chỉ cho URL thuộc website của dự án", () => {
  const step = { agent: "post_audit", params: { url: "https://evil.example.com/x/" } };
  assert.throws(() => validatePlan({ steps: [step] }, { allowedHost: "sapp.edu.vn" }), /không thuộc website/);
  assert.doesNotThrow(() => validatePlan({ steps: [{ agent: "post_audit", params: { url: "https://www.sapp.edu.vn/a/" } }] }, { allowedHost: "sapp.edu.vn" }));
});

test("nextActions: chạy tuần tự, xong hết thì finished", () => {
  const steps = [{ id: "s1", status: "pending" as const }, { id: "s2", status: "pending" as const }];
  assert.deepEqual(nextActions(steps, {}), { update: {}, start: "s1", finished: false });
  const running = [{ id: "s1", status: "running" as const }, { id: "s2", status: "pending" as const }];
  assert.deepEqual(nextActions(running, { s1: "running" }), { update: {}, start: null, finished: false });
  assert.deepEqual(nextActions(running, { s1: "done" }), { update: { s1: "done" }, start: "s2", finished: false });
  const last = [{ id: "s1", status: "done" as const }, { id: "s2", status: "running" as const }];
  assert.deepEqual(nextActions(last, { s2: "failed" }), { update: { s2: "failed" }, start: null, finished: true });
});

test("nextActions: bước lỗi không chặn bước sau", () => {
  const steps = [{ id: "s1", status: "running" as const }, { id: "s2", status: "pending" as const }];
  assert.equal(nextActions(steps, { s1: "failed" }).start, "s2");
});
