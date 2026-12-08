import { connectDB } from "./db";
import { BridgeRequest, Heartbeat, Job, Topic } from "./models";
import type { AgentName } from "./pipeline";
import { AGENT_META, type AgentMeta } from "./officeMeta";

export type Status = "working" | "waiting" | "help" | "stuck" | "idle";

export { AGENT_META };
export type { AgentMeta };

/** Việc (job) thuộc về nhân viên nào. */
const AGENT_OF_JOB: Record<string, AgentName> = {
  research: "research", competitor: "competitor", content_gap: "content_gap", fact_check: "fact_check",
  writer: "writer", seo_qa: "seo_qa", publish: "seo_qa", audit: "audit", audit_apply: "audit",
  audit_rollback: "audit", measurement: "measurement", post_audit: "post_audit", post_audit_apply: "post_audit", gsc_sync: "audit",
};

/** Chủ đề đang ở giai đoạn nào thì nằm trên bàn nhân viên đó. */
const AGENT_OF_STAGE: Record<string, AgentName> = {
  research: "research", competitor: "competitor", content_gap: "content_gap",
  fact_check: "fact_check", writer: "writer", seo_qa: "seo_qa", enrich: "post_audit",
};

export type AgentState = {
  key: AgentName;
  status: Status;
  doing: string; // nội dung bong bóng thoại
  jobType: string | null;
  topic: { id: string; keyword: string } | null;
  queued: number;
  pile: { id: string; keyword: string }[]; // chủ đề đang chờ trên bàn
  recent: { agent: string; status: string; at: string; lines: string[]; error?: string }[];
};

export type OfficeState = {
  agents: AgentState[];
  boss: { publish: { id: string; keyword: string }[]; attention: { id: string; keyword: string; why: string }[] };
  feed: { agent: AgentName; at: string; text: string }[];
  demo?: boolean;
  workerHint: boolean; // có job queued lâu mà không ai nhận
  bridge: { pending: number; executorOnline: boolean }; // việc đang chờ phiên Claude Code (/seo-worker)
  at: string;
};

const IDLE_LINES: Record<string, string> = {
  research: "Đang chờ từ khoá mới ☕", competitor: "Rảnh, đọc SERP cho vui…", content_gap: "Tìm khoảng trống nội dung…",
  fact_check: "Kiểm tra nguồn thôi 🔍", writer: "Chưa có đề bài ✍️", seo_qa: "Sẵn sàng reject 😎",
  audit: "Chờ dữ liệu GSC tuần này", post_audit: "Chờ bài Top 4–15 để audit", measurement: "Chờ mốc 7/30/90 ngày ⏱",
};

const cut = (s: string, n = 90) => (s.length > n ? s.slice(0, n - 1) + "…" : s);
const stripTime = (l: string) => l.replace(/^\d{1,2}:\d{2}:\d{2}(\s?[AP]M)?\s+/i, "");

