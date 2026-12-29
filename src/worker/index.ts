import { connectDB } from "@/lib/db";
import { cancelStaleRequests, isBridge } from "@/lib/bridge";
import { Job, Measurement, Topic } from "@/lib/models";
import { nextStep, type Stage } from "@/lib/pipeline";
import { closeContext, NeedsHuman, sleep } from "./browser";
import { enqueue, loadCtx, latestArtifact, type Ctx } from "./agents/common";
import { research, competitor, contentGap, factCheck } from "./agents/analysis";
import { writer, seoQa, publish } from "./agents/content";
import { auditPropose, auditApply, auditRollback } from "./agents/audit";
import { measure } from "./agents/measurement";
import { postAudit, postAuditApply } from "./agents/postAudit";
import { enrichDraft } from "./agents/enrich";
import { syncSearchData } from "./agents/searchSync";
import { orchestrateFinal, orchestratePlan, sweepRuns } from "./agents/orchestrator";
import { pickNext, WRITE_AGENTS, type LaneSel } from "@/lib/lanes";

const handlers: Record<string, (c: Ctx) => Promise<void>> = {
  research, competitor, content_gap: contentGap, fact_check: factCheck, writer, seo_qa: seoQa,
  publish, audit: auditPropose, audit_apply: auditApply, audit_rollback: auditRollback, measurement: measure,
  // post_audit có chủ đề = làm giàu bài vừa qua QA; không có chủ đề = audit bài đã đăng theo URL/GSC
  gsc_sync: syncSearchData,
  orchestrate_plan: orchestratePlan, orchestrate_final: orchestrateFinal,
  post_audit: (c) => (c.topic ? enrichDraft(c) : postAudit(c)), post_audit_apply: postAuditApply,
};

async function runJob(job: any) {
  const log = (m: string) => {
    console.log(`[${job.agent}] ${m}`);
    Job.updateOne({ _id: job._id }, { $push: { log: `${new Date().toLocaleTimeString("vi-VN")} ${m}` } }).catch(() => {});
  };
  const ctx = await loadCtx(job, log);
  const fn = handlers[job.agent];
  if (!fn) throw new Error(`Agent không tồn tại: ${job.agent}`);
  if (ctx.topic) { ctx.topic.status = "running"; await ctx.topic.save(); }
  await fn(ctx);

  // chuyển bước pipeline
  const t = ctx.topic;
  if (t && job.agent !== "publish" && job.agent !== "measurement") {
    let verdict: "approve" | "reject" | undefined;
    if (job.agent === "seo_qa") {
      const qa = await latestArtifact(t._id, "qa_report");
      verdict = qa?.payload?.verdict;
    }
    const enrichOn = (process.env.ENRICH || "on").toLowerCase() !== "off";
    const step = nextStep(t.stage as Stage, t.qaRound, verdict, { enrich: enrichOn && !t.enriched, enriched: !!t.enriched });
    t.stage = step.stage;
    t.qaRound = step.qaRound;
    t.status = step.status === "needs_human" ? "needs_human" : step.stage === "ready_to_publish" ? "idle" : "idle";
    await t.save();
    if (step.enqueue && t.auto) await enqueue(step.enqueue, t);
  } else if (t && t.status === "running") {
    t.status = "idle";
    await t.save();
  }
}

/** Nhận việc kế tiếp cho một làn. Việc được chọn từ hàng đợi theo thứ tự ưu tiên của lanes.ts; nhận bằng cập nhật nguyên tử nên hai làn không bao giờ giữ cùng một việc. */
async function claim(lane: LaneSel) {
  const queued: any[] = await Job.find({ status: "queued" }).sort({ createdAt: 1 }).limit(500).lean();
  const pick = pickNext(queued, lane);
  if (!pick) return null;
  // null nếu làn kia vừa nhận mất: vòng lặp sẽ thử lại ngay
  return Job.findOneAndUpdate({ _id: pick._id, status: "queued" }, { status: "running", startedAt: new Date() }, { new: true });
}

async function sweepMeasurements() {
  const due = await Measurement.find({ status: "scheduled", dueAt: { $lte: new Date() } }).lean();
  for (const m of due as any[]) {
    if (await Job.exists({ agent: "measurement", "input.measurementId": String(m._id), status: { $in: ["queued", "running"] } })) continue;
    const topic = await Topic.findById(m.topicId);
    await Job.create({ agent: "measurement", topicId: m.topicId, projectId: topic?.projectId, input: { measurementId: String(m._id) } });
  }
}

// Việc ghi vào WordPress (áp dụng, rollback, xuất bản) chạy lần lượt, kể cả khi thuộc hai làn khác nhau
let writeChain: Promise<unknown> = Promise.resolve();
function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = writeChain.then(fn, fn);
  writeChain = run.catch(() => {});
  return run;
}

async function execute(job: any) {
  try {
    await (WRITE_AGENTS.has(job.agent) ? withWriteLock(() => runJob(job)) : runJob(job));
    await Job.updateOne({ _id: job._id }, { status: "done", finishedAt: new Date() });
  } catch (e: any) {
    const human = e instanceof NeedsHuman;
    console.error(`[${job.agent}] LỖI:`, e.message);
    await Job.updateOne({ _id: job._id }, { status: human ? "needs_human" : "failed", error: e.message, finishedAt: new Date() });
    if (job.topicId) await Topic.updateOne({ _id: job.topicId }, { status: human ? "needs_human" : "failed" });
  }
}

async function laneLoop(lane: LaneSel) {
  for (;;) {
    let job: any = null;
    try { job = await claim(lane); } catch (e) { console.error(`[làn ${lane}] lỗi nhận việc:`, e); }
    if (!job) { await sleep(2000); continue; }
    await execute(job);
  }
}

/** Quét định kỳ chạy tách khỏi các làn: việc dài không còn chặn điều phối chat và lịch đo lường. */
async function sweeper() {
  let lastMeasure = 0;
  for (;;) {
    await sweepRuns().catch(console.error);
    if (Date.now() - lastMeasure > 10 * 60_000) { lastMeasure = Date.now(); await sweepMeasurements().catch(console.error); }
    await sleep(3000);
  }
}

/** Số việc chạy cùng lúc: chế độ Chrome mặc định 2 làn (audit / viết bài); Playwright trực tiếp dùng chung một trình duyệt nên chỉ 1. WORKER_LANES=1 để quay về tuần tự. */
function laneList(): LaneSel[] {
  const want = Number(process.env.WORKER_LANES || (isBridge() ? 2 : 1));
  return want >= 2 ? ["audit", "content"] : ["any"];
}

async function main() {
  if (process.argv.includes("--chrome")) process.env.AGENT_MODE = "chrome";
  await connectDB();
  if (isBridge()) { await cancelStaleRequests(); console.log("Chế độ CHROME: việc trình duyệt/AI giao cho phiên Claude Code (/seo-worker)."); }
  // job treo từ lần chạy trước → đưa về hàng đợi
  await Job.updateMany({ status: "running" }, { status: "queued" });
  const lanes = laneList();
  console.log(`Worker sẵn sàng (${lanes.length} làn: ${lanes.join(", ")}). Đang chờ job…`);
  await Promise.all([sweeper(), ...lanes.map((l) => laneLoop(l))]);
}

process.on("SIGINT", async () => { await closeContext(); process.exit(0); });
main().catch((e) => { console.error(e); process.exit(1); });
