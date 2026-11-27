import { getProject, plain } from "@/lib/project";
import { SettingsForm } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Settings() {
  const p = plain(await getProject());
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Cài đặt dự án</h1>
      <p className="text-sm text-slate-600">Brand Knowledge, Tone of Voice và yêu cầu SEO được đưa vào Writer, SEO QA và Content Gap.</p>
      <SettingsForm p={p} />
      <div className="max-w-2xl rounded border bg-white p-4 text-sm">
        <b>Đăng nhập trình duyệt (làm một lần):</b> chạy <code>npm run login</code>, đăng nhập claude.ai, Google Search Console và WordPress trong cửa sổ Chrome hiện ra rồi đóng lại. Worker dùng lại profile này.
      </div>
    </div>
  );
}
