import type { Page } from "playwright";
import type { ZodType } from "zod";
import { withPage, waitForHuman, extractJson, sleep, jitter } from "../browser";
import { isBridge, bridgeCall } from "@/lib/bridge";

// Selector tập trung một chỗ — nếu claude.ai đổi giao diện, chỉ sửa ở đây.
const SEL = {
  editor: 'div[contenteditable="true"], textarea',
  stop: 'button[aria-label*="Stop" i], button[aria-label*="Dừng" i]',
  assistant: '[data-testid="assistant-message"], .font-claude-response, [data-is-streaming]',
};

async function lastReply(page: Page): Promise<string> {
  const n = await page.locator(SEL.assistant).count();
  if (!n) return "";
  return (await page.locator(SEL.assistant).nth(n - 1).innerText().catch(() => "")) || "";
}

/** Gửi một prompt vào cuộc hội thoại MỚI trên claude.ai và trả về văn bản trả lời. */
export async function askClaudeWeb(prompt: string, log: (m: string) => void, timeoutMs = 6 * 60_000): Promise<string> {
  return withPage(async (page) => {
    await page.goto(process.env.CLAUDE_WEB_URL || "https://claude.ai/new", { waitUntil: "domcontentloaded" });
    await waitForHuman(page, async () => await page.locator(SEL.editor).first().isVisible(), "Đăng nhập claude.ai", log);
    await jitter();
    const box = page.locator(SEL.editor).first();
    await box.click();
    await box.fill(prompt);
    await jitter(300, 800);
    await page.keyboard.press("Enter");
    log("→ Đã gửi prompt tới claude.ai, đang chờ trả lời…");

    const end = Date.now() + timeoutMs;
    let last = "";
    let stableSince = Date.now();
    await sleep(4000);
    while (Date.now() < end) {
      await sleep(1500);
      const streaming = await page.locator(SEL.stop).first().isVisible().catch(() => false);
      const text = await lastReply(page);
      if (text !== last) {
        last = text;
        stableSince = Date.now();
      }
      if (!streaming && last && Date.now() - stableSince > 4000) return last;
    }
    throw new Error("claude.ai không trả lời trong thời gian cho phép");
  });
}

/** Hỏi và ép kết quả đúng schema; thử lại 1 lần nếu JSON sai. */
export async function askClaudeJson<T>(prompt: string, schema: ZodType<T, any, any>, log: (m: string) => void, opts: { skill?: string } = {}): Promise<T> {
  const suffix = "\n\nChỉ trả lời bằng MỘT khối JSON hợp lệ (trong ```json), không giải thích thêm.";
  if (isBridge()) return bridgeCall("ask", { prompt: prompt + suffix, ...(opts.skill ? { skill: opts.skill } : {}) }, schema, log);
  let lastErr = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const extra = attempt ? `\n\n(Lần trước JSON sai: ${lastErr}. Hãy sửa.)` : "";
    const text = await askClaudeWeb(prompt + suffix + extra, log);
    try {
      return schema.parse(extractJson(text));
    } catch (e: any) {
      lastErr = String(e?.message || e).slice(0, 300);
      log(`⚠ JSON chưa hợp lệ: ${lastErr}`);
    }
  }
  throw new Error("Claude trả JSON không đúng schema sau 2 lần: " + lastErr);
}