export async function getOfficeState(): Promise<OfficeState> {
  await connectDB();
  const [jobs, topics]: [any[], any[]] = await Promise.all([
    Job.find().sort({ createdAt: -1 }).limit(150).lean(),
    Topic.find({ stage: { $ne: "published" } }).sort({ updatedAt: -1 }).limit(100).lean(),
  ]);
  const topicName = new Map<string, string>(topics.map((t) => [String(t._id), t.keyword]));
  const missing = [...new Set(jobs.map((j) => j.topicId && String(j.topicId)).filter((id) => id && !topicName.has(id)))] as string[];
  if (missing.length) (await Topic.find({ _id: { $in: missing } }).select("keyword").lean()).forEach((t: any) => topicName.set(String(t._id), t.keyword));

  const agents: AgentState[] = AGENT_META.map((m) => {
    const mine = jobs.filter((j) => AGENT_OF_JOB[j.agent] === m.key);
    const running = mine.find((j) => j.status === "running");
    const latest = mine[0];
    const queued = mine.filter((j) => j.status === "queued").length;
    let status: Status = "idle";
    let doing = IDLE_LINES[m.key];
    const cur = running ?? (queued ? [...mine].reverse().find((j) => j.status === "queued") : latest);
    if (running) {
      status = "working";
      const lines = (running.log || []) as string[];
      doing = lines.length ? cut(stripTime(lines[lines.length - 1])) : "Bắt đầu làm việc…";
    } else if (queued) {
      status = "waiting";
      doing = `Có ${queued} việc đang xếp hàng`;
    } else if (latest?.status === "needs_human") {
      status = "help";
      doing = "Cần bạn xử lý (đăng nhập/captcha)";
    } else if (latest?.status === "failed") {
      status = "stuck";
      doing = cut(latest.error || "Gặp lỗi", 80);
    }
    const stage = Object.entries(AGENT_OF_STAGE).find(([, a]) => a === m.key)?.[0];
    const pile = stage
      ? topics.filter((t) => t.stage === stage && t.status !== "needs_human").map((t) => ({ id: String(t._id), keyword: t.keyword }))
      : [];
    return {
      key: m.key, status, doing, jobType: cur?.agent ?? null,
      topic: cur?.topicId && topicName.has(String(cur.topicId)) ? { id: String(cur.topicId), keyword: topicName.get(String(cur.topicId))! } : null,
      queued, pile,
      recent: mine.slice(0, 6).map((j) => ({
        agent: j.agent, status: j.status, at: new Date(j.createdAt).toISOString(),
        lines: ((j.log || []) as string[]).slice(-4).map(stripTime), error: j.error || undefined,
      })),
    };
  });

  const feed = jobs
    .filter((j) => (j.log || []).length)
    .slice(0, 8)
    .flatMap((j) =>
      (j.log as string[]).slice(-2).map((l, i) => ({
        agent: AGENT_OF_JOB[j.agent] ?? ("research" as AgentName),
        at: new Date(j.startedAt || j.createdAt).toISOString() + String(i),
        text: stripTime(l),
      }))
    )
    .slice(0, 14);

  const old = Date.now() - 2 * 60_000;
  const [pending, hb]: [number, any] = await Promise.all([
    BridgeRequest.countDocuments({ status: "pending" }),
    Heartbeat.findOne({ key: "executor" }).lean(),
  ]);
  return {
    bridge: { pending, executorOnline: !!hb && Date.now() - new Date(hb.at).getTime() < 90_000 },
    agents,
    boss: {
      publish: topics.filter((t) => t.stage === "ready_to_publish").map((t) => ({ id: String(t._id), keyword: t.keyword })),
      attention: topics.filter((t) => t.status === "needs_human" || t.status === "failed").map((t) => ({
        id: String(t._id), keyword: t.keyword, why: t.status === "failed" ? "Job lỗi" : "Cần người xem",
      })),
    },
    feed,
    workerHint: jobs.some((j) => j.status === "queued" && new Date(j.createdAt).getTime() < old),
    at: new Date().toISOString(),
  };
}

/** Dữ liệu mẫu để xem giao diện khi chưa có job nào. */
export function getDemoState(): OfficeState {
  const mk = (key: AgentName, status: Status, doing: string, extra: Partial<AgentState> = {}): AgentState => ({
    key, status, doing, jobType: key, topic: null, queued: 0, pile: [], recent: [], ...extra,
  });
  const t = (id: string, keyword: string) => ({ id, keyword });
  return {
    demo: true,
    workerHint: false,
    bridge: { pending: 0, executorOnline: true },
    at: new Date().toISOString(),
    agents: [
      mk("research", "working", "Mở Google đọc SERP cho \"học phí CFA\"", { topic: t("d1", "học phí CFA"), pile: [t("d5", "CMA là gì")] }),
      mk("competitor", "waiting", "Có 1 việc đang xếp hàng", { queued: 1 }),
      mk("content_gap", "idle", IDLE_LINES.content_gap),
      mk("fact_check", "working", "Mở nguồn để đối chiếu: accaglobal.com", { topic: t("d2", "lộ trình ACCA"), pile: [t("d6", "IFRS 17")] }),
      mk("writer", "working", "→ Đã gửi prompt tới claude.ai, đang chờ trả lời…", { topic: t("d3", "chứng chỉ CGMA là gì") }),
      mk("seo_qa", "stuck", "claude.ai không trả lời trong thời gian cho phép"),
      mk("audit", "help", "Cần bạn xử lý (đăng nhập/captcha)"),
      mk("post_audit", "working", "So sánh SERP Top 10 cho \"cma là gì\"…"),
      mk("measurement", "idle", IDLE_LINES.measurement),
    ],
    boss: { publish: [t("d4", "học phí CMA 2026")], attention: [t("d7", "lộ trình ACCA", )].map((x) => ({ ...x, why: "SEO QA reject 3 vòng" })) },
    feed: [
      { agent: "writer", at: "1", text: "→ Đã gửi prompt tới claude.ai, đang chờ trả lời…" },
      { agent: "fact_check", at: "2", text: "Mở nguồn để đối chiếu: accaglobal.com" },
      { agent: "research", at: "3", text: "Mở Google đọc SERP cho \"học phí CFA\"" },
      { agent: "seo_qa", at: "4", text: "SEO QA: REJECT (3 vấn đề) → writer" },
    ],
  };
}
