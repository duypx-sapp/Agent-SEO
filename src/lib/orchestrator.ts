// Agent Điều phối: chat → kế hoạch các bước → giao cho Agent có sẵn → tổng hợp câu trả lời cuối.
// File này CHỈ chứa phần thuần (không DB): danh mục Agent được phép gọi, kiểm tra kế hoạch, và
// quyết định bước kế tiếp. Danh sách trắng ở validatePlan là chốt chặn cứng "chỉ đề xuất, không ghi WordPress":
// mọi việc ghi (audit_apply, post_audit_apply, publish, rollback, wp_*) không thể xuất hiện trong kế hoạch.
import { z } from "zod";
import { CATEGORIES, categoryOf } from "./categories";

export const MAX_STEPS = 6;

export type StepStatus = "pending" | "running" | "done" | "failed" | "skipped";
export type StepAgent = "topic_pipeline" | "post_audit" | "audit" | "gsc_sync" | "report";

const category = z.string().refine((c) => !!categoryOf(c), "category phải là một trong " + CATEGORIES.map((c) => c.key).join("|"));

const StepSchema = z.discriminatedUnion("agent", [
  z.object({ agent: z.literal("topic_pipeline"), params: z.object({ keyword: z.string().trim().min(2).max(200), category }), reason: z.string().default("") }),
  z.object({ agent: z.literal("post_audit"), params: z.object({ url: z.string().url() }), reason: z.string().default("") }),
  z.object({ agent: z.literal("audit"), params: z.object({}).default({}), reason: z.string().default("") }),
  z.object({ agent: z.literal("gsc_sync"), params: z.object({ category: z.string().default("").refine((c) => !c || !!categoryOf(c), "category không hợp lệ") }).default({ category: "" }), reason: z.string().default("") }),
  z.object({ agent: z.literal("report"), params: z.object({ focus: z.string().default("") }).default({ focus: "" }), reason: z.string().default("") }),
]);

export const PlanSchema = z.object({
  reply: z.string().default(""), // trả lời trực tiếp / câu hỏi làm rõ khi không cần chạy Agent nào
  steps: z.array(z.unknown()).default([]),
});

export type PlanStep = z.infer<typeof StepSchema>;
export type Plan = { reply: string; steps: PlanStep[] };

/** Kiểm tra kế hoạch do AI đề xuất. Ném lỗi (tiếng Việt) nếu có bước nằm ngoài danh sách trắng. */
export function validatePlan(raw: unknown, opts: { allowedHost?: string } = {}): Plan {
  const p = PlanSchema.parse(raw);
  if (p.steps.length > MAX_STEPS) throw new Error(`Kế hoạch có ${p.steps.length} bước, vượt giới hạn ${MAX_STEPS}`);
  const steps = p.steps.map((s, i) => {
    const r = StepSchema.safeParse(s);
    if (!r.success) {
      const name = (s as any)?.agent;
      throw new Error(`Bước ${i + 1}${name ? ` (${String(name)})` : ""} không hợp lệ: ${r.error.issues[0]?.message ?? "sai định dạng"}`);
    }
    return r.data;
  });
  if (opts.allowedHost)
    for (const s of steps)
      if (s.agent === "post_audit" && new URL(s.params.url).host.replace(/^www\./, "") !== opts.allowedHost.replace(/^www\./, ""))
        throw new Error(`URL ${s.params.url} không thuộc website ${opts.allowedHost}`);
  return { reply: p.reply, steps };
}

/** Mô tả cho AI biết nó được giao việc cho ai, cần tham số gì. */
export function catalogText(): string {
  return [
    `- topic_pipeline {keyword, category}: tạo chủ đề mới và chạy cả chuỗi Research → Competitor → Content Gap → Fact Check → Writer → SEO QA (dừng chờ người xuất bản; KHÔNG tự đăng). Dùng khi muốn nghiên cứu/viết bài cho một từ khoá. category bắt buộc, một trong: ${CATEGORIES.map((c) => `${c.key} (${c.label})`).join(", ")}.`,
    `- post_audit {url}: Audit Post cho một bài ĐÃ đăng: phân tích GSC, cannibalization, content gap, đề xuất Title + nội dung + internal link (chờ người duyệt). url phải thuộc website của dự án.`,
    `- audit {}: Audit Internal Link: tìm URL Top 4–20 từ GSC và đề xuất internal link (chờ người duyệt).`,
    `- gsc_sync {category?}: đồng bộ số liệu Search Console + GA4 (có thể giới hạn một chuyên mục).`,
    `- report {focus}: KHÔNG chạy Agent, chỉ đọc số liệu hiện có (chủ đề, đề xuất chờ duyệt, đo lường) để trả lời câu hỏi về tình hình.`,
  ].join("\n");
}

export type Observed = "running" | "done" | "failed";

/**
 * Quyết định bước kế tiếp. Chạy tuần tự: chỉ bắt đầu bước pending đầu tiên khi không còn bước nào đang chạy.
 * `observed` là trạng thái thực tế (từ DB) của các bước đang chạy.
 */
export function nextActions(
  steps: { id: string; status: StepStatus }[],
  observed: Record<string, Observed | undefined>
): { update: Record<string, StepStatus>; start: string | null; finished: boolean } {
  const update: Record<string, StepStatus> = {};
  const status = (s: { id: string; status: StepStatus }) => update[s.id] ?? s.status;
  for (const s of steps) {
    if (s.status !== "running") continue;
    const o = observed[s.id];
    if (o === "done") update[s.id] = "done";
    else if (o === "failed") update[s.id] = "failed";
  }
  if (steps.some((s) => status(s) === "running")) return { update, start: null, finished: false };
  const next = steps.find((s) => status(s) === "pending");
  if (next) return { update, start: next.id, finished: false };
  return { update, start: null, finished: true };
}
