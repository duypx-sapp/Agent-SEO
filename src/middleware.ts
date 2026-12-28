// Bảo vệ dashboard khi đưa lên mạng (Vercel): đặt DASHBOARD_PASSWORD (và tuỳ chọn DASHBOARD_USER) để bật đăng nhập Basic.
// Không đặt = không chặn (chạy local). /api/bridge/* có cơ chế riêng (BRIDGE_TOKEN) nên bỏ qua ở đây.
import { NextResponse, type NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const password = process.env.DASHBOARD_PASSWORD;
  if (!password) return NextResponse.next();
  const user = process.env.DASHBOARD_USER || "admin";
  const auth = req.headers.get("authorization") || "";
  if (auth.startsWith("Basic ")) {
    try {
      const [u, ...rest] = atob(auth.slice(6)).split(":");
      if (u === user && rest.join(":") === password) return NextResponse.next();
    } catch {}
  }
  return new NextResponse("Cần đăng nhập", { status: 401, headers: { "WWW-Authenticate": 'Basic realm="SEO Operating System", charset="UTF-8"' } });
}

export const config = { matcher: ["/((?!api/bridge|_next/static|_next/image|favicon.ico).*)"] };
