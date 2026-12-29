import "./globals.css";
import { NavLinks } from "@/components/NavLinks";
import { SignOutButton } from "@/components/AuthButtons";
import { getCurrentUser } from "@/lib/currentUser";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { ROLE_LABEL } from "@/lib/access";
import type { ReactNode } from "react";

export const metadata = {
  title: "SEO Operating System",
  description: "Đội SEO AI nhiều Agent",
  icons: { icon: "data:image/svg+xml,<svg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 32 32%27><rect width=%2732%27 height=%2732%27 rx=%278%27 fill=%27%2318181b%27/><text x=%2716%27 y=%2723%27 font-size=%2720%27 text-anchor=%27middle%27 fill=%27white%27>S</text></svg>" },
};

const nav = [
  ["/agents", "Dashboard"],
  ["/office", "Văn phòng ảo"],
  ["/chat", "Chat giao việc"],
  ["/", "Pipeline"],
  ["/audit", "Audit Internal Link"],
  ["/post-audit", "Audit Post"],
  ["/brain", "Brain map"],
  ["/measurement", "Measurement"],
  ["/learning", "Learning Loop"],
  ["/settings", "Cài đặt"],
];

export default async function RootLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  // Chưa đăng nhập / đang chờ duyệt: chỉ hiện nội dung trang (đăng nhập, chờ duyệt), không có thanh bên
  if (!user || user.status !== "active") {
    return (
      <html lang="vi">
        <body className="min-h-screen bg-background font-sans">{children}</body>
      </html>
    );
  }
  const items = [...nav] as [string, string][];
  if (user.role === "admin") {
    await connectDB();
    const pending = Number(await User.countDocuments({ status: "pending" }).catch(() => 0));
    items.push(["/admin/users", pending ? `Người dùng (${pending} chờ duyệt)` : "Người dùng"]);
  }
  return (
    <html lang="vi">
      <body className="min-h-screen bg-background font-sans">
        <div className="flex min-h-screen">
          <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r bg-muted/30 md:flex">
            <div className="flex h-14 items-center border-b px-4 font-semibold tracking-tight">SEO Operating System</div>
            <NavLinks items={items} />
            <div className="space-y-2 border-t p-3 text-xs">
              <div className="truncate font-medium" title={user.email}>{user.name || user.email}</div>
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span>{user.dev ? "Chế độ dev" : ROLE_LABEL[user.role]}</span>
                {!user.dev && <SignOutButton variant="ghost" className="h-7 px-2" />}
              </div>
            </div>
          </aside>
          <div className="min-w-0 flex-1">
            <div className="sticky top-0 z-40 flex h-12 items-center border-b bg-background/95 px-4 backdrop-blur md:hidden">
              <NavLinks items={items} mobile />
              {!user.dev && <SignOutButton variant="ghost" className="ml-auto h-7 shrink-0 px-2" />}
            </div>
            {user.role === "viewer" && (
              <div className="border-b bg-amber-50 px-4 py-2 text-center text-xs text-amber-900">
                Bạn đang ở quyền Chỉ xem: các thao tác chạy Agent, duyệt hay sửa sẽ bị từ chối. Liên hệ Admin để được cấp quyền Editor.
              </div>
            )}
            <main className="mx-auto max-w-6xl p-4 md:py-6">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
