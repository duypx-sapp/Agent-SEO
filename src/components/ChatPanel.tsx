"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const AGENT_NAME: Record<string, string> = {
  topic_pipeline: "Chuỗi Research → Writer → QA",
  post_audit: "Audit Post",
  audit: "Audit Internal Link",
  gsc_sync: "Đồng bộ GSC + GA4",
  report: "Đọc số liệu",
};
const STEP_LABEL: Record<string, string> = { pending: "Chờ", running: "Đang chạy", done: "Xong", failed: "Lỗi", skipped: "Bỏ qua" };
const STEP_TONE: Record<string, string> = { pending: "text-muted-foreground", running: "text-amber-600", done: "text-emerald-600", failed: "text-destructive", skipped: "text-muted-foreground" };
const RUN_LABEL: Record<string, string> = { planning: "Đang lập kế hoạch…", running: "Đang chạy các Agent…", synthesizing: "Đang tổng hợp kết quả…" };

const EXAMPLES = [
  "Phân tích bài https://sapp.edu.vn/… xem có nên tối ưu không",
  "Nghiên cứu và soạn bài về “CFA là gì” cho chuyên mục CFA",
  "Đề xuất internal link mới cho website",
  "Tình hình các bài đang chờ duyệt thế nào?",
];

function stepDetail(s: any): string {
  const p = s.params || {};
  return p.keyword ? `“${p.keyword}” · ${p.category}` : p.url || p.category || p.focus || "";
}

export function ChatPanel() {
  const [data, setData] = useState<any>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/chat", { cache: "no-store" });
      if (r.ok) setData(await r.json());
    } catch {}
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [load]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [data?.messages?.length, data?.active?.status]);

  async function send(msg: string) {
    if (!msg.trim() || busy) return;
    setBusy(true);
    setErr("");
    const r = await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: msg }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setErr(j.error || "Không gửi được");
    setText("");
    load();
  }
  async function cancel(runId: string) {
    await fetch("/api/chat", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "cancel", runId }) });
    load();
  }

  const active = data?.active;
  const runsById: Record<string, any> = Object.fromEntries((data?.runs ?? []).map((r: any) => [r._id, r]));

  return (
    <div className="space-y-3">
      {data?.executor === false && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Chưa thấy phiên Claude Code nhận việc. Mở terminal <code>claude --chrome</code> rồi chạy <code>/seo-worker</code>; các việc vẫn xếp hàng và sẽ chạy khi phiên đó mở.
        </div>
      )}
      <Card>
        <CardContent className="max-h-[60vh] space-y-3 overflow-y-auto p-4">
          {!data?.messages?.length && (
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>Bạn có thể bắt đầu bằng một trong các câu sau:</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((e) => (
                  <Button key={e} variant="outline" size="sm" onClick={() => setText(e)}>{e}</Button>
                ))}
              </div>
            </div>
          )}
          {(data?.messages ?? []).map((m: any) => {
            const run = m.runId ? runsById[m.runId] : null;
            return (
              <div key={m._id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                <div className={cn("max-w-[85%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm", m.role === "user" ? "bg-primary text-primary-foreground" : "border bg-muted/40")}>
                  {m.text}
                  {m.role === "assistant" && run?.steps?.length > 0 && <Steps steps={run.steps} />}
                </div>
              </div>
            );
          })}
          {active && (
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-xl border border-dashed px-3 py-2 text-sm">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{RUN_LABEL[active.status] ?? active.status}</span>
                  <Button variant="outline" size="sm" onClick={() => cancel(active._id)}>Dừng</Button>
                </div>
                {active.steps?.length > 0 && <Steps steps={active.steps} />}
              </div>
            </div>
          )}
          <div ref={endRef} />
        </CardContent>
      </Card>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="space-y-2">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }}
          placeholder="Bạn muốn giao việc gì? (Enter để gửi, Shift+Enter xuống dòng)"
          rows={3}
          maxLength={2000}
          disabled={!!active}
        />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={busy || !!active || !text.trim()}>Gửi</Button>
          {active && <span className="text-xs text-muted-foreground">Đang có một lượt chạy; đợi xong hoặc bấm Dừng.</span>}
          {err && <span className="text-xs text-destructive">{err}</span>}
        </div>
      </form>
    </div>
  );
}

function Steps({ steps }: { steps: any[] }) {
  return (
    <ul className="mt-2 space-y-1 border-t pt-2 text-xs">
      {steps.map((s) => (
        <li key={s.id} className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{AGENT_NAME[s.agent] ?? s.agent}</Badge>
          <span className="text-muted-foreground">{stepDetail(s)}</span>
          <b className={STEP_TONE[s.status]}>{STEP_LABEL[s.status] ?? s.status}</b>
          {s.topicId && <Link className="underline" href={`/topics/${s.topicId}`}>chi tiết</Link>}
          {s.agent === "post_audit" && <Link className="underline" href="/post-audit">xem kế hoạch</Link>}
          {s.agent === "audit" && <Link className="underline" href="/audit">xem đề xuất</Link>}
          {s.note && <span className="text-muted-foreground">· {s.note}</span>}
        </li>
      ))}
    </ul>
  );
}
