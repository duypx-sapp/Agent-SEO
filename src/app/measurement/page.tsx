import { connectDB } from "@/lib/db";
import { Measurement, Topic } from "@/lib/models";
import { plain } from "@/lib/project";
import { ActionButton, AutoRefresh, Badge } from "@/components/ui";

export const dynamic = "force-dynamic";

const pct = (n?: number | null) => (n == null ? "—" : (n * 100).toFixed(1) + "%");

export default async function MeasurementPage() {
  await connectDB();
  const ms = plain(await Measurement.find().sort({ dueAt: 1 }).limit(200).lean()) as any[];
  const topics = plain(await Topic.find({ _id: { $in: ms.map((m) => m.topicId) } }).lean()) as any[];
  const kw = new Map(topics.map((t) => [t._id, t.keyword]));
  return (
    <div className="space-y-4">
      <AutoRefresh ms={8000} />
      <h1 className="text-xl font-bold">Measurement Agent</h1>
      <p className="text-sm text-muted-foreground">Sau khi đăng, hệ thống tự lên lịch thu số liệu sau 7 / 30 / 90 ngày (worker quét mỗi 10 phút). Có thể bấm “Thu ngay”.</p>
      <table className="w-full rounded-lg border bg-card text-left text-sm">
        <thead className="border-b text-xs font-medium text-muted-foreground">
          <tr><th className="p-2">Từ khoá</th><th>Mốc</th><th>Đến hạn</th><th>Trạng thái</th><th>Impression</th><th>Vị trí</th><th>CTR</th><th>Traffic</th><th>Index</th><th>Decay</th><th>AI</th><th /></tr>
        </thead>
        <tbody>
          {ms.map((m) => (
            <tr key={m._id} className="border-b">
              <td className="p-2">{kw.get(m.topicId)}</td><td>{m.window}d</td><td>{new Date(m.dueAt).toLocaleDateString("vi-VN")}</td><td><Badge s={m.status} /></td>
              <td>{m.impressions ?? "—"}</td><td>{m.ranking != null ? m.ranking.toFixed(1) : "—"}</td><td>{pct(m.ctr)}</td><td>{m.traffic ?? "—"}</td>
              <td>{m.indexed == null ? "—" : m.indexed ? "✓" : "✗"}</td><td>{m.decay ? "⚠" : "—"}</td><td>{m.aiVisibility ? "✓" : "—"}</td>
              <td><ActionButton className="!text-xs" url="/api/misc" body={{ action: "measure", id: m._id }}>Thu ngay</ActionButton></td>
            </tr>
          ))}
          {!ms.length && <tr><td colSpan={12} className="p-4 text-center text-muted-foreground">Chưa có bài nào được đăng</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
