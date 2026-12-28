"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CATEGORIES } from "@/lib/categories";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

/** Nút đồng bộ GSC + GA4 qua Chrome, cho chọn chuyên mục blog (trống = tất cả). */
export function SyncButton() {
  const r = useRouter();
  const [category, setCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <span className="flex flex-wrap items-center gap-2">
      <Select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Chuyên mục cần đồng bộ">
        <option value="">Tất cả chuyên mục</option>
        {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
      </Select>
      <Button
        disabled={busy}
        size="sm"
        onClick={async () => {
          setBusy(true); setErr("");
          const res = await fetch("/api/audit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "gsc_sync", category }) });
          const j = await res.json().catch(() => ({}));
          setBusy(false);
          if (!res.ok) setErr(j.error || "Lỗi"); else r.refresh();
        }}
      >
        {busy ? "…" : "Đồng bộ từ GSC + GA4 (qua Chrome)"}
      </Button>
      {err && <span className="text-xs text-destructive">{err}</span>}
    </span>
  );
}
