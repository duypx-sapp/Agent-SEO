import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Artifact, Job, Lesson, Project, Topic } from "@/lib/models";
import type { AgentName } from "@/lib/pipeline";
import { detectProduct, knowledgeFor } from "@/lib/knowledge";
import { brainCard, loadBrain, type BrainView } from "@/lib/brain";
import { categoryOf } from "@/lib/categories";

export type Ctx = {
  job: any;
  topic: any | null;
  project: any;
  log: (m: string) => void;
};

export const str = z.string().default("");
export const strs = z.array(z.string()).default([]);

export async function loadCtx(job: any, log: (m: string) => void): Promise<Ctx> {
  await connectDB();
  const topic = job.topicId ? await Topic.findById(job.topicId) : null;
  const project = await Project.findById(job.projectId || topic?.projectId);
  if (!project) throw new Error("Không tìm thấy Project");
  return { job, topic, project, log };
}

export async function latestArtifact(topicId: any, type: string): Promise<any | null> {
  return Artifact.findOne({ topicId, type }).sort({ createdAt: -1 }).lean();
}

export async function saveArtifact(ctx: Ctx, agent: string, type: string, payload: unknown, parentId?: any) {
  return Artifact.create({ topicId: ctx.topic?._id, agent, type, payload, parentId });
}

/** Bài học của Learning Loop dành cho một Agent — đưa ngược vào prompt. */
export async function lessonsFor(agent: AgentName): Promise<string> {
  const ls = await Lesson.find({ appliesTo: agent }).sort({ createdAt: -1 }).limit(8).lean();
  if (!ls.length) return "";
  return "\n\nBÀI HỌC TỪ CÁC BÀI ĐÃ XUẤT BẢN (Measurement Agent):\n" + ls.map((l: any) => `- ${l.pattern}`).join("\n");
}

export function brandBlock(project: any) {
  return [
    `Website: ${project.domain}`,
    project.brandKnowledge && `Kiến thức thương hiệu:\n${project.brandKnowledge}`,
    project.toneOfVoice && `Tone of voice:\n${project.toneOfVoice}`,
    project.seoRequirements && `Yêu cầu SEO:\n${project.seoRequirements}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

/** Sản phẩm của chủ đề: ưu tiên danh mục blog đã chọn, không có thì đoán từ từ khoá. */
export const productOf = (topic: any): string | null => categoryOf(topic?.category)?.product ?? (topic?.keyword ? detectProduct(topic.keyword) : null);

const VIEW_OF: Partial<Record<AgentName, BrainView>> = { research: "research", competitor: "competitor", content_gap: "content_gap", fact_check: "fact_check", writer: "writer", seo_qa: "seo_qa" };

/**
 * Brand Knowledge chung + BRAIN MAP của đúng sản phẩm (thẻ gọn theo vai trò, trích dẫn đã kiểm chứng)
 * + vài tài liệu nội bộ gốc để bổ sung chi tiết. `view` cho phép dùng thẻ khác vai trò (vd "enrich").
 */
export async function brandFor(ctx: Ctx, agent: AgentName, view?: BrainView): Promise<string> {
  if (!ctx.topic) return brandBlock(ctx.project);
  const product = productOf(ctx.topic);
  const brain = product ? loadBrain(product) : null;
  const v = view ?? VIEW_OF[agent];
  const card = brain && v ? brainCard(brain, v, 5000, ctx.topic.keyword) : "";
  const docs = await knowledgeFor(agent, ctx.topic.keyword, card ? 9000 : 14000, 3500, product ?? undefined);
  return brandBlock(ctx.project) + card + docs;
}

export async function enqueue(agent: AgentName, topic: any, input: any = {}) {
  return Job.create({ agent, topicId: topic._id, projectId: topic.projectId, input });
}

export const J = (o: unknown, max = 12000) => {
  const s = JSON.stringify(o);
  return s.length > max ? s.slice(0, max) + "…(cắt bớt)" : s;
};
