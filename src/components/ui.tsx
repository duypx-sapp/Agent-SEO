"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CATEGORIES } from "@/lib/categories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge as UiBadge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export function AutoRefresh({ ms = 4000 }: { ms?: number }) {
  const r = useRouter();
  useEffect(() => {
    const t = setInterval(() => r.refresh(), ms);
    return () => clearInterval(t);
  }, [r, ms]);
  return null;
}

export function ActionButton({
  url, body, children, className = "", confirm: ask, onDone, variant,
}: { url: string; body: unknown; children: ReactNode; className?: string; confirm?: string; onDone?: () => void; variant?: "default" | "secondary" | "outline" | "destructive" }) {
  const r = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <span>
      <Button
        disabled={busy}
        size="sm"
        variant={variant}
        className={className}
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
      </Button>
      {err && <span className="ml-2 text-xs text-destructive">{err}</span>}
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
      <Input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="Từ khoá, ví dụ: học phí CFA" className="w-72" />
      <Select value={category} onChange={(e) => { setCategory(e.target.value); setErr(""); }} required aria-label="Danh mục blog">
        <option value="">Chọn danh mục blog… (bắt buộc)</option>
        {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
      </Select>
      <Label className="flex items-center gap-2 font-normal text-muted-foreground">
        <Checkbox checked={auto} onCheckedChange={(v) => setAuto(v === true)} /> tự chạy cả pipeline
      </Label>
      <Button disabled={!category || !kw.trim()}>Bắt đầu Research</Button>
      {err && <span className="text-xs text-destructive">{err}</span>}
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
      <Select
        value={value || ""}
        className={cn("h-8 px-2", !value && "border-destructive bg-destructive/10")}
        onChange={async (e) => {
          const res = await fetch(`/api/topics/${topicId}/action`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "set_category", category: e.target.value }) });
          const j = await res.json().catch(() => ({}));
          if (!res.ok) setErr(j.error || "Lỗi"); else { setErr(""); r.refresh(); }
        }}
      >
        <option value="" disabled>Chưa chọn</option>
        {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
      </Select>
      {err && <span className="text-xs text-destructive">{err}</span>}
    </span>
  );
}

export function SettingsForm({ p }: { p: any }) {
  const r = useRouter();
  const [v, setV] = useState(p);
  const [saved, setSaved] = useState(false);
  const f = (k: string, label: string, rows = 0) => (
    <div className="space-y-2">
      <Label>{label}</Label>
      {rows ? (
        <Textarea rows={rows} value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
      ) : (
        <Input value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
      )}
    </div>
  );
  return (
    <form
      className="max-w-2xl space-y-4"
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
      <Button>Lưu</Button>
      {saved && <span className="ml-2 text-sm text-emerald-600">Đã lưu</span>}
    </form>
  );
}

export function CsvImport() {
  const r = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  // Chọn file xong phải bấm "Quét file" mới nhập: tránh nhập nhầm file và cho người dùng chủ động.
  const scan = async () => {
    if (!file) return;
    setBusy(true);
    setMsg("Đang quét file…");
    try {
      const csv = await file.text();
      const res = await fetch("/api/audit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "import", csv }) });
      const j = await res.json().catch(() => ({}));
      setMsg(res.ok ? `Đã quét ${j.rows} dòng / ${j.pages} URL. Xem bảng URL tiềm năng bên dưới.` : j.error || "Lỗi khi quét file");
      if (res.ok) r.refresh();
    } catch (e: any) {
      setMsg("Lỗi: " + (e?.message || "không đọc được file"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <Input type="file" accept=".csv,text/csv" className="h-9 w-auto cursor-pointer" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setMsg(""); }} />
        <Button type="button" disabled={!file || busy} onClick={scan}>
          {busy ? "Đang quét…" : "Quét file"}
        </Button>
      </div>
      {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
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
      <div className="mb-3 flex gap-2">
        <Button size="sm" onClick={() => decide("approved", sel.size ? [...sel] : pending.map((x) => x._id))}>
          Phê duyệt {sel.size ? `(${sel.size} đã chọn)` : `tất cả chờ duyệt (${pending.length})`}
        </Button>
        <Button size="sm" variant="outline" disabled={!sel.size} onClick={() => decide("rejected", [...sel])}>Từ chối đã chọn</Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-8" /><TableHead>URL nguồn</TableHead><TableHead>Anchor Text</TableHead><TableHead>URL đích</TableHead><TableHead>Từ khoá</TableHead><TableHead>Thứ hạng</TableHead><TableHead>Trạng thái</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((x) => (
              <TableRow key={x._id}>
                <TableCell>
                  <Checkbox checked={sel.has(x._id)} onCheckedChange={() => toggle(x._id)} disabled={!["proposed", "approved", "rejected", "failed"].includes(x.status)} />
                </TableCell>
                <TableCell className="max-w-48 break-all">{x.sourceUrl}</TableCell>
                <TableCell className="font-medium">{x.anchor}</TableCell>
                <TableCell className="max-w-48 break-all">{x.targetUrl}</TableCell>
                <TableCell>{x.keyword}</TableCell>
                <TableCell>{x.position}</TableCell>
                <TableCell><Badge s={x.status} />{x.error && <div className="mt-1 max-w-56 text-xs text-muted-foreground">{x.error}</div>}</TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={7} className="p-6 text-center text-muted-foreground">Chưa có đề xuất</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

const TONE = {
  gray: "border-transparent bg-secondary text-secondary-foreground",
  blue: "border-transparent bg-blue-100 text-blue-700",
  green: "border-transparent bg-emerald-100 text-emerald-700",
  amber: "border-transparent bg-amber-100 text-amber-800",
  red: "border-transparent bg-red-100 text-red-700",
  orange: "border-transparent bg-orange-100 text-orange-700",
  yellow: "border-transparent bg-yellow-100 text-yellow-800",
  purple: "border-transparent bg-purple-100 text-purple-700",
  muted: "border-transparent bg-muted text-muted-foreground",
};
const COLORS: Record<string, string> = {
  idle: TONE.gray, running: TONE.blue, done: TONE.green, queued: TONE.amber, failed: TONE.red, needs_human: TONE.orange,
  proposed: TONE.amber, approved: TONE.green, rejected: TONE.muted, applied: TONE.green, rolled_back: TONE.purple, ok: TONE.green,
  no_source: TONE.red, conflict: TONE.orange, stale: TONE.yellow, approve: TONE.green, reject: TONE.red, scheduled: TONE.gray, collected: TONE.green,
};
export function Badge({ s }: { s: string }) {
  return <UiBadge variant="outline" className={cn("font-medium", COLORS[s] || TONE.gray)}>{s}</UiBadge>;
}

export function KnowledgeImport() {
  const r = useRouter();
  const [msg, setMsg] = useState("");
  return (
    <div className="flex items-center gap-3">
      <Button
        size="sm"
        onClick={async () => {
          setMsg("Đang nạp…");
          const res = await fetch("/api/knowledge", { method: "POST" });
          const j = await res.json();
          setMsg(res.ok ? `+${j.added} mới, ${j.updated} cập nhật, ${j.unchanged} không đổi, ${j.removed} xoá` : j.error);
          r.refresh();
        }}
      >
        Nạp lại từ thư mục knowledge/
      </Button>
      {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
    </div>
  );
}
