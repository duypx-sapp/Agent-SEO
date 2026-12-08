"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PLACEHOLDER_RE } from "@/lib/postAudit";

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
        <button
          disabled={!sel.size}
          className="rounded bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
          onClick={async () => {
            const res = await post({ action: "analyze", urls: [...sel] });
            const j = await res.json().catch(() => ({}));
            setMsg(res.ok ? `Đã giao ${j.queued} URL cho Agent` : j.error || "Lỗi");
            if (res.ok) { setSel(new Set()); r.refresh(); }
          }}
        >
          Phân tích chi tiết {sel.size ? `${sel.size} URL đã chọn` : "(chọn URL bên dưới)"}
        </button>
        <button className="text-xs text-slate-500 underline" onClick={() => setSel(new Set(rows.filter((x) => !busy(x)).map((x) => x.url)))}>chọn tất cả</button>
        {msg && <span className="text-xs text-slate-600">{msg}</span>}
      </div>
      <table className="w-full text-left text-sm">
        <thead className="border-b text-xs uppercase text-slate-500"><tr><th className="p-2" /><th>URL</th><th>Từ khoá chính</th><th>Vị trí</th><th>Hiển thị</th><th>CTR</th><th>Cảnh báo</th><th>Trạng thái</th></tr></thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.url} className="border-b align-top">
              <td className="p-2"><input type="checkbox" disabled={busy(x)} checked={sel.has(x.url)} onChange={() => toggle(x.url)} aria-label={`Chọn ${x.url}`} /></td>
              <td className="max-w-64 break-all py-2">{x.url}</td>
              <td>{x.q}</td>
              <td>{x.position.toFixed(1)}</td>
              <td>{x.impressions}</td>
              <td>{(x.ctr * 100).toFixed(1)}%</td>
              <td className="text-xs">
                {x.conflicts > 0 && <div className="text-red-600">Cannibalization ({x.conflicts})</div>}
                {x.lowCtr && <div className="text-amber-700">CTR thấp (kỳ vọng ~{(x.expectedCtr * 100).toFixed(1)}%)</div>}
              </td>
              <td className="text-xs">{x.state === "running" ? "đang phân tích…" : x.state === "queued" ? "chờ Agent" : x.state === "done" ? "đã có kế hoạch" : "—"}</td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={8} className="p-4 text-center text-slate-400">Chưa có URL nào ở vị trí 4–15 với hiển thị đủ cao. Hãy nhập dữ liệu GSC.</td></tr>}
        </tbody>
      </table>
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
    <div className="rounded border bg-slate-50 p-2 text-sm">
      <div className="text-xs text-slate-600">Chèn sau phần của heading “<b>{afterHeading}</b>” → mục mới: <b>{heading || "(không tên)"}</b></div>
      <textarea
        value={val}
        onChange={(e) => setVal(e.target.value)}
        readOnly={!editable}
        rows={Math.min(18, Math.max(6, val.split("\n").length + 1))}
        className="mt-1 w-full rounded border bg-white p-2 font-mono text-xs"
        aria-label={`Nội dung HTML cho ${heading || afterHeading}`}
      />
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
        {left > 0 ? <span className="font-medium text-red-600">Còn {left} chỗ [CHÈN DỮ LIỆU THỰC TẾ] — phải điền hoặc xoá trước khi duyệt</span> : <span className="text-green-700">Không còn chỗ trống cần điền</span>}
        {editable && val !== html && (
          <button
            className="rounded bg-slate-700 px-2 py-0.5 text-white"
            onClick={async () => {
              const res = await post({ action: "save_addition", id, index, html: val });
              const j = await res.json().catch(() => ({}));
              if (res.ok) { setMsg("Đã lưu — cần duyệt lại"); r.refresh(); } else setMsg(j.error || "Lỗi");
            }}
          >
            Lưu chỉnh sửa
          </button>
        )}
        {msg && <span className="text-slate-600">{msg}</span>}
      </div>
    </div>
  );
}
