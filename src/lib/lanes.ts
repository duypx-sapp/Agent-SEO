// Làn (lane) cho worker: cho phép 2 việc chạy cùng lúc mà vẫn có trật tự.
//  - "audit":   Audit Internal Link, Audit Post theo URL/GSC, đồng bộ GSC/GA4, đo lường, việc áp dụng/rollback
//  - "content": luồng viết bài theo chủ đề (Research → Competitor → Content Gap → Fact Check → Writer → SEO QA → Publish)
// Việc điều phối chat (rất ngắn) được cả hai làn nhận trước tiên. Hàm thuần, không đụng DB.

export type Lane = "audit" | "content";
export type LaneSel = Lane | "any";

type JobLike = { agent: string; topicId?: unknown };

const AUDIT_AGENTS = new Set([
  "audit", "audit_apply", "audit_rollback", "wp_rollback", "post_audit_apply", "gsc_sync", "measurement",
]);
/** Việc ngắn do chat điều phối: cả hai làn đều nhận, đi trước. */
const ORCHESTRATE = new Set(["orchestrate_plan", "orchestrate_final"]);
/** Việc người đã duyệt, ngắn, ghi vào WordPress: đi trước các việc phân tích dài trong làn audit. */
const APPLY_FIRST = new Set(["audit_apply", "post_audit_apply", "audit_rollback", "wp_rollback"]);
/** Việc ghi vào WordPress: tại một thời điểm chỉ một việc, kể cả khác làn. */
export const WRITE_AGENTS = new Set(["audit_apply", "post_audit_apply", "audit_rollback", "wp_rollback", "publish"]);

export function laneOf(job: JobLike): Lane {
  if (AUDIT_AGENTS.has(job.agent)) return "audit";
  // post_audit có chủ đề = làm giàu bài vừa qua QA (thuộc luồng viết bài); không chủ đề = audit bài đã đăng
  if (job.agent === "post_audit") return job.topicId ? "content" : "audit";
  return "content";
}

/** `queued` đã sắp theo createdAt tăng dần. Trả việc kế tiếp cho làn `lane` ("any" = một làn duy nhất, nhận mọi việc). */
export function pickNext<T extends JobLike>(queued: T[], lane: LaneSel): T | undefined {
  const mine = (j: T) => lane === "any" || laneOf(j) === lane;
  return (
    queued.find((j) => ORCHESTRATE.has(j.agent)) ??
    queued.find((j) => APPLY_FIRST.has(j.agent) && mine(j)) ??
    queued.find((j) => mine(j))
  );
}
