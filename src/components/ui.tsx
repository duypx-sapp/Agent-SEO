"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CATEGORIES } from "@/lib/categories";

export function AutoRefresh({ ms = 4000 }: { ms?: number }) {
  const r = useRouter();
  useEffect(() => {
    const t = setInterval(() => r.refresh(), ms);
    return () => clearInterval(t);
  }, [r, ms]);
  return null;
}

export function ActionButton({
  url, body, children, className = "", confirm: ask, onDone,
}: { url: string; body: unknown; children: ReactNode; className?: string; confirm?: string; onDone?: () => void }) {
  const r = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <span>
      <button
        disabled={busy}
        className={`rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 ${className}`}
        onClick={async () => {
          if (ask && !window.confirm(ask)) return;
          setBusy(true); setErr("");
          const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
          const j = await res.json().catch(() => ({}));
          setBusy(false);
          if (!res.ok) setErr(j.error || "Lỗi");
          else { onDone?.(); r.refresh(); }
        }}
      >
        {busy ? "…" : children}
      </button>
      {err && <span className="ml-2 text-xs text-red-600">{err}</span>}
    </span>
  );
}

export function NewTopicForm() {
  const r = useRouter();
  const [kw, setKw] = useState("");
  const [category, setCategory] = useState("");
  const [auto, setAuto] = useState(true);
  const [err, setErr] = useState("");
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!category) return setErr("Chọn danh mục blog trước khi Research");
        const res = await fetch("/api/topics", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ keyword: kw, auto, category }) });
        const j = await res.json();
        if (!res.ok) return setErr(j.error);
        setKw(""); setErr(""); r.push(`/topics/${j.id}`);
      }}
    >
      <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="Từ khoá, ví dụ: học phí CFA" className="w-72 rounded border px-3 py-1.5 text-sm" />
      <select value={category} onChange={(e) => { setCategory(e.target.value); setErr(""); }} required className="rounded border px-3 py-1.5 text-sm" aria-label="Danh mục blog">
        <option value="">Chọn danh mục blog… (bắt buộc)</option>
        {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
      </select>
      <label className="flex items-center gap-1 text-sm text-slate-600">
        <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} /> tự chạy cả pipeline
      </label>
      <button disabled={!category || !kw.trim()} className="rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">Bắt đầu Research</button>
      {err && <span className="text-xs text-red-600">{err}</span>}
    </form>
  );
}

/** Chọn/đổi danh mục blog cho chủ đề (chủ đề cũ chưa có danh mục phải chọn trước khi đăng). */
export function CategoryPicker({ topicId, value }: { topicId: string; value?: string }) {
  const r = useRouter();
  const [err, setErr] = useState("");
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      Danh mục blog:
      <select
        value={value || ""}
        className={`rounded border px-2 py-0.5 text-sm ${value ? "" : "border-red-400 bg-red-50"}`}
        onChange={async (e) => {
          const res = await fetch(`/api/topics/${topicId}/action`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "set_category", category: e.target.value }) });
          const j = await res.json().catch(() => ({}));
          if (!res.ok) setErr(j.error || "Lỗi"); else { setErr(""); r.refresh(); }
        }}
      >
        <option value="" disabled>Chưa chọn</option>
        {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
      </select>
      {err && <span className="text-xs text-red-600">{err}</span>}
    </span>
  );
}

export function SettingsForm({ p }: { p: any }) {
  const r = useRouter();
  const [v, setV] = useState(p);
  const [saved, setSaved] = useState(false);
  const f = (k: string, label: string, rows = 0) => (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      {rows ? (
        <textarea rows={rows} value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="mt-1 w-full rounded border px-3 py-2" />
      ) : (
        <input value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} className="mt-1 w-full rounded border px-3 py-2" />
      )}
    </label>
  );
  return (
    <form
      className="max-w-2xl space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        await fetch("/api/misc", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "settings", ...v }) });
        setSaved(true); r.refresh();
      }}
    >
      {f("name", "Tên dự án")}
      {f("domain", "Domain / URL website")}
      {f("brandKnowledge", "Brand Knowledge (sản phẩm, USP, đối tượng, điều không được nói)", 6)}
      {f("toneOfVoice", "Tone of Voice", 3)}
      {f("seoRequirements", "Yêu cầu SEO (độ dài, cấu trúc, schema, CTA…)", 4)}
      <button className="rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white">Lưu</button>
      {saved && <span className="ml-2 text-sm text-green-600">Đã lưu</span>}
    </form>
  );
}

