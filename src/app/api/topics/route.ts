import { NextResponse } from "next/server";
import { Job, Topic } from "@/lib/models";
import { getProject } from "@/lib/project";

export async function POST(req: Request) {
  const { keyword, auto = true } = await req.json();
  if (!keyword?.trim()) return NextResponse.json({ error: "Thiếu từ khoá" }, { status: 400 });
  const project = await getProject();
  const topic = await Topic.create({ projectId: project._id, keyword: keyword.trim(), auto });
  await Job.create({ agent: "research", topicId: topic._id, projectId: project._id });
  return NextResponse.json({ id: String(topic._id) });
}
