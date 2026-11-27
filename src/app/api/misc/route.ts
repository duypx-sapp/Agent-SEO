import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Job, Measurement, Topic } from "@/lib/models";
import { getProject } from "@/lib/project";

export async function POST(req: Request) {
  await connectDB();
  const body = await req.json();
  const project = await getProject();
  if (body.action === "settings") {
    const { name, domain, brandKnowledge, toneOfVoice, seoRequirements } = body;
    await project.updateOne({ name, domain, brandKnowledge, toneOfVoice, seoRequirements });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "measure") {
    const m = await Measurement.findById(body.id);
    if (!m) return NextResponse.json({ error: "Không tìm thấy" }, { status: 404 });
    const t = await Topic.findById(m.topicId);
    await Job.create({ agent: "measurement", topicId: m.topicId, projectId: t?.projectId, input: { measurementId: String(m._id) } });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "retry") {
    await Job.updateOne({ _id: body.id, status: { $in: ["failed", "needs_human"] } }, { status: "queued", error: null });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "action không hợp lệ" }, { status: 400 });
}

export async function GET() {
  await connectDB();
  const jobs = await Job.find().sort({ createdAt: -1 }).limit(15).lean();
  return NextResponse.json(JSON.parse(JSON.stringify(jobs)));
}
