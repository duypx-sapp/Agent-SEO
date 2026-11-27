import type { Page } from "playwright";
import { withPage, waitForHuman, jitter } from "../browser";

const WP = () => (process.env.WP_URL || "").replace(/\/$/, "");

async function openEditor(page: Page, pageUrl: string, log: (m: string) => void) {
  await page.goto(pageUrl, { waitUntil: "domcontentloaded" });
  // admin bar (đã đăng nhập) có link "Edit"
  const edit = page.locator("#wp-admin-bar-edit a").first();
  await waitForHuman(page, async () => (await edit.count()) > 0, "Đăng nhập WordPress (admin bar chưa hiện)", log);
  const href = await edit.getAttribute("href");
  if (!href) throw new Error("Không tìm thấy link Edit cho " + pageUrl);
  await page.goto(href, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => (window as any).wp?.data?.select("core/editor")?.getCurrentPostId?.(), null, { timeout: 60_000 });
  // tắt welcome guide của Gutenberg
  await page.evaluate(() => (window as any).wp.data.dispatch("core/preferences")?.set?.("core/edit-post", "welcomeGuide", false));
}

/** Đọc nội dung (block markup) hiện tại của bài qua Gutenberg data store. */
export async function getContent(pageUrl: string, log: (m: string) => void): Promise<string> {
  return withPage(async (page) => {
    await openEditor(page, pageUrl, log);
    return page.evaluate(() => (window as any).wp.data.select("core/editor").getEditedPostContent() as string);
  });
}

/** Ghi nội dung mới và lưu (tạo revision của WordPress). Trả về nội dung trước khi sửa. */
export async function setContent(pageUrl: string, transform: (before: string) => string | null, log: (m: string) => void) {
  return withPage(async (page) => {
    await openEditor(page, pageUrl, log);
    const before = await page.evaluate(() => (window as any).wp.data.select("core/editor").getEditedPostContent() as string);
    const after = transform(before);
    if (after == null || after === before) return { before, after: null as string | null };
    await jitter();
    await page.evaluate(async (content) => {
      const d = (window as any).wp.data;
      d.dispatch("core/editor").editPost({ content });
      await d.dispatch("core/editor").savePost();
    }, after);
    await page.waitForFunction(() => !(window as any).wp.data.select("core/editor").isSavingPost(), null, { timeout: 60_000 });
    return { before, after };
  });
}

/** Đăng bài mới (html là nội dung). Trả về permalink. */
export async function publishPost(title: string, html: string, log: (m: string) => void): Promise<string> {
  return withPage(async (page) => {
    await page.goto(`${WP()}/wp-admin/post-new.php`, { waitUntil: "domcontentloaded" });
    await waitForHuman(page, async () => !page.url().includes("wp-login"), "Đăng nhập WordPress", log);
    await page.waitForFunction(() => (window as any).wp?.data?.select("core/editor")?.getCurrentPostId?.(), null, { timeout: 60_000 });
    await page.evaluate(() => (window as any).wp.data.dispatch("core/preferences")?.set?.("core/edit-post", "welcomeGuide", false));
    await page.evaluate(
      async ({ title, html }) => {
        const d = (window as any).wp.data;
        const blocks = (window as any).wp.blocks.parse(html);
        d.dispatch("core/block-editor").resetBlocks(blocks);
        d.dispatch("core/editor").editPost({ title, status: "publish" });
        await d.dispatch("core/editor").savePost();
      },
      { title, html }
    );
    await page.waitForFunction(() => !(window as any).wp.data.select("core/editor").isSavingPost(), null, { timeout: 60_000 });
    return page.evaluate(() => (window as any).wp.data.select("core/editor").getPermalink() as string);
  });
}
