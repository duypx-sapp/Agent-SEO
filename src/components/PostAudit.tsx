"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PLACEHOLDER_RE } from "@/lib/postAudit";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const post = (body: unknown) => fetch("/api/post-audit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export type CandidateRow = {
  url: string; q: string; position: number; impressions: number; ctr: number; expectedCtr: number;
  lowCtr: boolean; conflicts: number; state: "running" | "queued" | "done" | "";
};

/** Bảng Top URL tiềm năng (Bước 1): chọn URL rồi phân tích sâu — hỏi "triển khai URL nào" như mục lưu ý của prompt 9.3. */
export function CandidateTable({ rows }: { rows: CandidateRow[] }) {
  const r = useRouter();
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState("");
  const toggle = (u: string) => setSel((s) => { const n = new Set(s); n.has(u) ? n.delete(u) : n.add(u); return n; });
  const busy = (x: CandidateRow) => x.state === "running" || x.state === "queued";
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          disabled={!sel.size}
          onClick={async () => {
            const res = await post({ action: "analyze", urls: [...sel] });
            const j = await res.json().catch(() => ({}));
            setMsg(res.ok ? `Đã giao ${j.queued} URL cho Agent` : j.error || "Lỗi");
            if (res.ok) { setSel(new Set()); r.refresh(); }
          }}
        >
          Phân tích chi tiết {sel.size ? `${sel.size} URL đã chọn` : "(chọn URL bên dưới)"}
        </Button>
        <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => setSel(new Set(rows.filter((x) => !busy(x)).map((x) => x.url)))}>chọn tất cả</Button>
        {msg && <span className="text-xs text-muted-foreground">{msg}</span>}
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent"><TableHead className="w-8" /><TableHead>URL</TableHead><TableHead>Từ khoá chính</TableHead><TableHead>Vị trí</TableHead><TableHead>Hiển thị</TableHead><TableHead>CTR</TableHead><TableHead>Cảnh báo</TableHead><TableHead>Trạng thái</TableHead></TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((x) => (
              <TableRow key={x.url}>
                <TableCell><Checkbox disabled={busy(x)} checked={sel.has(x.url)} onCheckedChange={() => toggle(x.url)} aria-label={`Chọn ${x.url}`} /></TableCell>
                <TableCell className="max-w-64 break-all">{x.url}</TableCell>
                <TableCell>{x.q}</TableCell>
                <TableCell>{x.position.toFixed(1)}</TableCell>
                <TableCell>{x.impressions}</TableCell>
                <TableCell>{(x.ctr * 100).toFixed(1)}%</TableCell>
                <TableCell className="text-xs">
                  {x.conflicts > 0 && <div className="text-destructive">Cannibalization ({x.conflicts})</div>}
                  {x.lowCtr && <div className="text-amber-700">CTR thấp (kỳ vọng ~{(x.expectedCtr * 100).toFixed(1)}%)</div>}
                </TableCell>
                <TableCell className="text-xs">{x.state === "running" ? "đang phân tích…" : x.state === "queued" ? "chờ Agent" : x.state === "done" ? "đã có kế hoạch" : "—"}</TableCell>
              </TableRow>
            ))}
            {!rows.length && <TableRow><TableCell colSpan={8} className="p-6 text-center text-muted-foreground">Chưa có URL nào ở vị trí 4–15 với hiển thị đủ cao. Hãy nhập dữ liệu GSC.</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

/** Một mục nội dung bổ sung: xem trước, sửa, điền thay các thẻ [CHÈN DỮ LIỆU THỰC TẾ: …] rồi lưu. */
export function AdditionEditor({ id, index, afterHeading, heading, html, editable }: { id: string; index: number; afterHeading: string; heading: string; html: string; editable: boolean }) {
  const r = useRouter();
  const [val, setVal] = useState(html);
  const [msg, setMsg] = useState("");
  const left = (val.match(PLACEHOLDER_RE) ?? []).length;
  return (
    <div className="rounded-md border bg-muted/40 p-2 text-sm">
      <div className="text-xs text-slate-600">Chèn sau phần của heading “<b>{afterHeading}</b>” → mục mới: <b>{heading || "(không tên)"}</b></div>
      <Textarea
        value={val}
        onChange={(e) => setVal(e.target.value)}
        readOnly={!editable}
        rows={Math.min(18, Math.max(6, val.split("\n").length + 1))}
        className="mt-1 bg-card font-mono text-xs"
        aria-label={`Nội dung HTML cho ${heading || afterHeading}`}
      />
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
        {left > 0 ? <span className="font-medium text-red-600">Còn {left} chỗ [CHÈN DỮ LIỆU THỰC TẾ] — phải điền hoặc xoá trước khi duyệt</span> : <span className="text-green-700">Không còn chỗ trống cần điền</span>}
        {editable && val !== html && (
          <Button
            size="sm"
            variant="secondary"
            className="h-6 px-2 text-xs"
            onClick={async () => {
              const res = await post({ action: "save_addition", id, index, html: val });
              const j = await res.json().catch(() => ({}));
              if (res.ok) { setMsg("Đã lưu — cần duyệt lại"); r.refresh(); } else setMsg(j.error || "Lỗi");
            }}
          >
            Lưu chỉnh sửa
          </Button>
        )}
        {msg && <span className="text-slate-600">{msg}</span>}
      </div>
    </div>
  );
}
