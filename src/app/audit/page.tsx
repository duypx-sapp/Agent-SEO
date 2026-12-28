import { ChangeLog, LinkProposal } from "@/lib/models";
import { getProject, plain } from "@/lib/project";
import { findTargets } from "@/lib/auditTargets";
import { ActionButton, AutoRefresh, Badge, CsvImport, ProposalTable } from "@/components/ui";
import { SyncPanel } from "@/components/SyncPanel";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const project = await getProject();
  const [proposals, changes, targets] = plain(
    await Promise.all([
      LinkProposal.find({ projectId: project._id }).sort({ createdAt: -1 }).limit(200).lean(),
      ChangeLog.find().sort({ createdAt: -1 }).limit(30).lean(),
      findTargets(project._id),
    ])
  ) as any[];
  const approved = proposals.filter((p: any) => p.status === "approved").length;

  return (
    <div className="space-y-6">
      <AutoRefresh ms={6000} />
      <div>
        <h1 className="text-xl font-bold">Audit Internal Link Agent</h1>
        <p className="text-sm text-muted-foreground">Quy trình hằng tuần: nhập dữ liệu GSC → Agent đề xuất → bạn phê duyệt → Agent chèn link qua WordPress + ghi nhật ký → theo dõi thứ hạng → lặp lại.</p>
      </div>

      <section className="rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">1. Dữ liệu Google Search Console (3 tháng gần nhất)</h2>
        <p className="mb-2 text-xs text-muted-foreground">Xuất từ GSC → Hiệu suất → tab “Trang” + “Truy vấn” (CSV gồm Trang, Truy vấn, Số lần nhấp, Số lần hiển thị, CTR, Vị trí).</p>
        <div className="mb-3"><SyncPanel projectId={project._id} /></div>
        <p className="mb-1 text-xs text-muted-foreground">Hoặc nhập CSV thủ công:</p>
        <CsvImport />
        <p className="mt-2 text-sm">URL có từ khoá Top 4–15: <b>{targets.length}</b></p>
        {!!targets.length && (
          <details className="text-xs"><summary className="cursor-pointer">Xem URL đích ưu tiên</summary>
            <ul className="mt-1 list-disc pl-5">{targets.slice(0, 15).map((t: any) => <li key={t.url}>{t.url} — “{t.keyword}” vị trí {t.position} ({t.impressions} hiển thị)</li>)}</ul>
          </details>
        )}
      </section>

      <section className="rounded-xl border bg-card p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="font-semibold">2. Bảng đề xuất</h2>
          <ActionButton url="/api/audit" body={{ action: "propose" }}>Chạy phân tích (tạo đề xuất mới)</ActionButton>
          <ActionButton className="!bg-green-700" url="/api/audit" body={{ action: "apply" }} confirm={`Chèn ${approved} link đã duyệt trực tiếp vào WordPress?`}>
            3. Thực hiện {approved} link đã duyệt
          </ActionButton>
        </div>
        <ProposalTable rows={proposals} />
      </section>

      <section className="rounded-xl border bg-card p-4 shadow-sm">
        <h2 className="mb-2 font-semibold">Nhật ký thay đổi (có thể khôi phục)</h2>
        <table className="w-full text-left text-sm">
          <thead className="border-b text-xs font-medium text-muted-foreground"><tr><th className="p-2">Thời gian</th><th>URL</th><th>Thay đổi</th><th /></tr></thead>
          <tbody>
            {changes.map((c: any) => (
              <tr key={c._id} className="border-b">
                <td className="p-2">{new Date(c.createdAt).toLocaleString("vi-VN")}</td>
                <td className="max-w-72 break-all">{c.pageUrl}</td>
                <td>{c.rolledBack ? <Badge s="rolled_back" /> : <Badge s="applied" />}</td>
                <td>{!c.rolledBack && <ActionButton className="!bg-purple-700 !text-xs" url="/api/audit" body={{ action: "rollback", changeLogId: c._id }} confirm="Khôi phục nội dung trước khi chèn link?">Rollback</ActionButton>}</td>
              </tr>
            ))}
            {!changes.length && <tr><td colSpan={4} className="p-4 text-center text-muted-foreground">Chưa có thay đổi nào</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  );
}
