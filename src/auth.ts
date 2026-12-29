// Đăng nhập bằng Google (Auth.js v5, phiên JWT). Vai trò/trạng thái nằm ở bảng User, không nằm trong token,
// nên Admin đổi quyền là có hiệu lực ngay ở lần truy cập kế tiếp. Quy tắc: src/lib/access.ts.
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { decideSignIn, normEmail } from "@/lib/access";
import { dropUserCache } from "@/lib/currentUser";

/** Đủ cấu hình đăng nhập Google chưa. */
export function authConfigured(): boolean {
  return !!(process.env.AUTH_SECRET && process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
}
/** Chưa cấu hình mà đang chạy dev (không phải production): bỏ qua đăng nhập để vẫn làm việc local. Production luôn chặn. */
export function authBypassed(): boolean {
  return !authConfigured() && process.env.NODE_ENV !== "production";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google({ authorization: { params: { prompt: "select_account" } } })],
  session: { strategy: "jwt", maxAge: 7 * 24 * 3600 },
  pages: { signIn: "/login", error: "/login" },
  trustHost: true,
  callbacks: {
    async signIn({ profile }) {
      const email = normEmail(profile?.email);
      await connectDB();
      const existing: any = await User.findOne({ email }).lean();
      const d = decideSignIn({
        email,
        emailVerified: profile?.email_verified === true,
        adminEmail: process.env.ADMIN_EMAIL,
        existing: existing ? { role: existing.role, status: existing.status } : null,
      });
      if (!d.allow) return `/login?error=${d.reason}`;
      const info = { name: profile?.name ?? "", image: (profile as any)?.picture ?? "", lastLoginAt: new Date() };
      if (!existing) {
        try { await User.create({ email, ...info, role: d.role, status: d.status }); } catch { /* hai lần đăng nhập đồng thời: bản ghi đã có */ }
      } else {
        await User.updateOne({ email }, { $set: { ...info, role: d.role, status: d.status } });
      }
      dropUserCache(email);
      return true;
    },
  },
});
