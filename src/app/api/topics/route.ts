import { NextResponse } from "next/server";
import { Job, Topic } from "@/lib/models";
import { getProject } from "@/lib/project";
import { categoryOf } from "@/lib/categories";

export async function POST(req: Request) {
  const { keyword, auto = true, category } = await req.json();
  if (!keyword?.trim()) return NextResponse.json({ error: "Thiếu từ khoá" }, { status: 400 });
  if (!categoryOf(category)) return NextResponse.json({ error: "Phải chọn danh mục blog (CMA/CFA/ACCA/IFRS/CGMA/Tài chính cho Lãnh đạo) trước khi Research" }, { status: 400 });
  const project = await getProject();
  const topic = await Topic.create({ projectId: project._id, keyword: keyword.trim(), category, auto });
  await Job.create({ agent: "research", topicId: topic._id, projectId: project._id });
  return NextResponse.json({ id: String(topic._id) });
}
