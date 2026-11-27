import { PageDoc } from "./models";
import { MIN_POS, MAX_POS } from "./linkRules";

/** Chọn URL đích: từ khoá đang đứng Top 4–15, ưu tiên nhiều impression. */
export async function findTargets(projectId: any) {
  const pages = await PageDoc.find({ projectId }).lean();
  const targets: { url: string; keyword: string; position: number; impressions: number }[] = [];
  for (const p of pages as any[]) {
    const best = (p.queries || [])
      .filter((q: any) => q.position >= MIN_POS && q.position <= MAX_POS && q.impressions > 0)
      .sort((a: any, b: any) => b.impressions - a.impressions)[0];
    if (best) targets.push({ url: p.url, keyword: best.q, position: Math.round(best.position * 10) / 10, impressions: best.impressions });
  }
  return targets.sort((a, b) => b.impressions - a.impressions).slice(0, 30);
}
