import Link from "next/link";
import { ChangeLog, Job, LinkProposal, PageDoc, PostAudit } from "@/lib/models";
import { getProject, plain } from "@/lib/project";
import { selectCandidates, sameUrl } from "@/lib/postAudit";
import { CATEGORIES, categoryOf, inCategory } from "@/lib/categories";
import { ActionButton, AutoRefresh, Badge, CsvImport } from "@/components/ui";
import { AdditionEditor, CandidateTable, type CandidateRow } from "@/components/PostAudit";
import { SyncPanel } from "@/components/SyncPanel";

export const dynamic = "force-dynamic";

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

export default async function PostAuditPage({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const { cat } = await searchParams;
  const catKey = categoryOf(cat) ? String(cat) : ""; // lọc bảng URL theo chuyên mục blog
  const project = await getProject();
  const [pages, docs, jobs, changes] = plain(
    await Promise.all([
      PageDoc.find({ projectId: project._id }).lean(),
      PostAudit.find({ projectId: project._id }).sort({ createdAt: -1 }).limit(40).lean(),
      Job.find({ agent: "post_audit", status: { $in: ["queued", "running"] } }).lean(),
      ChangeLog.find({ kind: "post_audit" }).sort({ createdAt: -1 }).limit(20).lean(),
    ])
  ) as any[];
  const minImpr = Number(process.env.POST_AUDIT_MIN_IMPRESSIONS ?? 50) || 50;
  // chọn trên toàn bộ trang (để phát hiện cannibalization chéo chuyên mục) rồi mới lọc theo chuyên mục
  const cands = selectCandidates(pages.map((p: any) => ({ url: p.url, title: p.title, queries: p.queries || [] })), { minImpressions: minImpr, max: 1000 }).filter((c) => inCategory(c.url, catKey)).slice(0, 10);
  const rows: CandidateRow[] = cands.map((c) => {
    const job = jobs.find((j: any) => j.input?.url && sameUrl(j.input.url, c.url));
    return {
      url: c.url, q: c.main.q, position: c.main.position, impressions: c.main.impressions, ctr: c.main.ctr, expectedCtr: c.expectedCtr,
      lowCtr: c.lowCtr, conflicts: c.conflicts.length,
      state: job ? (job.status === "running" ? "running" : "queued") : docs.some((d: any) => sameUrl(d.url, c.url)) ? "done" : "",
    };
  });
  const batches = docs.map((d: any) => d.linkBatch).filter(Boolean);
  const links: any[] = batches.length ? plain(await LinkProposal.find({ batch: { $in: batches } }).lean()) : [];
  const approved = docs.filter((d: any) => d.status === "approved").length;

  return (
    <div className="space-y-6">
      <AutoRefresh ms={6000} />
      <div>
        <h1 className="text-xl font-bold">Audit Post Agent</h1>
        <p className="text-sm text-muted-foreground">Tìm cơ hội tăng trưởng từ bài đã đăng ở Top 4–15: đối chiếu GSC với SERP Top 10 và search intent → đề xuất Title, nội dung bổ sung, internal link → bạn duyệt → Agent cập nhật bài qua WordPress. Lặp lại mỗi tuần.</p>
      </div>

      <section className="rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">1. Dữ liệu Google Search Console (3 tháng gần nhất)</h2>
        <p className="mb-2 text-xs text-muted-foreground">Dùng chung dữ liệu với Audit Internal Link: nhập CSV (Trang, Truy vấn, Số lần nhấp, Số lần hiển thị, CTR, Vị trí). Nhập lại mỗi tuần để có thứ hạng mới.</p>
        <div className="mb-3"><SyncPanel projectId={project._id} /></div>
        <p className="mb-1 text-xs text-muted-foreground">Hoặc nhập CSV thủ công:</p>
        <CsvImport />
      </section>

      <section className="rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="mb-1 font-semibold">2. Top {rows.length} URL tiềm năng (Striking Distance: vị trí 4–15, hiển thị ≥ {minImpr})</h2>
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted-foreground">Chuyên mục:</span>
          {[{ key: "", label: "Tất cả" }, ...CATEGORIES].map((c) => (
            <Link key={c.key || "all"} href={c.key ? `/post-audit?cat=${c.key}` : "/post-audit"} className={`rounded border px-2 py-0.5 ${c.key === catKey ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}>{c.label}</Link>
          ))}
        </div>
        <p className="mb-2 text-xs text-muted-foreground">Chọn URL muốn phân tích chi tiết. Mỗi URL Agent đọc bài, SERP, 3 đối thủ đầu rồi viết kế hoạch (mất vài phút/URL, cần phiên Chrome đang chạy).</p>
        <CandidateTable rows={rows} />
      </section>

      <section className="rounded-xl border bg-card p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="font-semibold">3. Kế hoạch tối ưu chờ duyệt</h2>
          <ActionButton className="!bg-green-700" url="/api/post-audit" body={{ action: "apply" }} confirm={`Cập nhật trực tiếp ${approved} bài đã duyệt trên WordPress (chèn nội dung + SEO title)?`}>
            4. Thực hiện {approved} kế hoạch đã duyệt
          </ActionButton>
          <span className="text-xs text-muted-foreground">Link nội bộ kèm theo được duyệt và thực hiện ở trang <Link className="text-primary underline" href="/audit">Audit Internal Link</Link>.</span>
        </div>
        {!docs.length && <p className="p-4 text-center text-sm text-muted-foreground">Chưa có kế hoạch nào. Chọn URL ở bước 2.</p>}
        <div className="space-y-3">
          {docs.map((d: any, i: number) => {
            const editable = ["proposed", "approved", "rejected", "failed"].includes(d.status);
            const mine = links.filter((l) => l.batch === d.linkBatch);
            return (
              <details key={d._id} className="rounded border p-3" open={i === 0 && d.status === "proposed"}>
                <summary className="cursor-pointer text-sm">
                  <b>{i + 1}. {d.url}</b> <Badge s={d.status} />
                  <span className="ml-2 text-xs text-muted-foreground">“{d.main?.q}” vị trí {d.main?.position?.toFixed?.(1)} · {d.main?.impressions} hiển thị</span>
                </summary>
                <div className="mt-3 space-y-3 text-sm">
                  {d.error && <p className="rounded bg-red-50 p-2 text-xs text-red-700">{d.error}</p>}
                  {!!d.warnings?.length && <ul className="list-disc rounded bg-amber-50 p-2 pl-6 text-xs text-amber-800">{d.warnings.map((w: string, k: number) => <li key={k}>{w}</li>)}</ul>}

                  <div>
                    <b>Dữ liệu GSC nổi bật:</b> “{d.main?.q}” ({d.main?.position?.toFixed?.(1)} – {d.main?.impressions} – {pct(d.main?.ctr ?? 0)}){d.report?.lowCtr && <span className="text-amber-700"> · CTR thấp hơn kỳ vọng ~{pct(d.report.expectedCtr)}</span>}
                    {!!d.secondary?.length && <div className="text-xs text-muted-foreground">Cụm phụ tiềm năng: {d.secondary.map((s: any) => `${s.q} (${s.position?.toFixed?.(1)} · ${s.impressions})`).join(" | ")}</div>}
                    {!!d.report?.missingQueries?.length && <div className="text-xs text-muted-foreground">Chưa có trong bài: {d.report.missingQueries.join(", ")}</div>}
                  </div>

                  <div>
                    <b>Cảnh báo Cannibalization:</b>{" "}
                    {d.conflicts?.length ? (
                      <ul className="list-disc pl-6 text-xs">
                        {d.conflicts.map((c: any, k: number) => (
                          <li key={k}>“{c.query}”: {c.urls.map((u: any) => `${u.url} (#${u.position?.toFixed?.(0)})`).join(" vs ")} → giữ <b>{c.primary}</b>{c.action ? ` · xử lý: ${c.action}` : ""}{c.note ? ` — ${c.note}` : ""}</li>
                        ))}
                      </ul>
                    ) : "Không"}
                  </div>

                  <div>
                    <b>Phân tích Intent &amp; Content Gap:</b> {d.report?.searchIntent?.kind} — {d.report?.searchIntent?.summary}
                    <p className="mt-1 text-xs">{d.report?.intentGap}</p>
                    {!!d.report?.contentGaps?.length && <ul className="list-disc pl-6 text-xs">{d.report.contentGaps.map((g: string, k: number) => <li key={k}>{g}</li>)}</ul>}
                    {!!d.report?.eeatAio?.length && <div className="mt-1 text-xs"><b>E-E-A-T &amp; AI Overview:</b><ul className="list-disc pl-6">{d.report.eeatAio.map((g: string, k: number) => <li key={k}>{g}</li>)}</ul></div>}
                  </div>

                  <div>
                    <b>Kế hoạch cập nhật nội dung:</b>
                    {d.title?.needed ? <p className="text-xs">Title mới (SEO title): “<b>{d.title.proposal}</b>” — hiện tại “{d.title.current}”. {d.title.reason}</p> : <p className="text-xs text-muted-foreground">Không đổi Title.</p>}
                    {!!d.outlineUpdate?.length && <ul className="list-disc pl-6 text-xs">{d.outlineUpdate.map((o: string, k: number) => <li key={k}>{o}</li>)}</ul>}
                    <div className="mt-2 space-y-2">
                      {(d.additions || []).map((a: any, k: number) => (
                        <AdditionEditor key={`${d._id}-${k}-${a.html.length}`} id={d._id} index={k} afterHeading={a.afterHeading} heading={a.heading} html={a.html} editable={editable} />
                      ))}
                    </div>
                  </div>

                  <div>
                    <b>Kế hoạch Internal Link:</b>{" "}
                    {mine.length ? (
                      <ul className="list-disc pl-6 text-xs">{mine.map((l) => <li key={l._id}><Badge s={l.status} /> nguồn {l.sourceUrl} · anchor “{l.anchor}” → {l.targetUrl}<div className="text-muted-foreground">“{l.context}”</div></li>)}</ul>
                    ) : "Chưa có đề xuất link nào"}
                  </div>

                  {(!!d.checklist?.entities?.length || !!d.checklist?.needsInternalData?.length) && (
                    <div className="text-xs">
                      <b>Checklist E-E-A-T &amp; Semantic:</b>
                      {!!d.checklist.entities?.length && <div>Entity/từ khoá phụ đã lồng ghép: {d.checklist.entities.join(", ")}</div>}
                      {!!d.checklist.needsInternalData?.length && <div>Cần đội nội bộ bổ sung số liệu/ảnh thực tế: <ul className="list-disc pl-6">{d.checklist.needsInternalData.map((n: string, k: number) => <li key={k}>{n}</li>)}</ul></div>}
                    </div>
                  )}

                  {editable && (
                    <div className="flex gap-2">
                      <ActionButton className="!bg-green-600" url="/api/post-audit" body={{ action: "decide", id: d._id, status: "approved" }}>Duyệt kế hoạch</ActionButton>
                      <ActionButton variant="secondary" url="/api/post-audit" body={{ action: "decide", id: d._id, status: "rejected" }}>Từ chối</ActionButton>
                    </div>
                  )}
                </div>
              </details>
            );
          })}
        </div>
      </section>

      <section className="rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Nhật ký thay đổi (có thể khôi phục)</h2>
        <table className="w-full text-left text-sm">
          <thead className="border-b text-xs font-medium text-muted-foreground"><tr><th className="p-2">Thời gian</th><th>URL</th><th>Trạng thái</th><th /></tr></thead>
          <tbody>
            {changes.map((c: any) => (
              <tr key={c._id} className="border-b">
                <td className="p-2">{new Date(c.createdAt).toLocaleString("vi-VN")}</td>
                <td className="max-w-72 break-all">{c.pageUrl}</td>
                <td>{c.rolledBack ? <Badge s="rolled_back" /> : <Badge s="applied" />}</td>
                <td>{!c.rolledBack && <ActionButton className="!bg-purple-700 !text-xs" url="/api/audit" body={{ action: "rollback", changeLogId: c._id }} confirm="Khôi phục nội dung trước khi cập nhật?">Rollback</ActionButton>}</td>
              </tr>
            ))}
            {!changes.length && <tr><td colSpan={4} className="p-4 text-center text-muted-foreground">Chưa có thay đổi nào</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
