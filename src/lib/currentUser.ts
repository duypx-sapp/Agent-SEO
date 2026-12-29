// Người dùng hiện tại: đọc phiên Google rồi tra bảng User (vai trò/trạng thái luôn mới nhất, đệm 15 giây).
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models";
import { normEmail, type Role, type Status } from "@/lib/access";

export type AppUser = { id: string; email: string; name: string; image: string; role: Role; status: Status; dev?: boolean };

const TTL = 15_000;
const cache = new Map<string, { at: number; user: AppUser | null }>();

export function dropUserCache(email?: string) {
  if (email) cache.delete(normEmail(email));
  else cache.clear();
}

export async function userByEmail(email: string): Promise<AppUser | null> {
  const e = normEmail(email);
  const hit = cache.get(e);
  if (hit && Date.now() - hit.at < TTL) return hit.user;
  await connectDB();
  const u: any = await User.findOne({ email: e }).lean();
  const user: AppUser | null = u ? { id: String(u._id), email: u.email, name: u.name || "", image: u.image || "", role: u.role, status: u.status } : null;
  cache.set(e, { at: Date.now(), user });
  return user;
}

/** null = chưa đăng nhập hoặc không còn bản ghi. Gọi từ trang/route phía máy chủ. */
export async function getCurrentUser(): Promise<AppUser | null> {
  const { auth, authBypassed } = await import("@/auth");
  if (authBypassed()) return { id: "dev", email: "dev@local", name: "Chế độ dev (chưa cấu hình đăng nhập)", image: "", role: "admin", status: "active", dev: true };
  const session = await auth();
  const email = session?.user?.email;
  return email ? userByEmail(email) : null;
}
