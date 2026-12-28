// Tổng hợp kết quả công việc của từng Agent: số job, tỷ lệ thành công, thời gian chạy
// và sản phẩm đầu ra riêng của Agent đó (artifact, đề xuất link, kế hoạch bài, QA, đo lường…).
import { Artifact, Claim, Job, LinkProposal, Measurement, PostAudit, QAReview, Lesson, Topic } from "@/lib/models";
import { AGENTS, type AgentName } from "@/lib/pipeline";

/** Job "áp dụng/rollback" tính vào Agent cha của nó. */
const JOB_OWNER: Record<string, AgentName> = {
  audit_apply: "audit",
  audit_rollback: "audit",
  post_audit_apply: "post_audit",
};
const ownerOf = (agent: string): AgentName | null =>
  (AGENTS as readonly string[]).includes(agent) ? (agent as AgentName) : JOB_OWNER[agent] ?? null;

export type Metric = { label: string; value: number; tone?: "ok" | "warn" | "bad" };
export type AgentStat = {
  agent: AgentName;
  jobs: { total: number; done: number; failed: number; needsHuman: number; active: number; last7d: number };
  successRate: number | null; // done / (done + failed + needs_human)
  avgSeconds: number | null;
  lastRunAt: string | null;
  lastStatus: string | null;
  lastError: string | null;
  metrics: Metric[];
};

const counts = (rows: { _id: any; n: number }[]) => Object.fromEntries(rows.map((r) => [String(r._id), r.n])) as Record<string, number>;
const group = (model: any, field: string, match: any = {}) =>
  model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }]).then(counts);

export async function getAgentStats(): Promise<{ stats: AgentStat[]; topics: Record<string, number> }> {
  const since7 = new Date(Date.now() - 7 * 864e5);
  const [jobAgg, jobDur, jobLast, art, claims, links, plans, qa, meas, lessons, topics] = await Promise.all([
    Job.aggregate([
      { $group: { _id: { agent: "$agent", status: "$status" }, n: { $sum: 1 }, recent: { $sum: { $cond: [{ $gte: ["$createdAt", since7] }, 1, 0] } } } },
    ]) as Promise<{ _id: { agent: string; status: string }; n: number; recent: number }[]>,
    Job.aggregate([
      { $match: { status: "done", startedAt: { $ne: null }, finishedAt: { $ne: null } } },
      { $group: { _id: "$agent", ms: { $avg: { $subtract: ["$finishedAt", "$startedAt"] } } } },
    ]) as Promise<{ _id: string; ms: number }[]>,
    Job.aggregate([
      { $sort: { createdAt: -1 } },
      { $group: { _id: "$agent", at: { $first: "$createdAt" }, status: { $first: "$status" }, error: { $first: "$error" } } },
    ]) as Promise<{ _id: string; at: Date; status: string; error?: string }[]>,
    group(Artifact, "agent"),
    group(Claim, "flag"),
    group(LinkProposal, "status"),
    group(PostAudit, "status"),
    group(QAReview, "verdict"),
    group(Measurement, "status"),
    group(Lesson, "status"),
    group(Topic, "stage"),
  ]);

  const by: Record<string, AgentStat> = {};
  for (const a of AGENTS)
    by[a] = { agent: a, jobs: { total: 0, done: 0, failed: 0, needsHuman: 0, active: 0, last7d: 0 }, successRate: null, avgSeconds: null, lastRunAt: null, lastStatus: null, lastError: null, metrics: [] };

  for (const r of jobAgg) {
    const o = ownerOf(r._id.agent);
    if (!o) continue;
    const j = by[o].jobs;
    j.total += r.n;
    j.last7d += r.recent;
    if (r._id.status === "done") j.done += r.n;
    else if (r._id.status === "failed") j.failed += r.n;
    else if (r._id.status === "needs_human") j.needsHuman += r.n;
    else j.active += r.n; // queued | running
  }
  const durSum: Record<string, { ms: number; n: number }> = {};
  for (const r of jobDur) {
    const o = ownerOf(r._id);
    if (!o) continue;
    (durSum[o] ??= { ms: 0, n: 0 }).ms += r.ms;
    durSum[o].n += 1;
  }
  for (const r of jobLast) {
    const o = ownerOf(r._id);
    if (!o) continue;
    const s = by[o];
    if (!s.lastRunAt || r.at.toISOString() > s.lastRunAt) {
      s.lastRunAt = r.at.toISOString();
      s.lastStatus = r.status;
      s.lastError = r.error || null;
    }
  }
  for (const a of AGENTS) {
    const s = by[a];
    const finished = s.jobs.done + s.jobs.failed + s.jobs.needsHuman;
    s.successRate = finished ? s.jobs.done / finished : null;
    if (durSum[a]) s.avgSeconds = durSum[a].ms / durSum[a].n / 1000;
  }

  const n = (o: Record<string, number>, k: string) => o[k] || 0;
  const artifacts = (a: string): Metric => ({ label: "Sản phẩm (artifact)", value: n(art, a) });
  by.research.metrics = [artifacts("research")];
  by.competitor.metrics = [artifacts("competitor")];
  by.content_gap.metrics = [artifacts("content_gap")];
  by.writer.metrics = [artifacts("writer")];
  by.fact_check.metrics = [
    { label: "Claim đạt", value: n(claims, "ok"), tone: "ok" },
    { label: "Thiếu nguồn", value: n(claims, "no_source"), tone: "warn" },
    { label: "Mâu thuẫn", value: n(claims, "conflict"), tone: "bad" },
    { label: "Quá cũ", value: n(claims, "stale"), tone: "warn" },
  ];
  by.seo_qa.metrics = [
    { label: "Duyệt (approve)", value: n(qa, "approve"), tone: "ok" },
    { label: "Từ chối (reject)", value: n(qa, "reject"), tone: "warn" },
    { label: "Bài đã đăng", value: n(topics, "published"), tone: "ok" },
  ];
  by.audit.metrics = [
    { label: "Chờ duyệt", value: n(links, "proposed"), tone: "warn" },
    { label: "Đã duyệt", value: n(links, "approved") },
    { label: "Đã chèn", value: n(links, "applied"), tone: "ok" },
    { label: "Lỗi", value: n(links, "failed"), tone: "bad" },
    { label: "Đã hoàn tác", value: n(links, "rolled_back") },
  ];
  by.post_audit.metrics = [
    { label: "Chờ duyệt", value: n(plans, "proposed"), tone: "warn" },
    { label: "Đã duyệt", value: n(plans, "approved") },
    { label: "Đã áp dụng", value: n(plans, "applied"), tone: "ok" },
    { label: "Lỗi", value: n(plans, "failed"), tone: "bad" },
  ];
  by.measurement.metrics = [
    { label: "Đã thu số liệu", value: n(meas, "collected"), tone: "ok" },
    { label: "Đang chờ lịch", value: n(meas, "scheduled") },
    { label: "Bài học mở", value: n(lessons, "open"), tone: "warn" },
    { label: "Bài học đã xử lý", value: n(lessons, "actioned"), tone: "ok" },
  ];

  return { stats: AGENTS.map((a) => by[a]), topics };
}
