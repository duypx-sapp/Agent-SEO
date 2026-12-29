import { redirect } from "next/navigation";
import { auth, authBypassed, authConfigured } from "@/auth";
import { userByEmail } from "@/lib/currentUser";
import { GoogleSignInButton, SignOutButton } from "@/components/AuthButtons";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

const ERRORS: Record<string, string> = {
  domain: "Chỉ chấp nhận tài khoản @sapp.edu.vn hoặc @gmail.com.",
  unverified: "Email Google này chưa được xác minh.",
  invalid: "Không đọc được địa chỉ email từ tài khoản Google.",
  blocked: "Tài khoản này đã bị khoá. Liên hệ Admin nếu cần mở lại.",
  AccessDenied: "Đăng nhập bị từ chối.",
  Configuration: "Hệ thống đăng nhập đang cấu hình sai. Liên hệ Admin.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; callbackUrl?: string }> }) {
  const { error, callbackUrl } = await searchParams;
  if (authBypassed()) redirect("/");
  const configured = authConfigured();
  let signedInAs: string | null = null;
  if (configured) {
    const session = await auth();
    if (session?.user?.email) {
      const user = await userByEmail(session.user.email);
      if (user?.status === "active" && !error) redirect(callbackUrl && callbackUrl.startsWith("/") ? callbackUrl : "/");
      if (user?.status === "pending") redirect("/pending");
      signedInAs = session.user.email;
    }
  }
  const missing = ["AUTH_SECRET", "AUTH_GOOGLE_ID", "AUTH_GOOGLE_SECRET"].filter((k) => !process.env[k]);
  const noAdmin = !(process.env.ADMIN_EMAIL || "").trim();

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <CardTitle>SEO Operating System</CardTitle>
          <CardDescription>Đăng nhập để tiếp tục</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && <Alert variant="destructive">{ERRORS[error] ?? "Đăng nhập không thành công. Thử lại."}</Alert>}
          {!configured ? (
            <Alert variant="warning">
              Chưa cấu hình đăng nhập Google. Còn thiếu biến: <code>{missing.join(", ")}</code>.
            </Alert>
          ) : (
            <>
              {noAdmin && <Alert variant="warning">Chưa đặt <code>ADMIN_EMAIL</code>: hiện chưa có ai là Admin.</Alert>}
              <GoogleSignInButton callbackUrl={callbackUrl} />
              {signedInAs && (
                <p className="text-center text-xs text-muted-foreground">
                  Đang đăng nhập là {signedInAs}. <SignOutButton variant="ghost" className="h-auto px-1 py-0 text-xs underline" />
                </p>
              )}
              <p className="text-center text-xs text-muted-foreground">
                Tài khoản @sapp.edu.vn vào ngay với quyền xem. Tài khoản @gmail.com cần Admin duyệt.
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
