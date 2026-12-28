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

async function claim() {
  // việc "áp dụng" đã được người duyệt (ngắn, ghi vào WordPress) đi trước các việc phân tích dài đang xếp hàng
  const take = (f: any) => Job.findOneAndUpdate({ status: "queued", ...f }, { status: "running", startedAt: new Date() }, { sort: { createdAt: 1 }, new: true });
  // việc điều phối (lập kế hoạch/tổng hợp) rất ngắn: đi trước để chat phản hồi nhanh
  return (await take({ agent: { $in: ["orchestrate_plan", "orchestrate_final"] } })) ?? (await take({ agent: { $in: ["audit_apply", "post_audit_apply", "audit_rollback", "wp_rollback"] } })) ?? (await take({}));
}

async function sweepMeasurements() {
  const due = await Measurement.find({ status: "scheduled", dueAt: { $lte: new Date() } }).lean();
  for (const m of due as any[]) {
    if (await Job.exists({ agent: "measurement", "input.measurementId": String(m._id), status: { $in: ["queued", "running"] } })) continue;
    const topic = await Topic.findById(m.topicId);
    await Job.create({ agent: "measurement", topicId: m.topicId, projectId: topic?.projectId, input: { measurementId: String(m._id) } });
  }
}

async function main() {
  if (process.argv.includes("--chrome")) process.env.AGENT_MODE = "chrome";
  await connectDB();
  if (isBridge()) { await cancelStaleRequests(); console.log("Chế độ CHROME: việc trình duyệt/AI giao cho phiên Claude Code (/seo-worker)."); }
  // job treo từ lần chạy trước → đưa về hàng đợi
  await Job.updateMany({ status: "running" }, { status: "queued" });
  console.log("Worker sẵn sàng. Đang chờ job…");
  let lastSweep = 0;
  let lastRuns = 0;
  for (;;) {
    if (Date.now() - lastRuns > 3000) { lastRuns = Date.now(); await sweepRuns().catch(console.error); }
    if (Date.now() - lastSweep > 10 * 60_000) { lastSweep = Date.now(); await sweepMeasurements().catch(console.error); }
    const job = await claim();
    if (!job) { await sleep(2000); continue; }
    try {
      await runJob(job);
      await Job.updateOne({ _id: job._id }, { status: "done", finishedAt: new Date() });
    } catch (e: any) {
      const human = e instanceof NeedsHuman;
      console.error(`[${job.agent}] LỖI:`, e.message);
      await Job.updateOne({ _id: job._id }, { status: human ? "needs_human" : "failed", error: e.message, finishedAt: new Date() });
      if (job.topicId) await Topic.updateOne({ _id: job.topicId }, { status: human ? "needs_human" : "failed" });
    }
  }
}

process.on("SIGINT", async () => { await closeContext(); process.exit(0); });
main().catch((e) => { console.error(e); process.exit(1); });
