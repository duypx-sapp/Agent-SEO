import { PageDoc } from "@/lib/models";
import { matchGa4, pickSyncTargets } from "@/lib/searchSync";
import { readGscPages, readGscQueries } from "../drivers/gsc";
import { readGa4Pages } from "../drivers/ga4";
import { NeedsHuman } from "@/lib/errors";
import { categoryOf, inCategory, pathPrefixOf } from "@/lib/categories";
import type { Ctx } from "./common";

/**
 * Đồng bộ dữ liệu cho hai Agent Audit, đọc thẳng từ Search Console và GA4 qua Chrome (thay cho nhập CSV tay):
 * 1) danh sách trang + chỉ số từ GSC; 2) truy vấn chi tiết cho các URL Top 4–20 có hiển thị cao; 3) GA4 (lượng truy cập tự nhiên) ghép theo đường dẫn.
 * GSC lỗi → job lỗi (không có dữ liệu thì Audit vô nghĩa). GA4 lỗi → chỉ cảnh báo, vẫn giữ dữ liệu GSC.
 */
export async function syncSearchData(ctx: Ctx) {
  const { project, log, job } = ctx;
  const months = 3;
  // Chuyên mục blog (CMA, CFA…) hoặc trống = tất cả: chỉ đọc và cập nhật các trang thuộc chuyên mục đó.
  const category = String(job.input?.category ?? "");
  const prefix = pathPrefixOf(category);
  const catLabel = categoryOf(category)?.label;
  const minImpr = Number(process.env.POST_AUDIT_MIN_IMPRESSIONS ?? 50) || 50;
  const maxPages = Math.max(1, Number(process.env.GSC_SYNC_MAX_PAGES ?? 20) || 20);
  const host = (() => { try { return new URL(process.env.WP_URL || "").hostname; } catch { return undefined; } })();
  const now = new Date();

  log(prefix ? `Chuyên mục ${catLabel}: chỉ đọc trang có đường dẫn ${prefix}` : "Tất cả chuyên mục");
  log(`Đọc danh sách trang từ Search Console (${months} tháng)…`);
  const allPages = await readGscPages(log, months, 500, prefix);
  const pages = allPages.filter((r) => inCategory(r.url, category)); // lọc lại phòng khi bộ lọc của GSC không áp dụng
  if (pages.length < allPages.length) log(`Bỏ ${allPages.length - pages.length} trang ngoài chuyên mục`);
  if (!pages.length) throw new Error(prefix ? `Search Console không có trang nào thuộc chuyên mục ${catLabel} (${prefix}): kiểm tra đường dẫn chuyên mục và GSC_PROPERTY` : "Search Console không trả về trang nào: kiểm tra GSC_PROPERTY và việc đăng nhập Chrome");
  for (const r of pages)
    await PageDoc.updateOne(
      { projectId: project._id, url: r.url },
      { $set: { metrics: { clicks: r.clicks, impressions: r.impressions, ctr: r.ctr, position: r.position }, syncedAt: now }, $setOnInsert: { title: "", queries: [] } },
      { upsert: true }
    );
  log(`Đã lưu ${pages.length} trang`);

  const targets = pickSyncTargets(pages, { minImpressions: minImpr, max: maxPages, host });
  log(`${targets.length} URL vị trí 4–20 và hiển thị ≥ ${minImpr}: đọc truy vấn chi tiết`);
  let done = 0;
  for (const t of targets) {
    log(`Truy vấn của ${t.url} (vị trí ${t.position.toFixed(1)}, ${t.impressions} hiển thị)`);
    try {
      const qs = await readGscQueries(t.url, log, months);
      await PageDoc.updateOne({ projectId: project._id, url: t.url }, { $set: { queries: qs.map((q) => ({ q: q.q, position: q.position, impressions: q.impressions, clicks: q.clicks, ctr: q.ctr })), syncedAt: now } });
      done++;
    } catch (e: any) {
      if (e instanceof NeedsHuman) throw e; // chưa đăng nhập: dừng để người xử lý
      log(`⚠ bỏ qua ${t.url}: ${e.message}`);
    }
  }
  log(`Đã đọc truy vấn của ${done}/${targets.length} URL`);

  if (!(process.env.GA4_PROPERTY_ID || "").trim()) {
    log("GA4_PROPERTY_ID chưa đặt: bỏ qua GA4");
    return;
  }
  try {
    log("Đọc GA4 (Trang và màn hình, lượng truy cập tự nhiên)…");
    const g = await readGa4Pages(log, months, 300);
    const docs: any[] = (await PageDoc.find({ projectId: project._id }).select("url").lean()).filter((d: any) => inCategory(d.url, category));
    const matched = matchGa4(docs.map((d) => d.url), g.rows);
    for (const [url, m] of matched)
      await PageDoc.updateOne({ projectId: project._id, url }, { $set: { ga4: { ...m, organic: g.organicApplied, at: now } } });
    log(`GA4: ghép được ${matched.size}/${g.rows.length} dòng vào trang của website${g.organicApplied ? " (đã lọc Organic Search)" : " (KHÔNG lọc được Organic Search: là dữ liệu mọi kênh)"}${g.note ? ` — ${g.note}` : ""}`);
  } catch (e: any) {
    if (e instanceof NeedsHuman) throw e;
    log(`⚠ GA4 lỗi, giữ dữ liệu GSC: ${e.message}`);
  }
}
