import { chromium, type BrowserContext, type Page } from "playwright";
import path from "node:path";
import { NeedsHuman } from "@/lib/errors";

let ctx: BrowserContext | null = null;

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export const jitter = (min = 600, max = 1600) => sleep(min + Math.random() * (max - min));

/** Mở Chrome với profile bền vững: đăng nhập claude.ai / Google / WordPress một lần, dùng lại mãi. */
export async function getContext(): Promise<BrowserContext> {
  if (ctx) return ctx;
  const dir = path.resolve(process.env.CHROME_PROFILE_DIR || "./.browser-profile");
  const opts = { headless: process.env.HEADLESS === "true", viewport: { width: 1280, height: 860 } };
  try {
    ctx = await chromium.launchPersistentContext(dir, { ...opts, channel: "chrome" });
  } catch {
    ctx = await chromium.launchPersistentContext(dir, opts); // fallback: chromium của Playwright
  }
  ctx.on("close", () => {
    ctx = null;
  });
  return ctx;
}

export async function closeContext() {
  if (ctx) await ctx.close().catch(() => {});
  ctx = null;
}

export async function withPage<T>(fn: (p: Page) => Promise<T>): Promise<T> {
  const c = await getContext();
  const page = await c.newPage();
  try {
    return await fn(page);
  } finally {
    await page.close().catch(() => {});
  }
}

export { NeedsHuman };

/** Human-in-the-loop: nếu `ready()` chưa đúng (cần đăng nhập, captcha...), giữ tab mở và chờ người xử lý. */
export async function waitForHuman(
  page: Page,
  ready: () => Promise<boolean>,
  reason: string,
  log: (m: string) => void,
  timeoutMs = 5 * 60_000
) {
  if (await ready().catch(() => false)) return;
  log(`⏸ Cần thao tác tay: ${reason} (chờ tối đa ${Math.round(timeoutMs / 60000)} phút)`);
  await page.bringToFront().catch(() => {});
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    await sleep(2000);
    if (await ready().catch(() => false)) {
      log("▶ Tiếp tục");
      return;
    }
  }
  throw new NeedsHuman(reason);
}

/** Lấy JSON đầu tiên cân đối ngoặc trong văn bản (kể cả khi nằm trong ```json). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidates = [fenced?.[1], text].filter(Boolean) as string[];
  for (const c of candidates) {
    const start = c.search(/[\[{]/);
    if (start < 0) continue;
    const open = c[start];
    const close = open === "{" ? "}" : "]";
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let i = start; i < c.length; i++) {
      const ch = c[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === "\\") esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') inStr = true;
      else if (ch === open) depth++;
      else if (ch === close && --depth === 0) {
        try {
          return JSON.parse(c.slice(start, i + 1));
        } catch {
          break;
        }
      }
    }
  }
  throw new Error("Không tìm thấy JSON hợp lệ trong câu trả lời");
}
