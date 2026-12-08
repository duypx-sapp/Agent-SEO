// CLI brain map: npx tsx scripts/brain.ts verify <sản phẩm|all> | card <sản phẩm> <vai trò> | stats
import { BrainSchema, BRAIN_DIR, brainCard, listBrains, loadBrain, verifyBrain, type BrainView } from "../src/lib/brain";
import fs from "node:fs";
import path from "node:path";

async function main() {
  const [cmd, arg, view] = process.argv.slice(2);
  if (cmd === "verify") {
    const targets = !arg || arg === "all" ? listBrains() : [arg];
    if (!targets.length) { console.log("Chưa có brain map nào trong knowledge/_brain/"); process.exitCode = 1; return; }
    for (const p of targets) {
      const f = path.join(BRAIN_DIR(), `${p}.json`);
      if (!fs.existsSync(f)) { console.log(`✖ ${p}: không có file ${f}`); process.exitCode = 1; continue; }
      const parsed = BrainSchema.safeParse(JSON.parse(fs.readFileSync(f, "utf8")));
      if (!parsed.success) { console.log(`✖ ${p}: sai lược đồ\n  ` + parsed.error.issues.slice(0, 8).map((i) => `${i.path.join(".")}: ${i.message}`).join("\n  ")); process.exitCode = 1; continue; }
      const r = verifyBrain(parsed.data);
      console.log(`${r.ok ? "✔" : "✖"} ${p}: ${r.stats.facts} fact, ${r.stats.quotesOk}/${r.stats.quotes} trích dẫn khớp nguyên văn, ${r.stats.entities} thực thể, ${r.stats.intents} intent`);
      r.errors.slice(0, 40).forEach((e) => console.log("   LỖI: " + e));
      if (r.errors.length > 40) console.log(`   … và ${r.errors.length - 40} lỗi nữa`);
      r.warnings.forEach((w) => console.log("   cảnh báo: " + w));
      if (!r.ok) process.exitCode = 1;
    }
  } else if (cmd === "card") {
    const b = loadBrain(arg);
    if (!b) { console.log("không có/không hợp lệ: " + arg); process.exitCode = 1; return; }
    const out = brainCard(b, (view || "writer") as BrainView);
    console.log(out + `\n\n(${out.length} ký tự)`);
  } else if (cmd === "stats") {
    for (const p of listBrains()) { const b = loadBrain(p); console.log(p, b ? `${b.facts.length} fact, ${b.intents.length} intent, ${b.entities.length} thực thể, ${b.gaps.length} khoảng trống` : "KHÔNG HỢP LỆ"); }
  } else console.log("Dùng: verify <sản phẩm|all> | card <sản phẩm> <vai trò> | stats");
}
main();
