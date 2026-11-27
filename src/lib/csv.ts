// Nhập CSV từ Google Search Console (cột: trang, truy vấn, clicks, impressions, ctr, position; tiếng Anh/Việt).

export type GscCsvRow = { url: string; q: string; clicks: number; impressions: number; ctr: number; position: number };

function splitLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = "";
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === sep) { out.push(cur); cur = ""; }
    else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

const ALIAS: Record<string, string[]> = {
  url: ["page", "pages", "url", "top pages", "trang", "trang hàng đầu", "các trang hàng đầu"],
  q: ["query", "queries", "top queries", "truy vấn", "truy vấn hàng đầu", "các truy vấn hàng đầu", "keyword"],
  clicks: ["clicks", "số lần nhấp", "lượt nhấp"],
  impressions: ["impressions", "số lần hiển thị", "lượt hiển thị"],
  ctr: ["ctr", "tỷ lệ nhấp", "tỷ lệ nhấp (ctr)"],
  position: ["position", "average position", "vị trí", "vị trí trung bình"],
};

const toNum = (s: string) => {
  let t = s.replace("%", "").trim();
  if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, ""); // "1.200" kiểu vi = 1200
  // "1.234,5" (vi) hoặc "1,234.5" (en)
  const n = t.includes(",") && t.includes(".") ? (t.lastIndexOf(",") > t.lastIndexOf(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "")) : t.replace(",", ".");
  return Number(n) || 0;
};

export function parseGscCsv(text: string): GscCsvRow[] {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return [];
  const sep = [",", ";", "\t"].sort((a, b) => lines[0].split(b).length - lines[0].split(a).length)[0];
  const head = splitLine(lines[0], sep).map((h) => h.toLowerCase());
  const col: Record<string, number> = {};
  for (const [k, names] of Object.entries(ALIAS)) col[k] = head.findIndex((h) => names.includes(h));
  if (col.url < 0 || col.q < 0 || col.position < 0) throw new Error("CSV cần các cột: Trang, Truy vấn, Số lần hiển thị, Vị trí (xuất 'Trang + Truy vấn' từ GSC)");
  const rows: GscCsvRow[] = [];
  for (const line of lines.slice(1)) {
    const c = splitLine(line, sep);
    const ctrRaw = col.ctr >= 0 ? c[col.ctr] || "0" : "0";
    const ctrN = toNum(ctrRaw);
    rows.push({
      url: c[col.url],
      q: c[col.q],
      clicks: col.clicks >= 0 ? toNum(c[col.clicks] || "0") : 0,
      impressions: col.impressions >= 0 ? toNum(c[col.impressions] || "0") : 0,
      ctr: ctrRaw.includes("%") || ctrN > 1 ? ctrN / 100 : ctrN,
      position: toNum(c[col.position] || "0"),
    });
  }
  return rows.filter((r) => r.url?.startsWith("http") && r.q);
}
