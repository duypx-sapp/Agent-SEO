import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Job, Topic } from "@/lib/models";
import { AGENTS } from "@/lib/pipeline";

// action: "run" + agent (chạy/chạy lại một Agent) | "publish" | "resume" (sau needs_human, reset vòng QA)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await params;
  const { action, agent } = await req.json();
  const topic = await Topic.findById(id);
  if (!topic) return NextResponse.json({ error: "Không tìm thấy topic" }, { status: 404 });

  if (action === "publish") {
    if (topic.stage !== "ready_to_publish") return NextResponse.json({ error: "Bài chưa được SEO QA duyệt" }, { status: 409 });
    await Job.create({ agent: "publish", topicId: topic._id, projectId: topic.projectId });
  } else if (action === "run") {
    if (!(AGENTS as readonly string[]).includes(agent) || agent === "audit" || agent === "measurement")
      return NextResponse.json({ error: "Agent không hợp lệ" }, { status: 400 });
    topic.stage = agent;
    topic.status = "idle";
    await topic.save();
    await Job.create({ agent, topicId: topic._id, projectId: topic.projectId });
  } else if (action === "resume") {
    topic.qaRound = 0;
    topic.stage = "writer";
    topic.status = "idle";
    await topic.save();
    await Job.create({ agent: "writer", topicId: topic._id, projectId: topic.projectId });
  } else return NextResponse.json({ error: "action không hợp lệ" }, { status: 400 });
  return NextResponse.json({ ok: true });
}
