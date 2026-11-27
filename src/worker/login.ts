// Chạy một lần: mở Chrome để bạn đăng nhập claude.ai, Google (Search Console) và WordPress.
import { getContext } from "./browser";

async function main() {
  const urls = [
    process.env.CLAUDE_WEB_URL || "https://claude.ai/new",
    "https://search.google.com/search-console",
    (process.env.WP_URL || "") + "/wp-admin",
  ].filter((u) => u.startsWith("http"));

  const c = await getContext();
  for (const u of urls) {
    const p = await c.newPage();
    await p.goto(u).catch(() => {});
  }
  console.log("Đăng nhập xong thì đóng cửa sổ Chrome. Profile được lưu lại.");
  c.on("close", () => process.exit(0));
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
