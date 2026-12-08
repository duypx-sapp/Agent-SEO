import { withPage, waitForHuman, jitter } from "../browser";
import { isBridge, bridgeCall, SerpResultSchema } from "@/lib/bridge";

export type SerpResult = {
  keyword: string;
  organic: { position: number; title: string; url: string; snippet: string }[];
  paa: string[];
  related: string[];
  features: string[];
};

/** Mở Google trong tab thật, đọc SERP. Nếu gặp captcha → dừng chờ người giải. */
export async function readSerp(keyword: string, log: (m: string) => void): Promise<SerpResult> {
  if (isBridge()) return bridgeCall("serp", { keyword }, SerpResultSchema, log);
  return withPage(async (page) => {
    await page.goto(`https://www.google.com/search?q=${encodeURIComponent(keyword)}&hl=vi&gl=vn&num=10`, {
      waitUntil: "domcontentloaded",
    });
    await waitForHuman(
      page,
      async () => !page.url().includes("/sorry/") && (await page.locator("#search, #rso").count()) > 0,
      "Giải captcha Google",
      log
    );
    await jitter();
    const data = await page.evaluate(() => {
      const organic: { position: number; title: string; url: string; snippet: string }[] = [];
      document.querySelectorAll("#rso a:has(h3)").forEach((a) => {
        const h3 = a.querySelector("h3");
        const href = (a as HTMLAnchorElement).href;
        if (!h3 || !href.startsWith("http") || href.includes("google.com/search")) return;
        const box = a.closest("div[data-hveid], div.g") as HTMLElement | null;
        const snippet = (box?.querySelector("div.VwiC3b, div[style*='-webkit-line-clamp']") as HTMLElement | null)?.innerText || "";
        if (!organic.some((o) => o.url === href))
          organic.push({ position: organic.length + 1, title: h3.textContent || "", url: href, snippet });
      });
      const paa = Array.from(document.querySelectorAll("div[data-q]"))
        .map((e) => e.getAttribute("data-q") || "")
        .filter(Boolean);
      const related = Array.from(document.querySelectorAll("#botstuff a"))
        .map((e) => (e as HTMLElement).innerText.trim())
        .filter((t) => t.length > 3 && t.length < 90);
      const features: string[] = [];
      if (paa.length) features.push("People Also Ask");
      if (document.querySelector("[data-attrid='FeaturedSnippet'], .xpdopen")) features.push("Featured Snippet");
      if (document.querySelector("g-scrolling-carousel")) features.push("Video/Carousel");
      return { organic: organic.slice(0, 10), paa, related, features };
    });
    return {
      keyword,
      organic: data.organic,
      paa: [...new Set(data.paa)].slice(0, 10),
      related: [...new Set(data.related)].slice(0, 10),
      features: data.features,
    };
  });
}
