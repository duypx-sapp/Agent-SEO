import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Artifact, Claim, Job, QAReview, Topic } from "@/lib/models";
import { plain } from "@/lib/project";
import { sanitizeHtml } from "@/lib/sanitize";
import { MAX_QA_ROUNDS } from "@/lib/pipeline";
import { ActionButton, AutoRefresh, Badge } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS: [string, string][] = [
  ["research", "Research"], ["competitor", "Competitor"], ["content_gap", "Content Gap"],
  ["fact_check", "Fact Check"], ["writer", "Writer"], ["seo_qa", "SEO QA"],
];

export default async function TopicPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await connectDB();
  const topic: any = await Topic.findById(id).lean().catch(() => null);
  if (!topic) notFound();
  const [artifacts, claims, reviews, jobs] = plain(
    await Promise.all([
      Artifact.find({ topicId: id }).sort({ createdAt: 1 }).lean(),
      Claim.find({ topicId: id }).lean(),
      QAReview.find({ topicId: id }).sort({ createdAt: 1 }).lean(),
      Job.find({ topicId: id }).sort({ createdAt: -1 }).limit(10).lean(),
    ])
  ) as any[];
  const t = plain(topic);
  const draft = [...artifacts].reverse().find((a: any) => a.type === "draft");
  const others = artifacts.filter((a: any) => a.type !== "draft");
  const stageIdx = STEPS.findIndex(([k]) => k === t.stage);

  return (
    <div className="space-y-6">
      <AutoRefresh />
      <div>
        <h1 className="text-xl font-bold">{t.keyword}</h1>
        <div className="mt-1 flex items-center gap-2 text-sm"><Badge s={t.status} /><span>giai đoạn: <b>{t.stage}</b></span><span>vòng QA: {t.qaRound}/{MAX_QA_ROUNDS}</span>{t.publishedUrl && <a className="text-indigo-700 underline" href={t.publishedUrl}>{t.publishedUrl}</a>}</div>
      </div>

      <div className="flex flex-wrap gap-2">
        {STEPS.map(([k, label], i) => (
          <div key={k} className={`rounded border px-3 py-2 text-sm ${i < stageIdx || t.stage === "ready_to_publish" || t.stage === "published" ? "bg-green-50" : i === stageIdx ? "border-indigo-500 bg-indigo-50" : "bg-white"}`}>
            {label}
            <div className="mt-1"><ActionButton className="!bg-slate-700 !px-2 !py-0.5 !text-xs" url={`/api/topics/${id}/action`} body={{ action: "run", agent: k }}>chạy lại</ActionButton></div>
          </div>
        ))}
      </div>

      {t.status === "needs_human" && (
        <div className="rounded border border-orange-300 bg-orange-50 p-3 text-sm">
          Cần người xem: SEO QA đã reject {MAX_QA_ROUNDS} vòng (hoặc worker đang chờ thao tác trình duyệt). Xem lý do bên dưới, sửa Brand Knowledge/yêu cầu nếu cần rồi{" "}
          <ActionButton url={`/api/topics/${id}/action`} body={{ action: "resume" }}>cho Writer viết lại</ActionButton>
        </div>
      )}
      {t.stage === "ready_to_publish" && (
        <div className="rounded border border-green-300 bg-green-50 p-3 text-sm">
          SEO QA đã duyệt. <ActionButton url={`/api/topics/${id}/action`} body={{ action: "publish" }} confirm="Đăng bài lên WordPress ngay?">Đăng lên WordPress</ActionButton>
        </div>
      )}

      {draft && (
        <section>
          <h2 className="mb-1 font-semibold">Bản nháp mới nhất ({draft.payload.wordCount} từ)</h2>
          <div className="rounded border bg-white p-4">
            <p className="text-xs text-slate-500">Title: {draft.payload.title} · Meta: {draft.payload.metaDescription}</p>
            <h3 className="mt-2 text-lg font-bold">{draft.payload.h1}</h3>
            {/* HTML do Writer sinh từ knowledge package; chỉ xem trong dashboard nội bộ */}
            <div className="prose mt-2 max-w-none text-sm [&_h2]:mt-4 [&_h2]:text-base [&_h2]:font-bold [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-5" dangerouslySetInnerHTML={{ __html: sanitizeHtml(draft.payload.html) }} />
          </div>
        </section>
      )}

      {!!reviews.length && (
        <section>
          <h2 className="mb-1 font-semibold">SEO QA</h2>
          {reviews.map((r: any) => (
            <div key={r._id} className="mb-2 rounded border bg-white p-3 text-sm">
              <Badge s={r.verdict} /> vòng {r.round + 1}
              <ul className="mt-1 list-disc pl-5 text-slate-700">{r.issues.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
            </div>
          ))}
        </section>
      )}

      {!!claims.length && (
        <section>
          <h2 className="mb-1 font-semibold">Fact Check: Claim → Source → Date → Evidence → Confidence</h2>
          <table className="w-full rounded border bg-white text-left text-xs">
            <thead className="border-b uppercase text-slate-500"><tr><th className="p-2">Claim</th><th>Source</th><th>Date</th><th>Evidence</th><th>Conf.</th><th>Flag</th></tr></thead>
            <tbody>{claims.map((c: any) => (
              <tr key={c._id} className="border-b align-top"><td className="p-2">{c.claim}</td><td className="max-w-40 break-all">{c.source || "—"}</td><td>{c.date}</td><td className="max-w-64">{c.evidence}</td><td>{c.confidence}</td><td><Badge s={c.flag} /></td></tr>
            ))}</tbody>
          </table>
        </section>
      )}

      <section>
        <h2 className="mb-1 font-semibold">Artifact theo từng Agent</h2>
        {others.map((a: any) => (
          <details key={a._id} className="mb-2 rounded border bg-white p-2 text-sm">
            <summary className="cursor-pointer"><b>{a.type}</b> <span className="text-xs text-slate-500">({a.agent}, {new Date(a.createdAt).toLocaleString("vi-VN")})</span></summary>
            <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(a.payload, null, 2)}</pre>
          </details>
        ))}
      </section>

      <section>
        <h2 className="mb-1 font-semibold">Job</h2>
        {jobs.map((j: any) => (
          <details key={j._id} className="mb-1 rounded border bg-white p-2 text-sm">
            <summary className="cursor-pointer"><Badge s={j.status} /> <b>{j.agent}</b> {j.error && <span className="text-red-600">{j.error}</span>}</summary>
            <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap text-xs">{(j.log || []).join("\n")}</pre>
          </details>
        ))}
      </section>
    </div>
  );
}
