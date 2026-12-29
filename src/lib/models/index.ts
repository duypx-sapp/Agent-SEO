import { Schema, models, model, deleteModel } from "mongoose";
import { tursoEnabled, tursoModel } from "./../turso";

const opts = { timestamps: true } as const;
const Mixed = Schema.Types.Mixed;

// Trả về any có chủ đích: tránh type-instantiation quá sâu của mongoose làm tsc hết bộ nhớ.
function def<_T = any>(name: string, schema: Schema): any {
  // TURSO_DATABASE_URL có giá trị → lưu ở Turso (lớp tương thích Mongoose, src/lib/turso.ts); không thì dùng MongoDB như cũ.
  if (tursoEnabled()) return tursoModel(name, schema);
  // Dev (hot reload): model đã đăng ký từ lần nạp trước giữ schema CŨ và âm thầm bỏ trường mới khi lưu → đăng ký lại.
  if (models[name] && process.env.NODE_ENV !== "production") deleteModel(name);
  return models[name] || model(name, schema);
}

export const Project = def<any>(
  "Project",
  new Schema(
    {
      name: String,
      domain: String,
      brandKnowledge: { type: String, default: "" },
      toneOfVoice: { type: String, default: "" },
      seoRequirements: { type: String, default: "" },
    },
    opts
  )
);

export const STAGES = [
  "research",
  "competitor",
  "content_gap",
  "fact_check",
  "writer",
  "seo_qa",
  "enrich",
  "ready_to_publish",
  "published",
] as const;

export const Topic = def<any>(
  "Topic",
  new Schema(
    {
      projectId: { type: Schema.Types.ObjectId, ref: "Project", index: true },
      keyword: String,
      category: String, // CMA | CFA | ACCA | IFRS | CGMA | LEADER — danh mục blog chính khi đăng (src/lib/categories.ts)
      stage: { type: String, default: "research" },
      status: { type: String, default: "idle" }, // idle | running | needs_human | done | failed
      qaRound: { type: Number, default: 0 },
      auto: { type: Boolean, default: true }, // tự động chuyển sang Agent kế tiếp
      enriched: { type: Boolean, default: false }, // đã qua bước làm giàu của Audit Post
      publishedUrl: String,
      publishedAt: Date,
      note: String,
    },
    opts
  )
);

export const Artifact = def<any>(
  "Artifact",
  new Schema(
    {
      topicId: { type: Schema.Types.ObjectId, index: true },
      agent: String,
      type: String,
      payload: Mixed,
      parentId: Schema.Types.ObjectId,
    },
    opts
  )
);

export const Claim = def<any>(
  "Claim",
  new Schema(
    {
      topicId: { type: Schema.Types.ObjectId, index: true },
      claim: String,
      source: String,
      date: String,
      evidence: String,
      confidence: Number,
      flag: { type: String, default: "ok" }, // ok | no_source | conflict | stale
    },
    opts
  )
);

export const PageDoc = def<any>(
  "Page",
  new Schema(
    {
      projectId: { type: Schema.Types.ObjectId, index: true },
      url: { type: String, index: true },
      title: String,
      queries: [{ q: String, position: Number, impressions: Number, clicks: Number, ctr: Number }],
      metrics: Mixed, // chỉ số cấp trang từ GSC: {clicks, impressions, ctr, position}
      ga4: Mixed, // GA4 theo đường dẫn: {views, users, engagementSeconds, keyEvents, organic, at}
      syncedAt: Date,
    },
    opts
  )
);

export const LinkProposal = def<any>(
  "LinkProposal",
  new Schema(
    {
      projectId: { type: Schema.Types.ObjectId, index: true },
      sourceUrl: String,
      anchor: String,
      targetUrl: String,
      keyword: String,
      position: Number,
      context: String, // câu chứa anchor, dùng để chèn đúng chỗ
      status: { type: String, default: "proposed" }, // proposed|approved|rejected|applied|rolled_back|failed
      error: String, // lý do thất bại / chờ thử lại
      batch: String,
    },
    opts
  )
);

export const ChangeLog = def<any>(
  "ChangeLog",
  new Schema(
    {
      pageUrl: String,
      kind: String, // "post_audit" khi do Audit Post Agent tạo; trống = chèn internal link
      proposalId: Schema.Types.ObjectId,
      before: String,
      after: String,
      rolledBack: { type: Boolean, default: false },
      viaRevision: { type: Boolean, default: false }, // before rỗng → khôi phục bằng Revisions của WordPress
    },
    opts
  )
);

export const QAReview = def<any>(
  "QAReview",
  new Schema(
    {
      topicId: { type: Schema.Types.ObjectId, index: true },
      draftId: Schema.Types.ObjectId,
      verdict: String, // approve | reject
      issues: [String],
      round: Number,
    },
    opts
  )
);

