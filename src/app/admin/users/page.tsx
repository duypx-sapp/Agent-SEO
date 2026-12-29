import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { isAdminEmail } from "@/lib/access";
import { UsersTable, type UserRow } from "@/components/UsersTable";

export const dynamic = "force-dynamic";

export default async function UsersPage() {
  await connectDB();
  const users: any[] = await User.find().lean();
  const rank = (s: string) => (s === "pending" ? 0 : s === "active" ? 1 : 2);
  const rows: UserRow[] = users
    .sort((a, b) => rank(a.status) - rank(b.status) || +new Date(b.createdAt) - +new Date(a.createdAt))
    .map((u) => ({
      id: String(u._id), email: u.email, name: u.name || "", role: u.role, status: u.status,
      lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null,
      isAdmin: isAdminEmail(u.email, process.env.ADMIN_EMAIL),
    }));
  const pending = rows.filter((r) => r.status === "pending").length;
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Người dùng</h1>
        <p className="text-sm text-muted-foreground">
          Duyệt tài khoản và phân quyền. Admin: toàn quyền (duy nhất một người). Editor: dùng được mọi Agent. Viewer: chỉ xem.
          Tài khoản @sapp.edu.vn vào ngay với quyền xem; @gmail.com phải chờ duyệt.
          {pending > 0 && <strong className="ml-1 text-foreground">Đang có {pending} tài khoản chờ duyệt.</strong>}
        </p>
      </div>
      <UsersTable rows={rows} />
    </div>
  );
}
