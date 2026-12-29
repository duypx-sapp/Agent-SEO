// Cổng đăng nhập cho toàn bộ dashboard và API (chạy Node.js để tra bảng User). Quy tắc nằm ở src/lib/access.ts.
// /api/bridge/* có cơ chế riêng (BRIDGE_TOKEN) và được loại khỏi matcher; worker truy cập DB trực tiếp nên không đi qua đây.
import { NextResponse } from "next/server";
import { auth, authBypassed, authConfigured } from "@/auth";
import { userByEmail } from "@/lib/currentUser";
import { decideAccess, isPublicPath } from "@/lib/access";

const json = (error: string, status: number) => NextResponse.json({ error }, { status });

export default auth(async (req) => {
  const { pathname, search } = req.nextUrl;
  const api = pathname.startsWith("/api/");
  const go = (to: string) => NextResponse.redirect(new URL(to, req.url));

  if (authBypassed()) return NextResponse.next();
  // Production mà chưa đủ AUTH_SECRET / AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET: chặn hết (không bao giờ mở toang)
  if (!authConfigured()) {
    if (isPublicPath(pathname) && !pathname.startsWith("/api/auth")) return NextResponse.next();
    return api ? json("Chưa cấu hình đăng nhập", 503) : go("/login");
  }

  const email = req.auth?.user?.email;
  const user = email ? await userByEmail(email) : null;
  const d = decideAccess({ method: req.method, path: pathname, signedIn: !!req.auth, user });
  switch (d.type) {
    case "allow": return NextResponse.next();
    case "login": return api ? json("Cần đăng nhập", 401) : go(`/login?callbackUrl=${encodeURIComponent(pathname + search)}`);
    case "pending": return api ? json("Tài khoản đang chờ Admin duyệt", 403) : go("/pending");
    case "blocked": return api ? json("Tài khoản đã bị khoá", 403) : go("/login?error=blocked");
    case "forbidden": return api ? json(d.need === "admin" ? "Chỉ Admin được thực hiện" : "Tài khoản chỉ có quyền xem", 403) : go("/agents");
  }
});

export const config = {
  runtime: "nodejs",
  matcher: ["/((?!api/bridge|_next/static|_next/image|favicon.ico).*)"],
};
