import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Artifact, Job, Topic } from "@/lib/models";
import { AGENTS } from "@/lib/pipeline";
import { categoryOf } from "@/lib/categories";

// action: "run" + agent (chạy/chạy lại một Agent) | "publish" | "resume" (sau needs_human, reset vòng QA)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await connectDB();
  const { id } = await params;
  const body = await req.json();
  const { action, agent } = body;
  const topic = await Topic.findById(id);
  if (!topic) return NextResponse.json({ error: "Không tìm thấy topic" }, { status: 404 });

  if (action === "set_category") {
    const { category } = body;
    if (!categoryOf(category)) return NextResponse.json({ error: "Danh mục không hợp lệ" }, { status: 400 });
    topic.category = category;
    await topic.save();
  } else if (action === "publish") {
    if (topic.stage !== "ready_to_publish") return NextResponse.json({ error: "Bài chưa được SEO QA duyệt" }, { status: 409 });
    if (!categoryOf(topic.category)) return NextResponse.json({ error: "Chủ đề chưa có danh mục blog: chọn danh mục ở đầu trang rồi đăng lại" }, { status: 409 });
    await Job.create({ agent: "publish", topicId: topic._id, projectId: topic.projectId });
  } else if (action === "skip_enrich") { // bỏ qua làm giàu (vd. chưa có Firecrawl/Exa): dùng bản đã được QA duyệt
    if (topic.stage !== "enrich") return NextResponse.json({ error: "Chủ đề không ở bước làm giàu" }, { status: 409 });
    topic.enriched = true;
    topic.stage = "ready_to_publish";
    topic.status = "idle";
    await topic.save();
  } else if (action === "run" && agent === "enrich") {
    if (!(await Artifact.exists({ topicId: topic._id, type: "draft" }))) return NextResponse.json({ error: "Chưa có bản nháp để làm giàu" }, { status: 409 });
    topic.stage = "enrich";
    topic.status = "idle";
    await topic.save();
    await Job.create({ agent: "post_audit", topicId: topic._id, projectId: topic.projectId });
  } else if (action === "run") {
    if (!(AGENTS as readonly string[]).includes(agent) || agent === "audit" || agent === "post_audit" || agent === "measurement")
      return NextResponse.json({ error: "Agent không hợp lệ" }, { status: 400 });
    if (agent === "research" && !categoryOf(topic.category))
      return NextResponse.json({ error: "Chọn danh mục blog trước khi Research" }, { status: 409 });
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
