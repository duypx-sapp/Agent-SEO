import { z } from "zod";
import { ChangeLog, LinkProposal, PageDoc, PostAudit } from "@/lib/models";
import { insertLink, pageKey, validateProposals, MAX_LINKS_PER_PAGE, MIN_POS, MAX_POS, type SourcePage } from "@/lib/linkRules";
import { askClaudeJson } from "../drivers/claudeWeb";
import { readPage } from "../drivers/pageReader";
import { setContent } from "../drivers/wordpress";
import { isBridge, bridgeCall, WpEditSchema, WpRollbackSchema } from "@/lib/bridge";
import { findTargets } from "@/lib/auditTargets";
import { J, str, type Ctx } from "./common";
import { NeedsHuman } from "@/lib/errors";

/** Lỗi tạm thời (chưa có phiên Chrome nhận việc, hết hạn chờ, cần người xử lý): đề xuất giữ nguyên "approved" để thử lại, không đánh failed. */
const isTransient = (e: any) => e instanceof NeedsHuman || /quá thời gian chờ|chưa có phiên|timeout/i.test(String(e?.message ?? e));

/** Cùng website với WP_URL thì mới sửa được qua WordPress (bỏ knowledge.*, lms-pro.*…). */
const wpHost = () => { try { return new URL(process.env.WP_URL || "").hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
const onWp = (url: string) => { const h = wpHost(); if (!h) return true; try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase() === h; } catch { return false; } };

const MAX_SOURCES_PER_RUN = 12;

const ProposalSchema = z.object({
  links: z
    .array(z.object({ targetUrl: str, anchor: str, keyword: str, context: str }))
    .default([]),
});

/** 2.3 — Phân tích, đề xuất (KHÔNG sửa gì), chờ phê duyệt. */
export async function auditPropose(ctx: Ctx) {
  const { project, log } = ctx;
  const targets = await findTargets(project._id);
  if (!targets.length) throw new Error("Chưa có URL Top 4–15 — hãy nhập CSV Google Search Console ở trang Audit.");
  log(`${targets.length} URL đích tiềm năng (Top ${MIN_POS}–${MAX_POS})`);

  const pages = (await PageDoc.find({ projectId: project._id }).lean()) as any[];
  // ưu tiên đọc các bài chưa link tới nhiều đích
  const sources = pages.filter((p) => onWp(p.url)).slice(0, MAX_SOURCES_PER_RUN);
  const loaded = new Map<string, SourcePage>();
  const batch = new Date().toISOString();
  const all: any[] = [];

  for (const s of sources) {
    log(`Đọc bài nguồn: ${s.url}`);
    const info = await readPage(s.url, { log });
    if (info.error || !info.paragraphs.length) { log(`  bỏ qua (${info.error || "không có nội dung"})`); continue; }
    const sp: SourcePage = { url: s.url, title: info.title, paragraphs: info.paragraphs, existingLinks: info.links };
    loaded.set(pageKey(s.url), sp);

    const cand = targets.filter((t) => pageKey(t.url) !== pageKey(s.url) && !info.links.some((l) => pageKey(l.href) === pageKey(t.url)));
    if (!cand.length) continue;
    const prompt = `Bạn là Audit Internal Link Agent. Tìm đoạn nội dung CÓ NGỮ CẢNH PHÙ HỢP trong bài nguồn để đặt internal link tới các URL đích.
Yêu cầu: tối đa ${MAX_LINKS_PER_PAGE} link; anchor tự nhiên, đúng ngữ cảnh, không nhồi từ khoá; anchor phải là cụm từ CÓ SẴN NGUYÊN VĂN trong đoạn (KHÔNG sửa nội dung để ép chèn); không dùng đoạn mở đầu (đoạn số 0); không đè lên link hiện có; mỗi URL đích tối đa 1 lần; không link tới chính bài.
BÀI NGUỒN: ${s.url}
Các đoạn (đánh số): ${J(info.paragraphs.slice(0, 40).map((t, i) => `${i}: ${t}`), 9000)}
Link hiện có (không đè): ${J(info.links.slice(0, 40))}
URL đích (từ khoá đang đứng Top ${MIN_POS}–${MAX_POS}): ${J(cand)}
Nếu không có chỗ phù hợp, trả links rỗng.
JSON: {"links":[{"targetUrl":"","anchor":"cụm nguyên văn","keyword":"từ khoá của URL đích","context":"nguyên văn đoạn chứa anchor"}]}`;
    const out = await askClaudeJson(prompt, ProposalSchema, log);
    for (const l of out.links) {
      const t = cand.find((c) => pageKey(c.url) === pageKey(l.targetUrl));
      all.push({ sourceUrl: s.url, targetUrl: l.targetUrl, anchor: l.anchor, keyword: l.keyword || t?.keyword || "", position: t?.position ?? 0, context: l.context });
    }
  }

  const { accepted, rejected } = validateProposals(all, loaded);
  rejected.forEach((r) => log(`✗ loại: ${r.proposal.anchor} → ${r.proposal.targetUrl} (${r.reason})`));
  if (accepted.length) await LinkProposal.insertMany(accepted.map((a) => ({ ...a, projectId: project._id, batch })));
  log(`Đề xuất ${accepted.length} link (loại ${rejected.length}). Chờ phê duyệt ở trang Audit.`);
}

/** Thực hiện các đề xuất đã duyệt, ghi ChangeLog (before/after) để khôi phục. */
export async function auditApply(ctx: Ctx) {
  const { project, log } = ctx;
  const approved = (await LinkProposal.find({ projectId: project._id, status: "approved" }).lean()) as any[];
  const bySource = new Map<string, any[]>();
  approved.forEach((p) => bySource.set(p.sourceUrl, [...(bySource.get(p.sourceUrl) || []), p]));

  for (const [url, props] of bySource) {
    log(`Sửa ${url} (${props.length} link)`);
    const applied: any[] = [];
    try {
      if (isBridge()) {
        const r = await bridgeCall("wp_edit", { pageUrl: url, links: props.map((p) => ({ anchor: p.anchor, href: p.targetUrl, context: p.context })) }, WpEditSchema, log);
        const ok = new Set(r.applied);
        const done = props.filter((p) => ok.has(p.anchor));
        const bad = props.filter((p) => !ok.has(p.anchor));
        const why = new Map(r.failed.map((f) => [f.anchor, f.reason]));
        r.failed.forEach((f) => log(`✗ không chèn được "${f.anchor}": ${f.reason}`));
        if (done.length) {
          await ChangeLog.create({ pageUrl: url, proposalId: done[0]._id, before: r.beforeHtml ?? "", after: "", viaRevision: !r.beforeHtml });
          await LinkProposal.updateMany({ _id: { $in: done.map((d) => d._id) } }, { status: "applied" });
        }
        for (const d of bad) await LinkProposal.updateOne({ _id: d._id }, { status: "failed", error: why.get(d.anchor) || "Không chèn được (không thấy anchor trong bài hoặc đã nằm trong link)" });
        continue;
      }
      const r = await setContent(
        url,
        (before) => {
          let html = before;
          for (const p of props) {
            const next = insertLink(html, p.anchor, p.targetUrl);
            if (next) { html = next; applied.push(p); }
          }
          return applied.length ? html : null;
        },
        log
      );
      if (r.after) {
        await ChangeLog.create({ pageUrl: url, proposalId: applied[0]._id, before: r.before, after: r.after });
        await LinkProposal.updateMany({ _id: { $in: applied.map((a) => a._id) } }, { status: "applied" });
      }
      const skipped = props.filter((p) => !applied.includes(p));
      if (skipped.length) await LinkProposal.updateMany({ _id: { $in: skipped.map((a) => a._id) } }, { status: "failed", error: "Không thấy anchor trong nội dung bài hoặc đã nằm trong link" });
    } catch (e: any) {
      log(`✗ lỗi khi sửa ${url}: ${e.message}`);
      if (isTransient(e)) {
        // chưa có phiên /seo-worker: giữ approved, ghi chú để bấm "Thực hiện" lại sau khi mở phiên
        await LinkProposal.updateMany({ _id: { $in: props.map((a) => a._id) } }, { error: "Chưa áp dụng được: chưa có phiên Chrome (/seo-worker). Mở phiên rồi bấm Thực hiện lại." });
      } else {
        await LinkProposal.updateMany({ _id: { $in: props.map((a) => a._id) } }, { status: "failed", error: String(e.message).slice(0, 200) });
      }
    }
  }
}

export async function auditRollback(ctx: Ctx) {
  const { job, log } = ctx;
  const change: any = await ChangeLog.findById(job.input?.changeLogId);
  if (!change || change.rolledBack) throw new Error("ChangeLog không tồn tại hoặc đã rollback");
  if (isBridge()) {
    const r = await bridgeCall("wp_rollback", { pageUrl: change.pageUrl, beforeHtml: change.before || undefined, editedAt: change.createdAt }, WpRollbackSchema, log);
    if (!r.ok) throw new Error("Phiên Claude Code báo chưa khôi phục được: " + (r.note || ""));
  } else {
    await setContent(change.pageUrl, () => change.before, log);
  }
  change.rolledBack = true;
  await change.save();
  if (change.kind === "post_audit") await PostAudit.updateMany({ changeLogId: change._id, status: "applied" }, { status: "rolled_back" });
  else await LinkProposal.updateMany({ sourceUrl: change.pageUrl, status: "applied" }, { status: "rolled_back" });
  log(`Đã khôi phục ${change.pageUrl}`);
}
