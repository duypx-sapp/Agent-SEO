import { withPage, jitter } from "../browser";
import { isBridge, bridgeCall, PageInfoSchema } from "@/lib/bridge";
import { NeedsHuman } from "@/lib/errors";

export type PageInfo = {
  url: string;
  title: string;
  h1: string;
  headings: { level: number; text: string }[];
  wordCount: number;
  paragraphs: string[];
  links: { href: string; anchor: string }[];
  schemaTypes: string[];
  modified?: string;
  error?: string;
};

/** Mở một URL (đối thủ hoặc bài của mình) và trích cấu trúc. */
export async function readPage(
  url: string,
  opts: { light?: boolean; log?: (m: string) => void } = {}
): Promise<PageInfo> {
  if (isBridge()) {
    try {
      const r = await bridgeCall("page", { url, light: !!opts.light }, PageInfoSchema, opts.log ?? (() => {}));
      return { ...r, url: r.url || url };
    } catch (e: any) {
      if (e instanceof NeedsHuman) throw e;
      return { url, title: "", h1: "", headings: [], wordCount: 0, paragraphs: [], links: [], schemaTypes: [], error: String(e.message).slice(0, 200) };
    }
  }
  return withPage(async (page) => {
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
      await jitter(800, 1800);
      return await page.evaluate((u) => {
        const root = (document.querySelector("article, main, .entry-content") || document.body) as HTMLElement;
        const paragraphs = Array.from(root.querySelectorAll("p"))
          .map((p) => (p as HTMLElement).innerText.trim())
          .filter((t) => t.length > 30);
        const schemaTypes: string[] = [];
        document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
          try {
            const j = JSON.parse(s.textContent || "");
            const nodes = Array.isArray(j) ? j : [j, ...(j["@graph"] || [])];
            nodes.forEach((n: any) => n?.["@type"] && schemaTypes.push(([] as string[]).concat(n["@type"]).join("/")));
          } catch {
            /* bỏ qua JSON-LD hỏng */
          }
        });
        const meta = (n: string) =>
          document.querySelector(`meta[property="${n}"], meta[name="${n}"]`)?.getAttribute("content") || undefined;
        return {
          url: u,
          title: document.title,
          h1: document.querySelector("h1")?.textContent?.trim() || "",
          headings: Array.from(root.querySelectorAll("h2,h3")).map((h) => ({
            level: Number(h.tagName[1]),
            text: (h as HTMLElement).innerText.trim(),
          })),
          wordCount: root.innerText.split(/\s+/).filter(Boolean).length,
          paragraphs,
          links: Array.from(root.querySelectorAll("a[href]"))
            .map((a) => ({ href: (a as HTMLAnchorElement).href, anchor: (a as HTMLElement).innerText.trim() }))
            .filter((l) => l.anchor),
          schemaTypes,
          modified: meta("article:modified_time") || meta("og:updated_time"),
        };
      }, url);
    } catch (e: any) {
      return {
        url, title: "", h1: "", headings: [], wordCount: 0, paragraphs: [], links: [], schemaTypes: [],
        error: String(e.message).slice(0, 200),
      };
    }
  });
}
