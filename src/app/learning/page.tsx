import { connectDB } from "@/lib/db";
import { Lesson } from "@/lib/models";
import { plain } from "@/lib/project";

export const dynamic = "force-dynamic";

const KIND: Record<string, string> = {
  investigate: "Điều tra vì sao không rank", new_research: "Cơ hội mới → Research", rewrite_title: "CTR thấp → phân tích lại title",
  refresh: "Content decay → refresh", ai_pattern: "Được AI Search trích dẫn → rút pattern",
};

export default async function Learning() {
  await connectDB();
  const ls = plain(await Lesson.find().sort({ createdAt: -1 }).limit(100).lean()) as any[];
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Learning Loop</h1>
      <p className="text-sm text-muted-foreground">Bài học do Measurement Agent rút ra. Mỗi bài học được đưa ngược vào prompt của các Agent liên quan ở lần chạy sau — để bài thứ 1.000 thông minh hơn bài thứ nhất.</p>
      <div className="space-y-2">
        {ls.map((l) => (
          <div key={l._id} className="rounded-xl border bg-card p-3 shadow-sm text-sm">
            <div className="flex items-center gap-2"><b>{KIND[l.kind] || l.kind}</b><span className="text-xs text-muted-foreground">→ {l.appliesTo.join(", ")}</span></div>
            <p>{l.pattern}</p>
          </div>
        ))}
        {!ls.length && <p className="text-sm text-muted-foreground">Chưa có bài học — cần có số liệu Measurement.</p>}
      </div>
    </div>
  );
}
