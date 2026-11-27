import { z } from "zod";
import { connectDB } from "@/lib/db";
import { Artifact, Job, Lesson, Project, Topic } from "@/lib/models";
import type { AgentName } from "@/lib/pipeline";
import { knowledgeFor } from "@/lib/knowledge";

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

/** Brand Knowledge chung + tài liệu nội bộ của đúng khoá học (theo từ khoá) cho một Agent. */
export async function brandFor(ctx: Ctx, agent: AgentName): Promise<string> {
  return brandBlock(ctx.project) + (ctx.topic ? await knowledgeFor(agent, ctx.topic.keyword) : "");
}

export async function enqueue(agent: AgentName, topic: any, input: any = {}) {
  return Job.create({ agent, topicId: topic._id, projectId: topic.projectId, input });
}

export const J = (o: unknown, max = 12000) => {
  const s = JSON.stringify(o);
  return s.length > max ? s.slice(0, max) + "…(cắt bớt)" : s;
};
