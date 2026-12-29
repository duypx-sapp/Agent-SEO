import test from "node:test";
import assert from "node:assert/strict";
import { decideAccess, decideSignIn, validateAdminChange } from "./access";

const ADMIN = "boss@sapp.edu.vn";
const si = (email: string, extra: Partial<Parameters<typeof decideSignIn>[0]> = {}) => decideSignIn({ email, emailVerified: true, adminEmail: ADMIN, ...extra });

test("@sapp.edu.vn mới đăng nhập: vào ngay với quyền xem (viewer, active)", () => {
  assert.deepEqual(si("an@sapp.edu.vn"), { allow: true, role: "viewer", status: "active", isNew: true });
});

test("@gmail.com mới đăng nhập: viewer nhưng phải chờ Admin duyệt (pending)", () => {
  assert.deepEqual(si("an@gmail.com"), { allow: true, role: "viewer", status: "pending", isNew: true });
});

test("tên miền khác bị từ chối; email Google chưa xác minh bị từ chối; email sai dạng bị từ chối", () => {
  assert.deepEqual(si("an@yahoo.com"), { allow: false, reason: "domain" });
  assert.deepEqual(si("an@gmail.com.evil.com"), { allow: false, reason: "domain" });
  assert.deepEqual(si("an@sapp.edu.vn", { emailVerified: false }), { allow: false, reason: "unverified" });
  assert.deepEqual(si("khong-phai-email"), { allow: false, reason: "invalid" });
});

test("ADMIN_EMAIL là Admin active, không phân biệt hoa thường; không có ADMIN_EMAIL thì không ai là Admin", () => {
  assert.deepEqual(si("BOSS@Sapp.edu.vn"), { allow: true, role: "admin", status: "active", isNew: true });
  assert.deepEqual(decideSignIn({ email: "boss@sapp.edu.vn", emailVerified: true, adminEmail: "" }), { allow: true, role: "viewer", status: "active", isNew: true });
});

test("người từng được Admin duyệt giữ nguyên vai trò và trạng thái; bị khoá thì không vào được", () => {
  assert.deepEqual(si("an@gmail.com", { existing: { role: "editor", status: "active" } }), { allow: true, role: "editor", status: "active", isNew: false });
  assert.deepEqual(si("an@gmail.com", { existing: { role: "viewer", status: "pending" } }), { allow: true, role: "viewer", status: "pending", isNew: false });
  assert.deepEqual(si("an@sapp.edu.vn", { existing: { role: "editor", status: "blocked" } }), { allow: false, reason: "blocked" });
});

test("chỉ có một Admin: bản ghi Admin cũ không còn là ADMIN_EMAIL bị hạ xuống Editor", () => {
  assert.deepEqual(si("old@sapp.edu.vn", { existing: { role: "admin", status: "active" } }), { allow: true, role: "editor", status: "active", isNew: false });
});

const viewer = { role: "viewer", status: "active" } as const;
const editor = { role: "editor", status: "active" } as const;
const admin = { role: "admin", status: "active" } as const;
const acc = (method: string, path: string, user: any, signedIn = true) => decideAccess({ method, path, signedIn, user }).type;

test("chưa đăng nhập: mọi trang và API (trừ /login, /api/auth) bắt đăng nhập", () => {
  assert.equal(acc("GET", "/", null, false), "login");
  assert.equal(acc("GET", "/agents", null, false), "login");
  assert.equal(acc("POST", "/api/chat", null, false), "login");
  assert.equal(acc("GET", "/login", null, false), "allow");
  assert.equal(acc("POST", "/api/auth/signin/google", null, false), "allow");
});

test("có phiên nhưng không còn bản ghi người dùng: bắt đăng nhập lại", () => {
  assert.equal(acc("GET", "/", undefined), "login");
});

test("pending chỉ vào được /pending; blocked bị chặn hẳn", () => {
  const pending = { role: "viewer", status: "pending" } as const;
  assert.equal(acc("GET", "/agents", pending), "pending");
  assert.equal(acc("GET", "/api/topics", pending), "pending");
  assert.equal(acc("GET", "/pending", pending), "allow");
  assert.equal(acc("GET", "/", { role: "editor", status: "blocked" }), "blocked");
});

test("viewer xem được (GET) nhưng mọi thao tác ghi bị từ chối: chạy agent, chat, duyệt", () => {
  assert.equal(acc("GET", "/agents", viewer), "allow");
  assert.equal(acc("GET", "/api/chat", viewer), "allow");
  assert.deepEqual(decideAccess({ method: "POST", path: "/api/chat", signedIn: true, user: viewer }), { type: "forbidden", need: "editor" });
  assert.equal(acc("POST", "/api/topics", viewer), "forbidden");
  assert.equal(acc("PATCH", "/api/audit/x", viewer), "forbidden");
  assert.equal(acc("DELETE", "/api/topics/1", viewer), "forbidden");
});

test("editor dùng được mọi agent nhưng không vào được trang và API quản lý tài khoản", () => {
  assert.equal(acc("POST", "/api/chat", editor), "allow");
  assert.equal(acc("POST", "/api/post-audit", editor), "allow");
  assert.deepEqual(decideAccess({ method: "GET", path: "/admin/users", signedIn: true, user: editor }), { type: "forbidden", need: "admin" });
  assert.equal(acc("PATCH", "/api/admin/users", editor), "forbidden");
  assert.equal(acc("GET", "/api/admin/users", viewer), "forbidden");
});

test("admin vào được mọi nơi, kể cả quản lý tài khoản", () => {
  assert.equal(acc("GET", "/admin/users", admin), "allow");
  assert.equal(acc("PATCH", "/api/admin/users", admin), "allow");
  assert.equal(acc("POST", "/api/chat", admin), "allow");
});

test("đường dẫn giống tiền tố nhưng không phải /admin thì không bị coi là trang admin", () => {
  assert.equal(acc("GET", "/administrator", editor), "allow");
  assert.equal(acc("GET", "/loginx", null, false), "login");
});

test("Admin đổi tài khoản khác: chỉ Editor/Viewer và trạng thái hợp lệ; không gán Admin, không đụng tài khoản Admin", () => {
  const t = { email: "an@gmail.com" };
  assert.deepEqual(validateAdminChange(t, ADMIN, { role: "editor", status: "active" }), { ok: true, role: "editor", status: "active" });
  assert.deepEqual(validateAdminChange(t, ADMIN, { status: "blocked" }), { ok: true, status: "blocked" });
  assert.deepEqual(validateAdminChange(t, ADMIN, { role: "admin" }), { ok: false, error: "Chỉ có một Admin: không thể gán vai trò Admin" });
  assert.deepEqual(validateAdminChange({ email: ADMIN }, ADMIN, { role: "viewer" }), { ok: false, error: "Không thể thay đổi tài khoản Admin" });
  assert.deepEqual(validateAdminChange(t, ADMIN, { role: "root" }), { ok: false, error: "Vai trò không hợp lệ" });
  assert.deepEqual(validateAdminChange(t, ADMIN, { status: "deleted" }), { ok: false, error: "Trạng thái không hợp lệ" });
  assert.deepEqual(validateAdminChange(t, ADMIN, {}), { ok: false, error: "Không có gì để thay đổi" });
});
