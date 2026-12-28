import { getProject, plain } from "@/lib/project";
import { SettingsForm, KnowledgeImport } from "@/components/ui";
import { connectDB } from "@/lib/db";
import { KnowledgeDoc } from "@/lib/models";
import { PRODUCTS } from "@/lib/knowledge";

export const dynamic = "force-dynamic";

export default async function Settings() {
  const p = plain(await getProject());
  await connectDB();
  const docs = plain(await KnowledgeDoc.aggregate([{ $project: { product: 1, docType: 1, title: 1, size: { $strLenCP: "$content" } } }, { $sort: { product: 1, title: 1 } }])) as any[];
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Cài đặt dự án</h1>
      <p className="text-sm text-muted-foreground">Brand Knowledge, Tone of Voice và yêu cầu SEO được đưa vào Writer, SEO QA và Content Gap.</p>
      <SettingsForm p={p} />

      <div className="max-w-3xl space-y-3 rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="font-semibold">Tài liệu Brand Knowledge theo khoá học</h2>
        <p className="text-sm text-muted-foreground">
          Nguồn: thư mục <code>knowledge/&lt;khoá&gt;/</code> trong repo (npm run knowledge cũng nạp được). Agent tự chọn đúng bộ tài liệu theo từ khoá
          (ví dụ “học phí CFA” → bộ CFA) và chỉ lấy các loại tài liệu mỗi Agent cần.
        </p>
        <KnowledgeImport />
        {Object.entries(PRODUCTS).map(([k, v]) => {
          const list = docs.filter((d) => d.product === k);
          return (
            <details key={k} className="text-sm">
              <summary className="cursor-pointer font-medium">{v.label} — {list.length} tài liệu ({Math.round(list.reduce((n, d) => n + d.size, 0) / 1000)}k ký tự)</summary>
              <ul className="mt-1 list-disc pl-6 text-xs text-muted-foreground">
                {list.map((d) => <li key={d._id}><b>{d.docType}</b> · {d.title}</li>)}
                {!list.length && <li>Chưa nạp</li>}
              </ul>
            </details>
          );
        })}
      </div>
      <div className="max-w-2xl rounded-xl border bg-card p-4 shadow-sm text-sm">
        <b>Đăng nhập trình duyệt (làm một lần):</b> chạy <code>npm run login</code>, đăng nhập claude.ai, Google Search Console và WordPress trong cửa sổ Chrome hiện ra rồi đóng lại. Worker dùng lại profile này.
      </div>
    </div>
  );
}
