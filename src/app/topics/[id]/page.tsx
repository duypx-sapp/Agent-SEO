import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { Artifact, Claim, Job, QAReview, Topic } from "@/lib/models";
import { plain } from "@/lib/project";
import { sanitizeHtml } from "@/lib/sanitize";
import { MAX_QA_ROUNDS } from "@/lib/pipeline";
import { ActionButton, AutoRefresh, Badge, CategoryPicker } from "@/components/ui";

export const dynamic = "force-dynamic";

const STEPS: [string, string][] = [
  ["research", "Research"], ["competitor", "Competitor"], ["content_gap", "Content Gap"],
  ["fact_check", "Fact Check"], ["writer", "Writer"], ["seo_qa", "SEO QA"], ["enrich", "Audit Post (làm giàu)"],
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
  const enrichment: any = [...artifacts].reverse().find((a: any) => a.type === "enrichment")?.payload;
  const stageIdx = STEPS.findIndex(([k]) => k === t.stage);

  return (
    <div className="space-y-6">
      <AutoRefresh />
      <div>
        <h1 className="text-xl font-bold">{t.keyword}</h1>
        <div className="mt-2"><CategoryPicker topicId={id} value={t.category} /></div>
        <div className="mt-1 flex items-center gap-2 text-sm"><Badge s={t.status} /><span>giai đoạn: <b>{t.stage}</b></span><span>vòng QA: {t.qaRound}/{MAX_QA_ROUNDS}</span>{t.publishedUrl && <a className="text-primary underline" href={t.publishedUrl}>{t.publishedUrl}</a>}</div>
      </div>

      <div className="flex flex-wrap gap-2">
        {STEPS.map(([k, label], i) => (
          <div key={k} className={`rounded border px-3 py-2 text-sm ${i < stageIdx || t.stage === "ready_to_publish" || t.stage === "published" ? "bg-green-50" : i === stageIdx ? "border-primary bg-accent" : "bg-card"}`}>
            {label}
            <div className="mt-1"><ActionButton variant="secondary" className="h-6 px-2 text-xs" url={`/api/topics/${id}/action`} body={{ action: "run", agent: k }}>chạy lại</ActionButton></div>
          </div>
        ))}
      </div>

      {(t.status === "needs_human" || t.status === "failed") && (() => {
        const last = jobs[0];
        const jobProblem = last && (last.status === "needs_human" || last.status === "failed");
        const stepKey = last.agent === "post_audit" ? "enrich" : last.agent;
        const canRerun = jobProblem && STEPS.some(([k]) => k === stepKey);
        return (
          <div className="rounded border border-orange-300 bg-orange-50 p-3 text-sm">
            {jobProblem ? (
              <>
                <b>Bước “{last.agent}” {last.status === "failed" ? "bị lỗi" : "đang chờ bạn thao tác"}:</b> {last.error || "không rõ lý do"}.
                <p className="mt-1 text-xs text-muted-foreground">
                  “Cần thao tác tay / đăng nhập / captcha” thường do worker chạy chế độ Playwright. Dùng <code>npm run worker:chrome</code> + <code>claude --chrome</code> → <code>/seo-worker</code>, rồi chạy lại bước này.
                </p>
                {canRerun && <div className="mt-2 flex flex-wrap items-center gap-2"><ActionButton url={`/api/topics/${id}/action`} body={{ action: "run", agent: stepKey }}>Chạy lại bước {stepKey}</ActionButton>{stepKey === "enrich" && <ActionButton className="!bg-slate-600" url={`/api/topics/${id}/action`} body={{ action: "skip_enrich" }} confirm="Bỏ qua làm giàu và dùng bản đã được SEO QA duyệt lượt 1?">Bỏ qua làm giàu</ActionButton>}</div>}
              </>
            ) : (
              <>
                SEO QA đã reject {MAX_QA_ROUNDS} vòng. Xem lý do bên dưới, sửa Brand Knowledge/yêu cầu nếu cần rồi{" "}
                <ActionButton url={`/api/topics/${id}/action`} body={{ action: "resume" }}>cho Writer viết lại</ActionButton>
              </>
            )}
          </div>
        );
      })()}
      {t.stage === "ready_to_publish" && (
        <div className="rounded border border-green-300 bg-green-50 p-3 text-sm">
          SEO QA đã duyệt. {t.category ? <ActionButton url={`/api/topics/${id}/action`} body={{ action: "publish" }} confirm="Đăng bài lên WordPress ngay?">Đăng lên WordPress</ActionButton> : <b className="text-destructive">Chọn danh mục blog ở đầu trang trước khi đăng.</b>}
        </div>
      )}

      {enrichment && (
        <section className="rounded-xl border bg-card p-3 shadow-sm text-sm">
          <h2 className="mb-1 font-semibold">Làm giàu (Audit Post)</h2>
          <p className="text-xs text-muted-foreground">
            {enrichment.stats?.wordsBefore} → <b>{enrichment.stats?.wordsAfter}</b> từ · {enrichment.stats?.h2} H2 · {enrichment.stats?.tables} bảng · {enrichment.stats?.internalLinks} link nội bộ · {enrichment.stats?.externalLinks} link nguồn · {enrichment.sources?.length ?? 0} nguồn · công cụ nghiên cứu: {enrichment.engine || "—"}
          </p>
          {!!enrichment.warnings?.length && <ul className="mt-2 list-disc rounded bg-amber-50 p-2 pl-6 text-xs text-amber-800">{enrichment.warnings.map((w: string, i: number) => <li key={i}>{w}</li>)}</ul>}
          {!!enrichment.needsHuman?.length && <div className="mt-2 text-xs"><b>Cần đội SAPP bổ sung:</b><ul className="list-disc pl-6">{enrichment.needsHuman.map((w: string, i: number) => <li key={i}>{w}</li>)}</ul></div>}
          <details className="mt-2 text-xs"><summary className="cursor-pointer">Bản đồ intent ({enrichment.intents?.length ?? 0}) và nguồn đã dùng ({enrichment.sources?.length ?? 0})</summary>
            <ul className="mt-1 list-disc pl-6">{(enrichment.intents || []).map((x: any, i: number) => <li key={i}>[{x.type}] {x.intent} — <b>{x.coverage}</b>{x.where ? ` (${x.where})` : ""}</li>)}</ul>
            <ul className="mt-1 list-disc pl-6">{(enrichment.sources || []).map((s: any) => <li key={s.id}>{s.id}: <a className="text-primary underline" href={s.url}>{s.title || s.url}</a> · {s.publisher} · {s.date} · {s.type} · <b>{s.status}</b></li>)}</ul>
          </details>
        </section>
      )}
      {draft && (
        <section>
          <h2 className="mb-1 font-semibold">Bản nháp mới nhất ({draft.payload.wordCount} từ)</h2>
          <div className="rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-xs text-muted-foreground">Title: {draft.payload.title} · Meta: {draft.payload.metaDescription}</p>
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
            <div key={r._id} className="mb-2 rounded-xl border bg-card p-3 shadow-sm text-sm">
              <Badge s={r.verdict} /> vòng {r.round + 1}
              <ul className="mt-1 list-disc pl-5 text-foreground/80">{r.issues.map((x: string, i: number) => <li key={i}>{x}</li>)}</ul>
            </div>
          ))}
        </section>
      )}

      {!!claims.length && (
        <section>
          <h2 className="mb-1 font-semibold">Fact Check: Claim → Source → Date → Evidence → Confidence</h2>
          <table className="w-full rounded-lg border bg-card text-left text-xs">
            <thead className="border-b uppercase text-muted-foreground"><tr><th className="p-2">Claim</th><th>Source</th><th>Date</th><th>Evidence</th><th>Conf.</th><th>Flag</th></tr></thead>
            <tbody>{claims.map((c: any) => (
              <tr key={c._id} className="border-b align-top"><td className="p-2">{c.claim}</td><td className="max-w-40 break-all">{c.source || "—"}</td><td>{c.date}</td><td className="max-w-64">{c.evidence}</td><td>{c.confidence}</td><td><Badge s={c.flag} /></td></tr>
            ))}</tbody>
          </table>
        </section>
      )}

      <section>
        <h2 className="mb-1 font-semibold">Artifact theo từng Agent</h2>
        {others.map((a: any) => (
          <details key={a._id} className="mb-2 rounded-xl border bg-card p-2 shadow-sm text-sm">
            <summary className="cursor-pointer"><b>{a.type}</b> <span className="text-xs text-muted-foreground">({a.agent}, {new Date(a.createdAt).toLocaleString("vi-VN")})</span></summary>
            <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(a.payload, null, 2)}</pre>
          </details>
        ))}
      </section>

      <section>
        <h2 className="mb-1 font-semibold">Job</h2>
        {jobs.map((j: any) => (
          <details key={j._id} className="mb-1 rounded-xl border bg-card p-2 shadow-sm text-sm">
            <summary className="cursor-pointer"><Badge s={j.status} /> <b>{j.agent}</b> {j.error && <span className="text-destructive">{j.error}</span>}</summary>
            <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap text-xs">{(j.log || []).join("\n")}</pre>
          </details>
        ))}
      </section>
    </div>
  );
}
