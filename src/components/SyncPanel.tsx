import { Job, PageDoc } from "@/lib/models";
import { plain } from "@/lib/project";
import { Badge } from "@/components/ui";
import { SyncButton } from "@/components/SyncButton";
import { categoryOf } from "@/lib/categories";
import { normalizeGscProperty } from "@/lib/searchSync";

/** Khung đồng bộ dữ liệu Search Console + GA4 qua Chrome (server component: đọc trạng thái lần chạy gần nhất). */
export async function SyncPanel({ projectId }: { projectId: any }) {
  const [job, pages, withQueries, withGa4] = plain(
    await Promise.all([
      Job.findOne({ agent: "gsc_sync" }).sort({ createdAt: -1 }).lean(),
      PageDoc.countDocuments({ projectId }),
      PageDoc.countDocuments({ projectId, "queries.0": { $exists: true } }),
      PageDoc.countDocuments({ projectId, ga4: { $exists: true } }),
    ])
  ) as any[];
  const prop = normalizeGscProperty(process.env.GSC_PROPERTY);
  const badProp = !prop || /example\.com/.test(prop);
  const ga4 = (process.env.GA4_PROPERTY_ID || "").trim();
  return (
    <div className="rounded-lg border bg-muted/40 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <SyncButton />
        {job && <span className="text-xs text-muted-foreground"><Badge s={job.status} /> lần gần nhất {new Date(job.createdAt).toLocaleString("vi-VN")} · {categoryOf(job.input?.category)?.label ?? "tất cả chuyên mục"}{job.error ? ` — ${job.error}` : ""}</span>}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Trong bảng trang: <b>{pages}</b> trang · <b>{withQueries}</b> có truy vấn GSC · <b>{withGa4}</b> có dữ liệu GA4. Cần phiên <code>/seo-worker</code> đang chạy và Chrome đã đăng nhập Search Console / GA4.
      </p>
      {badProp && <p className="mt-1 text-xs text-destructive">GSC_PROPERTY trong .env chưa đặt hoặc còn là giá trị mẫu: cần dạng <code>sc-domain:sapp.edu.vn</code>.</p>}
      {!badProp && <p className="mt-1 text-xs text-muted-foreground">Property GSC đang dùng: <code>{prop}</code></p>}
      {!ga4 && <p className="mt-1 text-xs text-amber-700">Chưa đặt GA4_PROPERTY_ID trong .env nên sẽ bỏ qua GA4.</p>}
    </div>
  );
}
