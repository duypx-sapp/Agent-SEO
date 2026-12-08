// Máy trạng thái pipeline: Research → Competitor → Content Gap → Fact Check → Writer → SEO QA → Publish
// Vòng lặp: Measurement → Research. SEO QA có quyền reject, tối đa MAX_QA_ROUNDS vòng.

export const MAX_QA_ROUNDS = 3;

export const AGENTS = [
  "research",
  "audit",
  "post_audit",
  "competitor",
  "content_gap",
  "fact_check",
  "writer",
  "seo_qa",
  "measurement",
] as const;
export type AgentName = (typeof AGENTS)[number];

export const AGENT_LABEL: Record<AgentName, string> = {
  research: "Research Agent",
  audit: "Audit Internal Link Agent",
  post_audit: "Audit Post Agent",
  competitor: "Competitor Agent",
  content_gap: "Content Gap Agent",
  fact_check: "Fact Check Agent",
  writer: "Writer Agent",
  seo_qa: "SEO QA Agent",
  measurement: "Measurement Agent",
};

export const AGENT_DESC: Record<AgentName, string> = {
  research: "Hiểu thị trường: intent, query, entity, SERP, câu hỏi, nguồn → Research Brief có bằng chứng.",
  audit: "Tìm URL Top 4–20 từ GSC và đề xuất 3–5 internal link/bài, chờ duyệt, ghi nhật ký để rollback.",
  post_audit: "Tăng trưởng từ bài đã đăng: URL Top 4–15, cannibalization, content gap so với Top 10, đề xuất Title + nội dung + internal link; bạn duyệt rồi mới sửa.",
  competitor: "Tại sao đối thủ thắng? Phân tích logic thứ hạng, không chỉ độ dài bài.",
  content_gap: "Người dùng cần câu trả lời nào mà thị trường chưa giải quyết tốt?",
  fact_check: "Claim → Source → Date → Evidence → Confidence. Đánh dấu thiếu nguồn / mâu thuẫn / cũ.",
  writer: "Chỉ viết dựa trên knowledge package đã kiểm chứng.",
  seo_qa: "SEO Editor có quyền reject bài của Writer.",
  measurement: "Theo dõi 7/30/90 ngày và đẩy bài học ngược về Research.",
};

export type Stage =
  | "research"
  | "competitor"
  | "content_gap"
  | "fact_check"
  | "writer"
  | "seo_qa"
  | "enrich" // Audit Post làm giàu bài sau khi SEO QA duyệt lượt 1
  | "ready_to_publish"
  | "published";

const NEXT: Record<string, Stage> = {
  research: "competitor",
  competitor: "content_gap",
  content_gap: "fact_check",
  fact_check: "writer",
  writer: "seo_qa",
  enrich: "seo_qa", // làm giàu xong → SEO QA duyệt lại bản đã làm giàu
};

export type Transition = { stage: Stage; status: "idle" | "needs_human"; qaRound: number; enqueue: AgentName | null };

/**
 * Quyết định bước kế tiếp sau khi một Agent hoàn tất.
 * opts.enrich: SEO QA duyệt xong thì chuyển sang Audit Post làm giàu (chỉ lần đầu) thay vì sẵn sàng đăng.
 * opts.enriched: bài đã làm giàu — QA reject thì quay lại làm giàu theo lý do QA (không bắt Writer viết lại từ đầu).
 */
export type NextOpts = { enrich?: boolean; enriched?: boolean };

export function nextStep(current: Stage, qaRound: number, verdict?: "approve" | "reject", opts: NextOpts = {}): Transition {
  if (current === "seo_qa") {
    if (verdict === "approve") {
      if (opts.enrich) return { stage: "enrich", status: "idle", qaRound, enqueue: "post_audit" };
      return { stage: "ready_to_publish", status: "idle", qaRound, enqueue: null };
    }
    const round = qaRound + 1;
    if (round >= MAX_QA_ROUNDS) {
      return { stage: "seo_qa", status: "needs_human", qaRound: round, enqueue: null };
    }
    if (opts.enriched) return { stage: "enrich", status: "idle", qaRound: round, enqueue: "post_audit" };
    return { stage: "writer", status: "idle", qaRound: round, enqueue: "writer" };
  }
  const stage = NEXT[current];
  if (!stage) throw new Error(`Không có bước kế tiếp sau ${current}`);
  const agent = (stage === "seo_qa" ? "seo_qa" : stage) as AgentName;
  return { stage, status: "idle", qaRound, enqueue: agent };
}

/** Quy tắc Measurement → Research (Learning Loop). */
export type Signals = {
  ranking?: number | null;
  impressionsPrev?: number | null;
  impressions?: number | null;
  ctr?: number | null;
  indexed?: boolean;
  decay?: boolean;
  aiVisibility?: boolean;
  window: number;
};

export type LessonKind = "investigate" | "new_research" | "rewrite_title" | "refresh" | "ai_pattern";

export function deriveLessons(s: Signals): { kind: LessonKind; pattern: string; appliesTo: AgentName[] }[] {
  const out: { kind: LessonKind; pattern: string; appliesTo: AgentName[] }[] = [];
  if (s.indexed === false) {
    out.push({ kind: "investigate", pattern: "Bài chưa được index — kiểm tra sitemap/canonical/internal link.", appliesTo: ["research"] });
  } else if (s.window >= 30 && (s.ranking == null || s.ranking > 20)) {
    out.push({ kind: "investigate", pattern: `Sau ${s.window} ngày chưa vào Top 20 — điều tra intent/đối thủ.`, appliesTo: ["research", "competitor"] });
  }
  if (s.impressionsPrev != null && s.impressions != null && s.impressionsPrev > 0 && s.impressions >= s.impressionsPrev * 1.3) {
    out.push({ kind: "new_research", pattern: "Nhóm query tăng impression ≥30% — mở nghiên cứu cơ hội mới.", appliesTo: ["research"] });
  }
  if (s.ctr != null && s.ranking != null && s.ranking <= 10 && s.ctr < 0.02) {
    out.push({ kind: "rewrite_title", pattern: "CTR thấp dù đã Top 10 — phân tích lại title và intent.", appliesTo: ["seo_qa", "writer"] });
  }
  if (s.decay) {
    out.push({ kind: "refresh", pattern: "Content decay — tạo nhiệm vụ refresh bài.", appliesTo: ["research", "writer"] });
  }
  if (s.aiVisibility) {
    out.push({ kind: "ai_pattern", pattern: "Bài được AI Search trích dẫn — rút pattern cấu trúc/đoạn trả lời để áp dụng cho Agent khác.", appliesTo: ["writer", "seo_qa"] });
  }
  return out;
}