export function CsvImport() {
  const r = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <div className="space-y-1">
      <input
        type="file"
        accept=".csv,text/csv"
        className="text-sm"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const csv = await file.text();
          const res = await fetch("/api/audit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "import", csv }) });
          const j = await res.json();
          setMsg(res.ok ? `Đã nhập ${j.rows} dòng / ${j.pages} URL` : j.error);
          r.refresh();
        }}
      />
      {msg && <p className="text-xs text-slate-600">{msg}</p>}
    </div>
  );
}

export function ProposalTable({ rows }: { rows: any[] }) {
  const r = useRouter();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const decide = async (status: string, ids: string[]) => {
    await fetch("/api/audit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "decide", status, ids }) });
    setSel(new Set()); r.refresh();
  };
  const pending = rows.filter((x) => x.status === "proposed");
  return (
    <div>
      <div className="mb-2 flex gap-2">
        <button className="rounded bg-green-600 px-3 py-1 text-sm text-white" onClick={() => decide("approved", sel.size ? [...sel] : pending.map((x) => x._id))}>
          Phê duyệt {sel.size ? `(${sel.size} đã chọn)` : `tất cả chờ duyệt (${pending.length})`}
        </button>
        <button className="rounded bg-slate-200 px-3 py-1 text-sm" disabled={!sel.size} onClick={() => decide("rejected", [...sel])}>Từ chối đã chọn</button>
      </div>
      <table className="w-full text-left text-sm">
        <thead className="border-b text-xs uppercase text-slate-500">
          <tr><th className="p-2" /><th>URL nguồn</th><th>Anchor Text</th><th>URL đích</th><th>Từ khoá</th><th>Thứ hạng</th><th>Trạng thái</th></tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x._id} className="border-b align-top">
              <td className="p-2"><input type="checkbox" checked={sel.has(x._id)} onChange={() => toggle(x._id)} disabled={!["proposed", "approved", "rejected"].includes(x.status)} /></td>
              <td className="max-w-48 break-all pr-2">{x.sourceUrl}</td>
              <td className="pr-2 font-medium">{x.anchor}</td>
              <td className="max-w-48 break-all pr-2">{x.targetUrl}</td>
              <td className="pr-2">{x.keyword}</td>
              <td>{x.position}</td>
              <td><Badge s={x.status} /></td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={7} className="p-4 text-center text-slate-400">Chưa có đề xuất</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

const COLORS: Record<string, string> = {
  idle: "bg-slate-100 text-slate-700", running: "bg-blue-100 text-blue-700", done: "bg-green-100 text-green-700",
  queued: "bg-amber-100 text-amber-700", failed: "bg-red-100 text-red-700", needs_human: "bg-orange-100 text-orange-700",
  proposed: "bg-amber-100 text-amber-700", approved: "bg-green-100 text-green-700", rejected: "bg-slate-200 text-slate-600",
  applied: "bg-emerald-100 text-emerald-700", rolled_back: "bg-purple-100 text-purple-700", ok: "bg-green-100 text-green-700",
  no_source: "bg-red-100 text-red-700", conflict: "bg-orange-100 text-orange-700", stale: "bg-yellow-100 text-yellow-700",
  approve: "bg-green-100 text-green-700", reject: "bg-red-100 text-red-700", scheduled: "bg-slate-100 text-slate-700", collected: "bg-green-100 text-green-700",
};
export function Badge({ s }: { s: string }) {
  return <span className={`rounded px-2 py-0.5 text-xs font-medium ${COLORS[s] || "bg-slate-100"}`}>{s}</span>;
}

export function KnowledgeImport() {
  const r = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <div className="flex items-center gap-3">
      <button
        className="rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white"
        onClick={async () => {
          setMsg("Đang nạp…");
          const res = await fetch("/api/knowledge", { method: "POST" });
          const j = await res.json();
          setMsg(res.ok ? `+${j.added} mới, ${j.updated} cập nhật, ${j.unchanged} không đổi, ${j.removed} xoá` : j.error);
          r.refresh();
        }}
      >
        Nạp lại từ thư mục knowledge/
      </button>
      {msg && <span className="text-xs text-slate-600">{msg}</span>}
    </div>
  );
}
