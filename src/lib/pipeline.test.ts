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
test("QA duyệt lượt 1 → Audit Post làm giàu → QA duyệt lại → sẵn sàng đăng", () => {
  const a = nextStep("seo_qa", 0, "approve", { enrich: true });
  assert.equal(a.stage, "enrich"); assert.equal(a.enqueue, "post_audit"); assert.equal(a.status, "idle");
  const b = nextStep("enrich", 0);
  assert.equal(b.stage, "seo_qa"); assert.equal(b.enqueue, "seo_qa");
  const c = nextStep("seo_qa", 0, "approve", { enrich: false, enriched: true });
  assert.equal(c.stage, "ready_to_publish"); assert.equal(c.enqueue, null);
});
test("QA reject sau khi làm giàu quay lại làm giàu (không viết lại từ đầu), vẫn giới hạn 3 vòng", () => {
  const r = nextStep("seo_qa", 0, "reject", { enriched: true });
  assert.equal(r.stage, "enrich"); assert.equal(r.enqueue, "post_audit"); assert.equal(r.qaRound, 1);
  const last = nextStep("seo_qa", MAX_QA_ROUNDS - 1, "reject", { enriched: true });
  assert.equal(last.status, "needs_human"); assert.equal(last.enqueue, null);
  // chưa làm giàu mà QA reject thì vẫn về Writer như cũ
  assert.equal(nextStep("seo_qa", 0, "reject", { enrich: true }).stage, "writer");
});
test("Learning loop sinh bài học đúng", () => {
  const k = (s: Parameters<typeof deriveLessons>[0]) => deriveLessons(s).map((l) => l.kind);
  assert.deepEqual(k({ window: 30, ranking: 40 }), ["investigate"]);
  assert.ok(k({ window: 7, ranking: 5, ctr: 0.01 }).includes("rewrite_title"));
  assert.ok(k({ window: 30, ranking: 5, decay: true, aiVisibility: true, impressionsPrev: 100, impressions: 200 }).includes("new_research"));
});
