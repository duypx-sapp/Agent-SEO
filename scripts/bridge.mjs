#!/usr/bin/env node
// Công cụ dòng lệnh cho phiên Claude Code (claude --chrome) nhận/trả việc từ SEO Operating System.
//   node scripts/bridge.mjs next [--wait 45]
//   node scripts/bridge.mjs done <id> [file-kết-quả.json]
//   node scripts/bridge.mjs fail <id> "lý do" [--human]
import fs from "node:fs";
import path from "node:path";

const BASE = (process.env.BRIDGE_URL || "http://localhost:3000").replace(/\/$/, "");
const headers = { "content-type": "application/json", ...(process.env.BRIDGE_TOKEN ? { "x-bridge-token": process.env.BRIDGE_TOKEN } : {}) };
const dir = path.resolve(".bridge");
fs.mkdirSync(dir, { recursive: true });

async function api(p, opt = {}) {
  let r;
  try {
    r = await fetch(BASE + p, { headers, ...opt });
  } catch (e) {
    throw new Error(`Không kết nối được ${BASE} — chạy "npm run dev" chưa? (${e.cause?.code || e.message})`);
  }
  const t = await r.text();
  let j;
  try { j = JSON.parse(t); } catch { throw new Error(`HTTP ${r.status}: ${t.slice(0, 200)}`); }
  if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
  return j;
}

const [cmd, ...args] = process.argv.slice(2);

try {
  if (cmd === "next") {
    const i = args.indexOf("--wait");
    const wait = i >= 0 ? Number(args[i + 1]) || 45 : 45;
    const j = await api(`/api/bridge/next?wait=${wait}`);
    if (j.idle) {
      console.log("IDLE: chưa có việc. Gọi lại: node scripts/bridge.mjs next");
    } else {
      const r = j.request;
      const reqFile = path.join(dir, `${r.id}.request.json`);
      fs.writeFileSync(reqFile, JSON.stringify(r.payload, null, 2));
      let promptFile = "";
      if (r.kind === "ask") {
        promptFile = path.join(dir, `${r.id}.prompt.md`);
        fs.writeFileSync(promptFile, String(r.payload?.prompt ?? ""));
      }
      const resultFile = path.join(dir, `${r.id}.result.json`);
      const small = JSON.stringify(r.payload);
      console.log(`REQUEST_ID: ${r.id}`);
      console.log(`KIND: ${r.kind}`);
      console.log(`FILE_REQUEST: ${reqFile}`);
      if (promptFile) console.log(`FILE_PROMPT: ${promptFile}`);
      console.log(`RESULT_FILE: ${resultFile}`);
      if (r.previousError) console.log(`LẦN TRƯỚC SAI: ${r.previousError}`);
      if (r.kind !== "ask" && small.length < 3000) console.log(`PAYLOAD: ${small}`);
      console.log(`--- INSTRUCTION ---\n${r.instruction}`);
      console.log(`--- RESULT SHAPE ---\n${r.resultShape}`);
      console.log(`--- XONG THÌ ---\nGhi JSON vào RESULT_FILE rồi: node scripts/bridge.mjs done ${r.id}`);
    }
  } else if (cmd === "done") {
    const [id, file] = args;
    if (!id) throw new Error("Thiếu id");
    const f = file || path.join(dir, `${id}.result.json`);
    if (!fs.existsSync(f)) throw new Error(`Chưa có file kết quả: ${f}`);
    let result;
    try { result = JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { throw new Error(`File kết quả không phải JSON hợp lệ: ${e.message}`); }
    await api("/api/bridge/done", { method: "POST", body: JSON.stringify({ id, result }) });
    for (const ext of ["request.json", "prompt.md", "result.json"]) fs.rmSync(path.join(dir, `${id}.${ext}`), { force: true });
    console.log("OK: đã nộp kết quả.");
  } else if (cmd === "fail") {
    const [id, ...rest] = args;
    const human = rest.includes("--human");
    const error = rest.filter((x) => x !== "--human").join(" ") || "lỗi";
    if (!id) throw new Error("Thiếu id");
    await api("/api/bridge/fail", { method: "POST", body: JSON.stringify({ id, error, human }) });
    console.log("OK: đã báo lỗi.");
  } else {
    console.log("Dùng: next [--wait 45] | done <id> [file] | fail <id> \"lý do\" [--human]");
    process.exit(2);
  }
} catch (e) {
  console.error("LỖI: " + e.message);
  process.exit(1);
}
