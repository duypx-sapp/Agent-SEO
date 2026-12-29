import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/currentUser";
import { SignOutButton } from "@/components/AuthButtons";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PendingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.status === "active") redirect("/");
  if (user.status === "blocked") redirect("/login?error=blocked");
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-sm text-center">
        <CardHeader>
          <CardTitle>Đang chờ Admin duyệt</CardTitle>
          <CardDescription>Tài khoản {user.email} đã được ghi nhận.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>Admin cần duyệt tài khoản và phân quyền trước khi bạn dùng được hệ thống. Quay lại sau khi Admin xác nhận.</p>
          <SignOutButton />
        </CardContent>
      </Card>
    </div>
  );
}
