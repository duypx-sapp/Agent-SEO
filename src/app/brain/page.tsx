import Link from "next/link";
import { listBrains, loadBrain, verifyBrain } from "@/lib/brain";

export const dynamic = "force-dynamic";

const TOPIC_VN: Record<string, string> = { pricing: "Học phí", duration: "Thời lượng", exam: "Thi", requirements: "Điều kiện", outcomes: "Kết quả/nghề", curriculum: "Chương trình", faculty: "Giảng viên", policy: "Chính sách", positioning: "Định vị", other: "Khác" };

export default async function BrainPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const all = listBrains();
  const cur = p && all.includes(p) ? p : all[0];
  const brain = cur ? loadBrain(cur) : null;
  const v = brain ? verifyBrain(brain) : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold">Brain map sản phẩm</h1>
        <p className="text-sm text-muted-foreground">Bản đồ tri thức có cấu trúc dựng từ Knowledge nội bộ. Mỗi dữ kiện kèm trích dẫn nguyên văn và được máy kiểm tra lại với file nguồn. Agent đọc “thẻ” gọn từ đây theo vai trò (Research, Writer, SEO QA, tạo ảnh…).</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {all.map((k) => {
          const b = loadBrain(k);
          return <Link key={k} href={`/brain?p=${k}`} className={`rounded border px-3 py-1.5 text-sm ${k === cur ? "border-primary bg-accent font-semibold" : "bg-card"}`}>{b?.label ?? k}</Link>;
        })}
        {!all.length && <span className="text-sm text-muted-foreground">Chưa có brain map nào trong knowledge/_brain/</span>}
      </div>

      {brain && v && (
        <>
          <div className={`rounded border p-3 text-sm ${v.ok ? "border-green-300 bg-green-50" : "border-red-300 bg-red-50"}`}>
            {v.ok ? "✔" : "✖"} Kiểm chứng: <b>{v.stats.quotesOk}/{v.stats.quotes}</b> trích dẫn khớp nguyên văn · {v.stats.facts} dữ kiện · {v.stats.entities} thực thể · {v.stats.intents} intent
            {!!v.errors.length && <ul className="mt-1 list-disc pl-5 text-xs text-red-700">{v.errors.slice(0, 10).map((e, i) => <li key={i}>{e}</li>)}</ul>}
            {!!v.warnings.length && <ul className="mt-1 list-disc pl-5 text-xs text-amber-800">{v.warnings.map((e, i) => <li key={i}>{e}</li>)}</ul>}
          </div>

          <section className="rounded-xl border bg-card p-4 shadow-sm text-sm">
            <h2 className="mb-1 font-semibold">{brain.label}</h2>
            <p>{brain.identity.oneLiner || brain.identity.whatItIs}</p>
            {brain.identity.awardingBody && <p className="text-xs text-muted-foreground">Đơn vị cấp: {brain.identity.awardingBody}</p>}
            {!!brain.identity.audience.length && <p className="text-xs text-muted-foreground">Dành cho: {brain.identity.audience.join(" · ")}</p>}
            {!!brain.identity.notFor.length && <p className="text-xs text-muted-foreground">Không dành cho: {brain.identity.notFor.join(" · ")}</p>}
            {brain.messaging.positioning && <p className="mt-1 text-xs"><b>Định vị:</b> {brain.messaging.positioning}</p>}
          </section>

          <section className="rounded-xl border bg-card p-4 shadow-sm">
            <h2 className="mb-2 font-semibold">Dữ kiện nội bộ ({brain.facts.length})</h2>
            <table className="w-full text-left text-xs">
              <thead className="border-b uppercase text-muted-foreground"><tr><th className="p-1">ID</th><th>Mục</th><th>Dữ kiện</th><th>Nguồn</th></tr></thead>
              <tbody>
                {brain.facts.map((f) => (
                  <tr key={f.id} className="border-b align-top">
                    <td className="p-1">{f.id}</td>
                    <td>{TOPIC_VN[f.topic] ?? f.topic}</td>
                    <td>{f.statement}{f.status === "needs_confirm" && <span className="ml-1 rounded bg-amber-100 px-1 text-amber-800">cần xác nhận</span>}
                      <details><summary className="cursor-pointer text-muted-foreground">trích dẫn</summary><span className="text-muted-foreground">“{f.quote}”</span></details></td>
                    <td className="break-all text-muted-foreground">{f.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-xl border bg-card p-4 shadow-sm text-sm">
              <h2 className="mb-1 font-semibold">Intent người dùng ({brain.intents.length})</h2>
              <ul className="list-disc pl-5 text-xs">{brain.intents.map((i, k) => <li key={k}>[{i.type}{i.funnel ? `/${i.funnel}` : ""}] {i.intent}</li>)}</ul>
            </section>
            <section className="rounded-xl border bg-card p-4 shadow-sm text-sm">
              <h2 className="mb-1 font-semibold">So sánh</h2>
              {brain.comparisons.length ? <ul className="list-disc pl-5 text-xs">{brain.comparisons.map((c, k) => <li key={k}><b>vs {c.vs}</b>: {c.stance}</li>)}</ul> : <p className="text-xs text-muted-foreground">Chưa có</p>}
              <h2 className="mb-1 mt-3 font-semibold">Thực thể ({brain.entities.length})</h2>
              <p className="text-xs">{brain.entities.map((e) => e.name).join(" · ")}</p>
            </section>
            <section className="rounded-xl border bg-card p-4 shadow-sm text-sm">
              <h2 className="mb-1 font-semibold">Giọng văn và tuân thủ</h2>
              <p className="text-xs"><b>Nên:</b> {brain.voice.do.join("; ") || "—"}</p>
              <p className="text-xs"><b>Không nên:</b> {brain.voice.dont.join("; ") || "—"}</p>
              <p className="mt-1 text-xs"><b className="text-red-700">Không được nói:</b> {brain.compliance.mustNotSay.join("; ") || "—"}</p>
              <p className="text-xs"><b>Phải nói/disclaimer:</b> {[...brain.compliance.mustSay, ...brain.compliance.disclaimers].join("; ") || "—"}</p>
            </section>
            <section className="rounded-xl border bg-card p-4 shadow-sm text-sm">
              <h2 className="mb-1 font-semibold">Nhận diện hình ảnh (cho tạo ảnh)</h2>
              {brain.visual.palette.length || brain.visual.style ? (
                <>
                  <div className="flex flex-wrap gap-2">{brain.visual.palette.map((c, k) => <span key={k} className="flex items-center gap-1 text-xs"><span className="inline-block h-4 w-4 rounded border" style={{ background: c.hex }} />{c.name} {c.hex}</span>)}</div>
                  <p className="mt-1 text-xs">{brain.visual.style}</p>
                  {!!brain.visual.avoid.length && <p className="text-xs"><b>Tránh:</b> {brain.visual.avoid.join("; ")}</p>}
                </>
              ) : <p className="text-xs text-amber-700">Chưa có nhận diện hình ảnh trong Knowledge, nên ảnh sẽ được suy từ tone và đối tượng.</p>}
            </section>
          </div>

          {!!brain.gaps.length && (
            <section className="rounded border border-amber-300 bg-amber-50 p-4 text-sm">
              <h2 className="mb-1 font-semibold">Khoảng trống Knowledge (cần bổ sung)</h2>
              <ul className="list-disc pl-5 text-xs">{brain.gaps.map((g, i) => <li key={i}>{g}</li>)}</ul>
            </section>
          )}

          <details className="rounded-xl border bg-card p-4 shadow-sm text-sm">
            <summary className="cursor-pointer font-semibold">Chỉ mục tài liệu nguồn ({brain.docIndex.length})</summary>
            <ul className="mt-2 list-disc pl-5 text-xs">{brain.docIndex.map((d, i) => <li key={i}><span className="break-all">{d.file}</span> — {d.docType}: {d.covers.join(", ")} {d.useFor.length ? `(dùng cho: ${d.useFor.join(", ")})` : ""}</li>)}</ul>
          </details>
        </>
      )}
    </div>
  );
}
