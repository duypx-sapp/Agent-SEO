// Đăng nhập và phân quyền: toàn bộ quy tắc nằm ở đây dưới dạng hàm thuần (không đụng DB, không đụng request) để kiểm thử.
//
// Vai trò (theo tinh thần WordPress):
//   admin  — toàn quyền, duy nhất một người (email trong ADMIN_EMAIL), duyệt tài khoản và phân quyền
//   editor — dùng được tất cả Agent, không có quyền duyệt/phân quyền tài khoản
//   viewer — chỉ xem
// Trạng thái: pending (chờ Admin duyệt), active, blocked (bị từ chối/khoá).

export type Role = "admin" | "editor" | "viewer";
export type Status = "pending" | "active" | "blocked";

export const ROLES: Role[] = ["admin", "editor", "viewer"];
export const STATUSES: Status[] = ["pending", "active", "blocked"];
export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", editor: "Editor", viewer: "Viewer (chỉ xem)" };
export const STATUS_LABEL: Record<Status, string> = { pending: "Chờ duyệt", active: "Đang hoạt động", blocked: "Bị khoá" };

/** Tên miền tự được vào ở quyền xem. */
export const INTERNAL_DOMAIN = "sapp.edu.vn";
/** Tên miền phải chờ Admin duyệt. */
export const EXTERNAL_DOMAIN = "gmail.com";

const norm = (s: unknown) => String(s ?? "").trim().toLowerCase();
export const normEmail = norm;
export const emailDomain = (email: string) => norm(email).split("@")[1] ?? "";

export function isAdminEmail(email: string, adminEmail?: string): boolean {
  const a = norm(adminEmail);
  return !!a && norm(email) === a;
}

export type SignInInput = {
  email: string;
  emailVerified: boolean;
  adminEmail?: string;
  existing?: { role: Role; status: Status } | null;
};
export type SignInDecision =
  | { allow: true; role: Role; status: Status; isNew: boolean }
  | { allow: false; reason: "unverified" | "domain" | "blocked" | "invalid" };

/** Quyết định khi người dùng vừa đăng nhập Google xong: cho vào với vai trò/trạng thái nào, hay từ chối. */
export function decideSignIn(i: SignInInput): SignInDecision {
  const email = norm(i.email);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { allow: false, reason: "invalid" };
  if (!i.emailVerified) return { allow: false, reason: "unverified" };

  // Admin duy nhất: luôn là Admin đang hoạt động, bất kể bản ghi cũ
  if (isAdminEmail(email, i.adminEmail)) return { allow: true, role: "admin", status: "active", isNew: !i.existing };

  if (i.existing) {
    if (i.existing.status === "blocked") return { allow: false, reason: "blocked" };
    // Chỉ có một Admin: người từng là Admin nhưng không còn là ADMIN_EMAIL thì hạ xuống Editor
    const role: Role = i.existing.role === "admin" ? "editor" : i.existing.role;
    return { allow: true, role, status: i.existing.status, isNew: false };
  }

  const d = emailDomain(email);
  if (d === INTERNAL_DOMAIN) return { allow: true, role: "viewer", status: "active", isNew: true };
  if (d === EXTERNAL_DOMAIN) return { allow: true, role: "viewer", status: "pending", isNew: true };
  return { allow: false, reason: "domain" };
}

export type AccessInput = {
  method: string;
  path: string;
  /** null = chưa đăng nhập; user = bản ghi người dùng (DB); undefined khi chưa tìm thấy */
  signedIn: boolean;
  user?: { role: Role; status: Status } | null;
};
export type AccessDecision = { type: "allow" } | { type: "login" } | { type: "pending" } | { type: "blocked" } | { type: "forbidden"; need: "admin" | "editor" };

const isApi = (p: string) => p === "/api" || p.startsWith("/api/");
const under = (p: string, base: string) => p === base || p.startsWith(base + "/");

/** Đường dẫn ai cũng vào được (chưa đăng nhập cũng được). /api/bridge có cơ chế BRIDGE_TOKEN riêng, loại ở matcher. */
export function isPublicPath(p: string): boolean {
  return under(p, "/login") || under(p, "/api/auth");
}

export function decideAccess(i: AccessInput): AccessDecision {
  const { path } = i;
  if (isPublicPath(path)) return { type: "allow" };
  if (!i.signedIn) return { type: "login" };
  if (!i.user) return { type: "login" }; // có phiên nhưng không còn bản ghi: bắt đăng nhập lại
  if (i.user.status === "blocked") return { type: "blocked" };
  if (i.user.status === "pending") return under(path, "/pending") ? { type: "allow" } : { type: "pending" };

  const role = i.user.role;
  if (under(path, "/admin") || under(path, "/api/admin")) return role === "admin" ? { type: "allow" } : { type: "forbidden", need: "admin" };

  const safe = i.method === "GET" || i.method === "HEAD" || i.method === "OPTIONS";
  if (!safe && role === "viewer") return { type: "forbidden", need: "editor" };
  return { type: "allow" };
}

/** Admin đổi tài khoản khác: chỉ được đặt Editor/Viewer, không đụng tới Admin, không tự hạ mình. */
export type AdminChange = { role?: unknown; status?: unknown };
export function validateAdminChange(target: { email: string }, adminEmail: string | undefined, c: AdminChange): { ok: true; role?: Role; status?: Status } | { ok: false; error: string } {
  if (isAdminEmail(target.email, adminEmail)) return { ok: false, error: "Không thể thay đổi tài khoản Admin" };
  const out: { role?: Role; status?: Status } = {};
  if (c.role !== undefined) {
    if (c.role === "admin") return { ok: false, error: "Chỉ có một Admin: không thể gán vai trò Admin" };
    if (c.role !== "editor" && c.role !== "viewer") return { ok: false, error: "Vai trò không hợp lệ" };
    out.role = c.role;
  }
  if (c.status !== undefined) {
    if (!STATUSES.includes(c.status as Status)) return { ok: false, error: "Trạng thái không hợp lệ" };
    out.status = c.status as Status;
  }
  if (out.role === undefined && out.status === undefined) return { ok: false, error: "Không có gì để thay đổi" };
  return { ok: true, ...out };
}
