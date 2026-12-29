import test from "node:test";
import assert from "node:assert/strict";
import { laneOf, pickNext, WRITE_AGENTS } from "./lanes";

const J = (agent: string, topicId?: string) => ({ agent, topicId });

test("laneOf: audit/đồng bộ/đo lường thuộc làn audit, luồng viết bài thuộc làn content", () => {
  for (const a of ["audit", "audit_apply", "post_audit_apply", "gsc_sync", "measurement"]) assert.equal(laneOf(J(a)), "audit", a);
  for (const a of ["research", "competitor", "content_gap", "fact_check", "writer", "seo_qa", "publish"]) assert.equal(laneOf(J(a, "t1")), "content", a);
});

test("laneOf: post_audit không chủ đề (theo URL) là audit, có chủ đề (làm giàu bài) là content", () => {
  assert.equal(laneOf(J("post_audit")), "audit");
  assert.equal(laneOf(J("post_audit", "topic1")), "content");
});

test("lô Audit Post dài ở trước không chặn việc Research của làn content", () => {
  const q = [J("post_audit"), J("post_audit"), J("post_audit"), J("research", "t1"), J("post_audit")];
  assert.equal(pickNext(q, "content")?.agent, "research");
  assert.equal(pickNext(q, "audit")?.agent, "post_audit");
  assert.equal(pickNext(q, "audit"), q[0]);
});

test("làn content không nhận việc audit; hàng đợi chỉ có audit thì content nhàn rỗi", () => {
  const q = [J("post_audit"), J("audit"), J("gsc_sync")];
  assert.equal(pickNext(q, "content"), undefined);
});

test("việc điều phối chat đi trước ở cả hai làn", () => {
  const q = [J("post_audit"), J("research", "t1"), J("orchestrate_plan")];
  assert.equal(pickNext(q, "audit")?.agent, "orchestrate_plan");
  assert.equal(pickNext(q, "content")?.agent, "orchestrate_plan");
});

test("việc áp dụng đã duyệt đi trước việc phân tích dài trong làn audit, không lấn làn content", () => {
  const q = [J("post_audit"), J("audit"), J("post_audit_apply")];
  assert.equal(pickNext(q, "audit")?.agent, "post_audit_apply");
  assert.equal(pickNext(q, "content"), undefined);
});

test("một làn duy nhất ('any') giữ thứ tự cũ: điều phối → áp dụng → còn lại theo thời gian", () => {
  const q = [J("research", "t1"), J("post_audit"), J("audit_apply")];
  assert.equal(pickNext(q, "any")?.agent, "audit_apply");
  assert.equal(pickNext([J("research", "t1"), J("post_audit")], "any")?.agent, "research");
  assert.equal(pickNext([], "any"), undefined);
});

test("WRITE_AGENTS gồm mọi việc ghi vào WordPress và không gồm việc chỉ đọc", () => {
  for (const a of ["audit_apply", "post_audit_apply", "audit_rollback", "wp_rollback", "publish"]) assert.ok(WRITE_AGENTS.has(a), a);
  for (const a of ["post_audit", "research", "audit", "gsc_sync"]) assert.ok(!WRITE_AGENTS.has(a), a);
});