export const Measurement = def<any>(
  "Measurement",
  new Schema(
    {
      topicId: { type: Schema.Types.ObjectId, index: true },
      pageUrl: String,
      window: Number, // 7 | 30 | 90
      dueAt: Date,
      status: { type: String, default: "scheduled" }, // scheduled | collected
      impressions: Number,
      ranking: Number,
      ctr: Number,
      traffic: Number,
      conversion: Number,
      indexed: Boolean,
      decay: Boolean,
      aiVisibility: Boolean,
      queryExpansion: [String],
    },
    opts
  )
);

export const Lesson = def<any>(
  "Lesson",
  new Schema(
    {
      pattern: String,
      kind: String, // investigate | new_research | rewrite_title | refresh | ai_pattern
      appliesTo: [String],
      topicId: Schema.Types.ObjectId,
      status: { type: String, default: "open" }, // open | actioned
    },
    opts
  )
);

export const Job = def<any>(
  "Job",
  new Schema(
    {
      agent: String,
      topicId: Schema.Types.ObjectId,
      projectId: Schema.Types.ObjectId,
      input: Mixed,
      status: { type: String, default: "queued" }, // queued|running|done|failed|needs_human
      log: [String],
      error: String,
      startedAt: Date,
      finishedAt: Date,
    },
    opts
  )
);

export const KnowledgeDoc = def(
  "KnowledgeDoc",
  new Schema(
    {
      product: { type: String, index: true }, // acca | cfa | cgma | cma | ifrs | shortcourse
      file: String,
      docType: String,
      title: String,
      content: String,
      hash: String,
    },
    opts
  )
);

/** Yêu cầu từ worker gửi cho phiên Claude Code (Claude in Chrome) thực hiện. */
export const BridgeRequest = def(
  "BridgeRequest",
  new Schema(
    {
      kind: String, // ask | serp | page | gsc | wp_edit | wp_rollback | wp_publish
      payload: Mixed,
      previousError: String,
      status: { type: String, default: "pending", index: true }, // pending | claimed | done | failed
      result: Mixed,
      error: String,
      human: { type: Boolean, default: false },
      claimedAt: Date,
    },
    opts
  )
);

export const Heartbeat = def(
  "Heartbeat",
  new Schema({ key: { type: String, unique: true }, at: Date }, opts)
);

/** Audit Post Agent: một kế hoạch tối ưu cho một URL (báo cáo 9.3 + nội dung 9.4), chờ người duyệt. */
export const PostAudit = def<any>(
  "PostAudit",
  new Schema(
    {
      projectId: { type: Schema.Types.ObjectId, index: true },
      url: { type: String, index: true },
      status: { type: String, default: "proposed" }, // proposed|approved|rejected|applied|failed|rolled_back
      batch: String,
      main: Mixed, // {q, position, impressions, clicks, ctr}
      secondary: [Mixed],
      conflicts: [Mixed], // cannibalization do code phát hiện + hướng xử lý của AI
      report: Mixed, // intent, gap, E-E-A-T, đề xuất title…
      title: Mixed, // {needed, current, proposal, reason}
      additions: [Mixed], // {afterHeading, heading, html, outline}
      outlineUpdate: [String],
      checklist: Mixed, // {entities[], needsInternalData[]}
      warnings: [String], // số liệu không có nguồn, v.v.
      linkBatch: String, // LinkProposal.batch của kế hoạch internal link kèm theo
      changeLogId: Schema.Types.ObjectId,
      error: String,
    },
    opts
  )
);

// Agent Điều phối: một lượt chat = một ChatRun (kế hoạch + tiến độ từng bước); ChatMessage là lịch sử hiển thị.
export const ChatRun = def<any>(
  "ChatRun",
  new Schema(
    {
      projectId: { type: Schema.Types.ObjectId, index: true },
      text: String,
      status: { type: String, default: "planning" }, // planning|running|synthesizing|done|failed|cancelled
      reply: String, // trả lời trực tiếp của bước lập kế hoạch (khi không cần chạy Agent)
      steps: [Mixed], // {id, agent, params, reason, status, jobId?, topicId?, note?}
      answer: String,
      error: String,
    },
    opts
  )
);

export const ChatMessage = def<any>(
  "ChatMessage",
  new Schema(
    {
      projectId: { type: Schema.Types.ObjectId, index: true },
      role: String, // user | assistant
      text: String,
      runId: Schema.Types.ObjectId,
    },
    opts
  )
);

/** Tài khoản đăng nhập (Google). role/status do Admin quản lý; xem src/lib/access.ts. */
export const User = def<any>(
  "User",
  new Schema(
    {
      email: { type: String, unique: true, index: true }, // luôn chữ thường
      name: String,
      image: String,
      role: { type: String, enum: ["admin", "editor", "viewer"], default: "viewer" },
      status: { type: String, enum: ["pending", "active", "blocked"], default: "pending", index: true },
      lastLoginAt: Date,
    },
    opts
  )
);
