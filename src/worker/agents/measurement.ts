import { z } from "zod";
import { Lesson, Measurement, Topic } from "@/lib/models";
import { deriveLessons } from "@/lib/pipeline";
import { askClaudeJson } from "../drivers/claudeWeb";
import { readGscQueries } from "../drivers/gsc";
import { readSerp } from "../drivers/serp";
import type { Ctx } from "./common";

const AiSchema = z.object({ cited: z.boolean().default(false), evidence: z.string().default("") });

/** 8 — Thu số liệu sau 7/30/90 ngày, sinh bài học và đẩy ngược về Research. */
export async function measure(ctx: Ctx) {
  const { topic, job, log } = ctx;
  const m: any = await Measurement.findById(job.input?.measurementId);
  if (!m) throw new Error("Measurement không tồn tại");
  const t = topic ?? (await Topic.findById(m.topicId));

  log(`Đọc Search Console cho ${m.pageUrl}`);
  const rows = await readGscQueries(m.pageUrl, log, m.window >= 90 ? 3 : 1);
  const imp = rows.reduce((s, r) => s + r.impressions, 0);
  const clicks = rows.reduce((s, r) => s + r.clicks, 0);
  const ranking = imp ? rows.reduce((s, r) => s + r.position * r.impressions, 0) / imp : null;

  // indexation: site:<url> trên Google
  let indexed = false;
  try {
    const s = await readSerp(`site:${m.pageUrl}`, log);
    indexed = s.organic.some((o) => o.url.replace(/\/$/, "") === m.pageUrl.replace(/\/$/, ""));
  } catch { /* giữ false */ }

  // AI Search visibility: hỏi chat AI trên web xem domain có được trích dẫn cho từ khoá không
  let aiVisibility = false;
  try {
    const host = new URL(m.pageUrl).hostname;
    const r = await askClaudeJson(
      `Tìm trên web câu hỏi: "${t?.keyword}". Trong các nguồn bạn trích dẫn có trang thuộc domain ${host} không? JSON: {"cited":true|false,"evidence":"url nếu có"}`,
      AiSchema,
      log
    );
    aiVisibility = r.cited;
  } catch (e: any) { log(`AI visibility: bỏ qua (${e.message})`); }

  const prev: any = await Measurement.findOne({ topicId: m.topicId, status: "collected", window: { $lt: m.window } }).sort({ window: -1 }).lean();
  const decay = !!prev?.impressions && imp < prev.impressions * 0.75;
  const prevQ = new Set<string>(prev?.queryExpansion || []);
  const expansion = rows.filter((r) => r.impressions >= 20 && r.q.toLowerCase() !== t?.keyword?.toLowerCase()).map((r) => r.q);

  Object.assign(m, { impressions: imp, traffic: clicks, ctr: imp ? clicks / imp : 0, ranking, indexed, decay, aiVisibility, queryExpansion: expansion.slice(0, 20), status: "collected" });
  await m.save();

  const lessons = deriveLessons({ window: m.window, ranking, impressions: imp, impressionsPrev: prev?.impressions, ctr: m.ctr, indexed, decay, aiVisibility });
  for (const l of lessons) {
    await Lesson.create({ pattern: `[${t?.keyword}] ${l.pattern}`, kind: l.kind, appliesTo: l.appliesTo, topicId: m.topicId });
    log(`Bài học: ${l.pattern}`);
  }
  // Vòng lặp: query mở rộng mới → Topic mới cho Research Agent
  if (lessons.some((l) => l.kind === "new_research") || expansion.some((q) => !prevQ.has(q))) {
    for (const q of expansion.filter((q) => !prevQ.has(q)).slice(0, 3)) {
      if (!(await Topic.exists({ projectId: t.projectId, keyword: q }))) {
        await Topic.create({ projectId: t.projectId, keyword: q, auto: false, note: `Tự động từ Measurement (${t.keyword}, ${m.window} ngày)` });
        log(`Tạo Topic nghiên cứu mới: ${q}`);
      }
    }
  }
}
