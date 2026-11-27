import test from "node:test";
import assert from "node:assert/strict";
import { nextStep, deriveLessons, MAX_QA_ROUNDS } from "./pipeline";

test("chuỗi stage chạy đúng thứ tự", () => {
  assert.equal(nextStep("research", 0).stage, "competitor");
  assert.equal(nextStep("fact_check", 0).enqueue, "writer");
  assert.equal(nextStep("writer", 0).enqueue, "seo_qa");
});
test("QA reject quay lại Writer, tối đa 3 vòng rồi cần người", () => {
  const r1 = nextStep("seo_qa", 0, "reject");
  assert.equal(r1.stage, "writer"); assert.equal(r1.qaRound, 1);
  const last = nextStep("seo_qa", MAX_QA_ROUNDS - 1, "reject");
  assert.equal(last.status, "needs_human"); assert.equal(last.enqueue, null);
  assert.equal(nextStep("seo_qa", 1, "approve").stage, "ready_to_publish");
});
test("Learning loop sinh bài học đúng", () => {
  const k = (s: Parameters<typeof deriveLessons>[0]) => deriveLessons(s).map((l) => l.kind);
  assert.deepEqual(k({ window: 30, ranking: 40 }), ["investigate"]);
  assert.ok(k({ window: 7, ranking: 5, ctr: 0.01 }).includes("rewrite_title"));
  assert.ok(k({ window: 30, ranking: 5, decay: true, aiVisibility: true, impressionsPrev: 100, impressions: 200 }).includes("new_research"));
});
