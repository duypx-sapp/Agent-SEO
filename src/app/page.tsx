import Link from "next/link";
import { Job, Topic } from "@/lib/models";
import { getProject, plain } from "@/lib/project";
import { AGENTS, AGENT_DESC, AGENT_LABEL } from "@/lib/pipeline";
import { AutoRefresh, Badge, NewTopicForm, ActionButton } from "@/components/ui";

export const dynamic = "force-dynamic";

const FLOW = ["research", "competitor", "content_gap", "fact_check", "writer", "seo_qa"] as const;
const FLOW_LABEL: Record<string, string> = { research: "Research", competitor: "Competitor", content_gap: "Content Gap", fact_check: "Fact Check", writer: "Writer", seo_qa: "SEO QA" };

export default async function Dashboard() {
  let data;
  try {
    const project = await getProject();
    const [topics, jobs] = await Promise.all([
      Topic.find({ projectId: project._id }).sort({ updatedAt: -1 }).limit(50).lean(),
      Job.find().sort({ createdAt: -1 }).limit(12).lean(),
    ]);
    const lastByAgent: Record<string, any> = {};
    for (const a of AGENTS) lastByAgent[a] = await Job.findOne({ agent: a }).sort({ createdAt: -1 }).lean();
    data = plain({ topics, jobs, lastByAgent });
  } catch (e: any) {
    return (
      <div className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-800">
        Không kết nối được MongoDB ({e.message}). Hãy khởi động MongoDB local rồi kiểm tra MONGODB_URI trong .env.
      </div>
    );
  }
  const { topics, jobs, lastByAgent } = data;

  return (
    <div className="space-y-8">
      <AutoRefresh />
      <section>
        <h1 className="mb-2 text-xl font-bold">Pipeline</h1>
        <div className="flex flex-wrap items-center gap-1 text-sm">
          {FLOW.map((s, i) => (
            <span key={s} className="flex items-center gap-1">
              <span className="rounded bg-primary px-3 py-1 text-primary-foreground">{FLOW_LABEL[s]}</span>
              {i < FLOW.length - 1 && <span>→</span>}
            </span>
          ))}
          <span>→ Publish →</span>
          <span className="rounded bg-emerald-600 px-3 py-1 text-white">Measurement</span>
          <span>↺ Research</span>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Observe → Research → Reason → Execute → Measure → Learn → Repeat. SEO QA có quyền reject, quay lại Writer (tối đa 3 vòng).</p>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Chủ đề mới</h2>
        <NewTopicForm />
      </section>

      <section>
        <h2 className="mb-2 font-semibold">{AGENTS.length} Agent</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {AGENTS.map((a) => {
            const j = lastByAgent[a];
            return (
              <div key={a} className="rounded-xl border bg-card p-3 shadow-sm">
                <div className="flex items-center justify-between"><b className="text-sm">{AGENT_LABEL[a]}</b>{j && <Badge s={j.status} />}</div>
                <p className="mt-1 text-xs text-muted-foreground">{AGENT_DESC[a]}</p>
                {j?.error && <p className="mt-1 text-xs text-destructive">{j.error.slice(0, 120)}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Chủ đề</h2>
        <table className="w-full rounded-lg border bg-card text-left text-sm">
          <thead className="border-b text-xs font-medium text-muted-foreground"><tr><th className="p-2">Từ khoá</th><th>Giai đoạn</th><th>Trạng thái</th><th>Vòng QA</th><th>URL</th></tr></thead>
          <tbody>
            {topics.map((t: any) => (
              <tr key={t._id} className="border-b">
                <td className="p-2"><Link className="text-primary hover:underline" href={`/topics/${t._id}`}>{t.keyword}</Link></td>
                <td>{t.stage}</td><td><Badge s={t.status} /></td><td>{t.qaRound}</td>
                <td className="max-w-60 truncate">{t.publishedUrl}</td>
              </tr>
            ))}
            {!topics.length && <tr><td colSpan={5} className="p-4 text-center text-muted-foreground">Chưa có chủ đề nào</td></tr>}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">Job gần đây (worker: <code>npm run worker</code>)</h2>
        <div className="space-y-2">
          {jobs.map((j: any) => (
            <details key={j._id} className="rounded-xl border bg-card p-2 shadow-sm text-sm">
              <summary className="flex cursor-pointer items-center gap-2"><Badge s={j.status} /><b>{j.agent}</b><span className="text-xs text-muted-foreground">{new Date(j.createdAt).toLocaleString("vi-VN")}</span>
                {j.error && <span className="truncate text-xs text-destructive">{j.error}</span>}</summary>
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-xs text-foreground/80">{(j.log || []).join("\n") || "(chưa có log)"}</pre>
              {["failed", "needs_human"].includes(j.status) && <ActionButton url="/api/misc" body={{ action: "retry", id: j._id }}>Chạy lại</ActionButton>}
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
