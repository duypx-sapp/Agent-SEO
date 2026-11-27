import { Schema, models, model } from "mongoose";

const opts = { timestamps: true } as const;
const Mixed = Schema.Types.Mixed;

// Trả về any có chủ đích: tránh type-instantiation quá sâu của mongoose làm tsc hết bộ nhớ.
function def<_T = any>(name: string, schema: Schema): any {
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
  "ready_to_publish",
  "published",
] as const;

export const Topic = def<any>(
  "Topic",
  new Schema(
    {
      projectId: { type: Schema.Types.ObjectId, ref: "Project", index: true },
      keyword: String,
      stage: { type: String, default: "research" },
      status: { type: String, default: "idle" }, // idle | running | needs_human | done | failed
      qaRound: { type: Number, default: 0 },
      auto: { type: Boolean, default: true }, // tự động chuyển sang Agent kế tiếp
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
      proposalId: Schema.Types.ObjectId,
      before: String,
      after: String,
      rolledBack: { type: Boolean, default: false },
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
