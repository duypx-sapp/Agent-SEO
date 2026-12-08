import type { Page } from "playwright";
import { withPage, waitForHuman, jitter } from "../browser";
import { isBridge, bridgeCall, WpPublishSchema, WpUpdatePostSchema } from "@/lib/bridge";
import { insertAfterSection } from "@/lib/postAudit";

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
export type PublishOpts = {
  category?: { key: string; wpName: string };
  images?: { marker: string; savedPath: string; alt: string; role: string }[];
};

export async function publishPost(title: string, html: string, log: (m: string) => void, metaDescription = "", opts: PublishOpts = {}): Promise<string> {
  if (isBridge()) {
    // maxAttempts=1: kết quả sai cấu trúc không được tự đăng lần hai (tránh bài trùng)
    const r = await bridgeCall("wp_publish", { title, html, metaDescription, category: opts.category, images: opts.images ?? [] }, WpPublishSchema, log, 25 * 60_000, 1);
    if (r.note) log(`Ghi chú đăng bài: ${r.note}`);
    if (typeof r.imagesUploaded === "number") log(`Ảnh đã chèn: ${r.imagesUploaded}/${opts.images?.length ?? 0}`);
    const norm = (s?: string) => (s || "").trim().toLowerCase();
    if (opts.category && norm(r.categoryUsed) !== norm(opts.category.wpName))
      throw new Error(`Bài ĐÃ đăng (${r.url}) nhưng danh mục chính không khớp: cần "${opts.category.wpName}", phiên Chrome báo "${r.categoryUsed || "không rõ"}". Sửa danh mục trong WordPress rồi kiểm tra URL, đừng bấm đăng lại.`);
    if (r.urlOk === false) throw new Error(`Bài ĐÃ đăng nhưng URL không mở được (${r.url}). Kiểm tra danh mục/permalink trong WordPress, đừng bấm đăng lại.`);
    return r.url;
  }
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

export type PostUpdate = { pageUrl: string; title?: string; insertions: { afterHeading: string; html: string }[] };
export type PostUpdateResult = { applied: string[]; failed: { afterHeading: string; reason: string }[]; titleApplied: boolean; before: string | null; viaRevision: boolean; note?: string };

/** Áp kế hoạch Audit Post lên bài: chèn nội dung vào cuối phần heading đã chỉ định (+ SEO title ở chế độ Chrome). */
export async function updatePost(u: PostUpdate, log: (m: string) => void): Promise<PostUpdateResult> {
  if (isBridge()) {
    // maxAttempts=1: không tự thử lại việc ghi để tránh chèn trùng
    const r = await bridgeCall("wp_update_post", { ...u }, WpUpdatePostSchema, log, 25 * 60_000, 1);
    return { applied: r.applied, failed: r.failed, titleApplied: !!r.titleApplied, before: r.beforeHtml ?? null, viaRevision: !r.beforeHtml, note: r.note };
  }
  const applied: string[] = [];
  const failed: { afterHeading: string; reason: string }[] = [];
  const r = await setContent(
    u.pageUrl,
    (before) => {
      let html = before;
      for (const ins of u.insertions) {
        const next = insertAfterSection(html, ins.afterHeading, ins.html);
        if (next) { html = next; applied.push(ins.afterHeading); } else failed.push({ afterHeading: ins.afterHeading, reason: "không tìm thấy heading" });
      }
      return applied.length ? html : null;
    },
    log
  );
  return { applied, failed, titleApplied: false, before: r.before, viaRevision: false, note: u.title ? "SEO title chỉ cập nhật được ở chế độ Chrome (worker:chrome)" : undefined };
}
