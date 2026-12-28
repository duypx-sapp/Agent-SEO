import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { executorOnline, isBridge } from "@/lib/bridge";
import { ChatMessage, ChatRun, Job } from "@/lib/models";
import { getProject, plain } from "@/lib/project";

const ACTIVE = ["planning", "running", "synthesizing"];

export async function GET() {
  await connectDB();
  const project = await getProject();
  const [messages, runs] = await Promise.all([
    ChatMessage.find({ projectId: project._id }).sort({ createdAt: -1 }).limit(60).lean(),
    ChatRun.find({ projectId: project._id }).sort({ createdAt: -1 }).limit(20).lean(),
  ]);
  const active = (runs as any[]).find((r) => ACTIVE.includes(r.status)) ?? null;
  const executor = isBridge() ? await executorOnline().catch(() => false) : null; // null = worker không ở chế độ Chrome
  return NextResponse.json(plain({ messages: messages.reverse(), runs, active, executor }));
}

export async function POST(req: Request) {
  await connectDB();
  const project = await getProject();
  const body = await req.json();
  if (body.action === "cancel") {
    const run = await ChatRun.findById(body.runId);
    if (!run || !ACTIVE.includes(run.status)) return NextResponse.json({ error: "Lượt chat không còn chạy" }, { status: 409 });
    // chỉ huỷ job còn xếp hàng; job đang chạy để chạy nốt cho toàn vẹn dữ liệu
    const ids = run.steps.map((s: any) => s.jobId).filter(Boolean);
    await Job.updateMany({ _id: { $in: ids }, status: "queued" }, { status: "failed", error: "Đã huỷ theo yêu cầu", finishedAt: new Date() });
    await Job.updateMany({ agent: { $in: ["orchestrate_plan", "orchestrate_final"] }, "input.runId": String(run._id), status: "queued" }, { status: "failed", error: "Đã huỷ theo yêu cầu", finishedAt: new Date() });
    run.status = "cancelled";
    await run.save();
    await ChatMessage.create({ projectId: project._id, role: "assistant", text: "Đã dừng lượt này. Các việc đang chạy dở sẽ chạy nốt; các việc còn xếp hàng đã bị huỷ.", runId: run._id });
    return NextResponse.json({ ok: true });
  }
  const text = String(body.text ?? "").trim();
  if (!text) return NextResponse.json({ error: "Chưa nhập nội dung" }, { status: 400 });
  if (text.length > 2000) return NextResponse.json({ error: "Nội dung quá dài (tối đa 2000 ký tự)" }, { status: 400 });
  if (await ChatRun.exists({ projectId: project._id, status: { $in: ACTIVE } }))
    return NextResponse.json({ error: "Đang có một lượt chạy; hãy đợi xong hoặc bấm Dừng" }, { status: 409 });
  const run = await ChatRun.create({ projectId: project._id, text });
  await ChatMessage.create({ projectId: project._id, role: "user", text, runId: run._id });
  await Job.create({ agent: "orchestrate_plan", projectId: project._id, input: { runId: String(run._id) } });
  return NextResponse.json({ ok: true, runId: String(run._id) });
}
