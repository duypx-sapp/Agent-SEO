import { getAgentStats, type AgentStat } from "@/lib/agentStats";
import { AGENT_DESC, AGENT_LABEL } from "@/lib/pipeline";
import { AutoRefresh, Badge } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const TONE: Record<string, string> = {
  ok: "text-emerald-600",
  warn: "text-amber-600",
  bad: "text-destructive",
};

function fmtDuration(s: number | null) {
  if (s == null) return "—";
  if (s < 90) return `${Math.round(s)} giây`;
  return `${(s / 60).toFixed(1)} phút`;
}
const pct = (v: number | null) => (v == null ? "—" : `${Math.round(v * 100)}%`);

function Stat({ label, value, tone }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="rounded-lg border bg-background p-2">
      <div className={cn("text-lg font-semibold leading-none", tone && TONE[tone])}>{value}</div>
      <div className="mt-1 text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}

function AgentCard({ s }: { s: AgentStat }) {
  const finished = s.jobs.done + s.jobs.failed + s.jobs.needsHuman;
  const bar = finished ? Math.round((s.jobs.done / finished) * 100) : 0;
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">{AGENT_LABEL[s.agent]}</CardTitle>
          {s.lastStatus && <Badge s={s.lastStatus} />}
        </div>
        <p className="text-xs text-muted-foreground">{AGENT_DESC[s.agent]}</p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <div className="mb-1 flex justify-between text-xs text-muted-foreground">
            <span>Tỷ lệ job thành công</span>
            <b className="text-foreground">{pct(s.successRate)}</b>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full bg-emerald-500" style={{ width: `${bar}%` }} />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Tổng job" value={s.jobs.total} />
          <Stat label="Hoàn thành" value={s.jobs.done} tone="ok" />
          <Stat label="Lỗi / cần người" value={s.jobs.failed + s.jobs.needsHuman} tone={s.jobs.failed + s.jobs.needsHuman ? "bad" : undefined} />
          <Stat label="Đang chờ / chạy" value={s.jobs.active} />
          <Stat label="7 ngày qua" value={s.jobs.last7d} />
          <Stat label="TB mỗi job" value={fmtDuration(s.avgSeconds)} />
        </div>
        {s.metrics.length > 0 && (
          <div>
            <div className="mb-1 text-xs font-medium">Kết quả đầu ra</div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {s.metrics.map((m) => (
                <Stat key={m.label} label={m.label} value={m.value} tone={m.value > 0 ? m.tone : undefined} />
              ))}
            </div>
          </div>
        )}
        <div className="border-t pt-2 text-xs text-muted-foreground">
          Lần chạy gần nhất: {s.lastRunAt ? new Date(s.lastRunAt).toLocaleString("vi-VN") : "chưa chạy"}
          {s.lastError && <p className="mt-1 line-clamp-2 text-destructive">{s.lastError}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export default async function AgentsPage() {
  let data;
  try {
    data = await getAgentStats();
  } catch (e: any) {
    return (
      <div className="rounded border border-red-300 bg-red-50 p-4 text-sm text-red-800">
        Không kết nối được MongoDB ({e.message}). Kiểm tra MONGODB_URI trong .env.
      </div>
    );
  }
  const { stats, topics } = data;
  const sum = (f: (s: AgentStat) => number) => stats.reduce((t, s) => t + f(s), 0);
  const total = sum((s) => s.jobs.total);
  const done = sum((s) => s.jobs.done);
  const bad = sum((s) => s.jobs.failed + s.jobs.needsHuman);
  const finished = done + bad;

  return (
    <div className="space-y-6">
      <AutoRefresh />
      <div>
        <h1 className="text-xl font-bold">Dashboard: kết quả công việc của từng Agent</h1>
        <p className="text-sm text-muted-foreground">
          Tổng hợp từ lịch sử job và sản phẩm đầu ra của {stats.length} Agent. Trang tự làm mới.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Stat label="Tổng job" value={total} />
        <Stat label="Hoàn thành" value={done} tone="ok" />
        <Stat label="Lỗi / cần người" value={bad} tone={bad ? "bad" : undefined} />
        <Stat label="Tỷ lệ thành công" value={finished ? `${Math.round((done / finished) * 100)}%` : "—"} />
        <Stat label="Chủ đề đã đăng" value={topics.published || 0} tone="ok" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {stats.map((s) => (
          <AgentCard key={s.agent} s={s} />
        ))}
      </div>
    </div>
  );
}
