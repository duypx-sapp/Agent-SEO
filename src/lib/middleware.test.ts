import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { config, middleware } from "../middleware";

const req = (auth?: string) => new NextRequest("https://app.example.com/chat", { headers: auth ? { authorization: auth } : {} });
const basic = (u: string, p: string) => "Basic " + Buffer.from(`${u}:${p}`).toString("base64");

test("chưa đặt DASHBOARD_PASSWORD thì không chặn (chạy local)", () => {
  delete process.env.DASHBOARD_PASSWORD;
  assert.equal(middleware(req()).status, 200);
});

test("đã đặt mật khẩu: thiếu hoặc sai thông tin bị từ chối 401 kèm yêu cầu đăng nhập", () => {
  process.env.DASHBOARD_PASSWORD = "mat:khau"; // có dấu ':' trong mật khẩu vẫn phải khớp
  delete process.env.DASHBOARD_USER;
  const none = middleware(req());
  assert.equal(none.status, 401);
  assert.match(none.headers.get("www-authenticate") ?? "", /^Basic realm=/);
  assert.equal(middleware(req(basic("admin", "sai"))).status, 401);
  assert.equal(middleware(req(basic("khac", "mat:khau"))).status, 401);
  assert.equal(middleware(req("Basic ###khong-phai-base64")).status, 401);
});

test("đúng thông tin thì cho qua; DASHBOARD_USER đổi được tên đăng nhập", () => {
  process.env.DASHBOARD_PASSWORD = "mat:khau";
  assert.equal(middleware(req(basic("admin", "mat:khau"))).status, 200);
  process.env.DASHBOARD_USER = "duy";
  assert.equal(middleware(req(basic("admin", "mat:khau"))).status, 401);
  assert.equal(middleware(req(basic("duy", "mat:khau"))).status, 200);
});

test("matcher bỏ qua /api/bridge (dùng BRIDGE_TOKEN) nhưng phủ các trang và API còn lại", () => {
  const re = new RegExp("^" + config.matcher[0] + "$");
  assert.equal(re.test("/api/bridge/next"), false);
  assert.equal(re.test("/_next/static/x.js"), false);
  assert.equal(re.test("/chat"), true);
  assert.equal(re.test("/api/post-audit"), true);
});
