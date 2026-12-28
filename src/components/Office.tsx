"use client";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { AGENT_DESC, AGENT_LABEL } from "@/lib/pipeline";
import type { AgentState, OfficeState, Status } from "@/lib/office";
import { AGENT_META, type AgentMeta } from "@/lib/officeMeta";

const META = AGENT_META;
const BOSS = { x: 820, y: 240 };

const STATUS: Record<Status, { label: string; color: string; bubble: string }> = {
  working: { label: "Đang làm", color: "#22c55e", bubble: "#dcfce7" },
  waiting: { label: "Đang chờ", color: "#f59e0b", bubble: "#fef3c7" },
  help: { label: "Cần bạn giúp", color: "#f97316", bubble: "#ffedd5" },
  stuck: { label: "Bị kẹt", color: "#ef4444", bubble: "#fee2e2" },
  idle: { label: "Rảnh", color: "#94a3b8", bubble: "#f1f5f9" },
};

function wrap(s: string, n = 25, maxLines = 2): string[] {
  const words = s.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > n && cur) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].slice(0, n - 1) + "…";
    return kept;
  }
  return lines;
}

const CSS = `
.hl{animation:typeA .42s ease-in-out infinite}.hr{animation:typeA .42s ease-in-out .21s infinite}
.hl,.hr{transform-box:fill-box}
.blink{animation:blink 4.5s infinite;transform-box:fill-box;transform-origin:center}
.zz{animation:floatz 2.6s ease-in-out infinite}
.pulse{animation:pulse 1.2s ease-in-out infinite}
.scr{animation:scr 1.1s steps(2) infinite}
.bob{animation:bob 2.4s ease-in-out infinite}
.bobfast{animation:bob .9s ease-in-out infinite}
@keyframes typeA{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}
@keyframes floatz{0%{opacity:0;transform:translate(0,4px)}40%{opacity:1}100%{opacity:0;transform:translate(8px,-16px)}}
@keyframes pulse{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes scr{0%{opacity:.35}100%{opacity:1}}
@keyframes bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
.px text{font-family:ui-monospace,"Cascadia Mono",Consolas,"Courier New",monospace;shape-rendering:geometricPrecision}
@media (prefers-reduced-motion:reduce){.hl,.hr,.blink,.zz,.pulse,.scr,.bob,.bobfast{animation:none}}
`;

// ───────────── Pixel-art 2D, phong cách tàu Axiom (WALL-E) ─────────────
// Mỗi ký tự = 1 ô pixel. K viền, B thân (màu của agent), H highlight, E mắt (theo trạng thái),
// T xích/bánh, W trắng, G lửa đẩy, Y vàng, S da, U đồng phục.
type Kind = "wall" | "eve" | "mo" | "dome" | "tall";

const SPRITES: Record<Kind, string[]> = {
  wall: [
    "..KKK..KKK..",
    ".KEEEKKEEEK.",
    ".KEEEKKEEEK.",
    "..KKK..KKK..",
    "....K..K....",
    ".KKKKKKKKKK.",
    ".KBBBBBBBBK.",
    ".KBHHBBBBBK.",
    ".KBBBBBBBBK.",
    ".KKKKKKKKKK.",
    "KKTTK..KTTKK",
    "KTTTTKKTTTTK",
    ".KKKK..KKKK.",
  ],
  eve: [
    "...KKKKKK...",
    "..KWWWWWWK..",
    ".KWWWWWWWWK.",
    "KWWKKKKKKWWK",
    "KWKEEKKEEKWK",
    "KWWKKKKKKWWK",
    ".KWWWWWWWWK.",
    ".KWWWBBWWWK.",
    "..KWWWWWWK..",
    "...KKKKKK...",
    "....K..K....",
    ".....GG.....",
  ],
  mo: [
    "....KKKK....",
    "...KBBBBK...",
    "..KBBBBBBK..",
    ".KBKKKKKKBK.",
    ".KBKWEEWKBK.",
    ".KBKKKKKKBK.",
    ".KBBBBBBBBK.",
    "KKBBBHHBBBKK",
    "KYYKBBBBKYYK",
    ".KKKKKKKKKK.",
    "..KTTKKTTK..",
    "..KKKKKKKK..",
  ],
  dome: [
    ".....KK.....",
    ".....EE.....",
    "..KKKKKKKK..",
    ".KBBBBBBBBK.",
    ".KBKKKKKKBK.",
    ".KBKEEEEKBK.",
    ".KBKKKKKKBK.",
    ".KBBBBBBBBK.",
    ".KBBHHBBBBK.",
    "..KKKKKKKK..",
    "..KTK..KTK..",
    ".KTTK..KTTK.",
    "..KK....KK..",
  ],
  tall: [
    "..KKKKKKKK..",
    ".KBBBBBBBBK.",
    ".KBKEEEEKBK.",
    ".KBBBBBBBBK.",
    "..KKKKKKKK..",
    "....KBBK....",
    "...KKKKKK...",
    ".KKBBBBBBKK.",
    "KBBBBHBBBBBK",
    "KBBBBBBBBBBK",
    ".KKKKKKKKKK.",
    "KKTTK..KTTKK",
    ".KKKK..KKKK.",
  ],
};

// Sếp (người duy nhất): thuyền trưởng McCrea
const CAPTAIN: string[] = [
  "....KKKK....",
  "...KHHHHK...",
  "..KHHYYHHK..",
  "..KHHHHHHK..",
  ".KKKKKKKKKK.",
  "..KSSSSSSK..",
  "..KSKSSKSK..",
  "..KSSSSSSK..",
  "...KSKKSK...",
  "..KUUUUUUK..",
  ".KUUUYUUUUK.",
  ".KUUUUUUUUK.",
  ".KUUUUUUUUK.",
  "..KKUUUUKK..",
  "..KKK..KKK..",
];

const KIND: Record<string, Kind> = {
  research: "wall", competitor: "eve", content_gap: "mo",
  fact_check: "dome", writer: "tall", seo_qa: "eve",
  audit: "mo", post_audit: "dome", measurement: "wall",
};

const ROOM_ACCENT: Record<AgentMeta["room"], string> = {
  research: "#22d3ee", content: "#f472b6", growth: "#a3e635", audit: "#fbbf24",
};

function Sprite({ rows, pal, p = 4, base = 26 }: { rows: string[]; pal: Record<string, string>; p?: number; base?: number }) {
  const w = rows[0].length;
  const x0 = -(w * p) / 2;
  const y0 = base - rows.length * p;
  const out: ReactNode[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      let n = 1;
      while (x + n < row.length && row[x + n] === ch) n++;
      const fill = pal[ch];
      if (ch !== "." && fill) out.push(<rect key={`${y}-${x}`} x={x0 + x * p} y={y0 + y * p} width={n * p} height={p} fill={fill} />);
      x += n;
    }
  });
  return <g>{out}</g>;
}

function Screen({ status }: { status: Status }) {
  const c = STATUS[status].color;
  return (
    <g transform="translate(24,-10)">
      <rect x="0" y="0" width="46" height="30" fill={status === "stuck" ? "#7f1d1d" : status === "help" ? "#7c2d12" : "#06101f"} stroke="#67e8f9" strokeWidth="2" />
      {status === "working" && [0, 1, 2, 3].map((i) => (
        <rect key={i} className="scr" style={{ animationDelay: `${i * 0.22}s` }} x="5" y={5 + i * 6} width={14 + ((i * 11) % 22)} height="3" fill={c} />
      ))}
      {status === "waiting" && [0, 1, 2].map((i) => (
        <rect key={i} className="pulse" style={{ animationDelay: `${i * 0.25}s` }} x={11 + i * 9} y="12" width="5" height="5" fill={c} />
      ))}
      {status === "help" && <text x="23" y="23" textAnchor="middle" fontSize="18" fontWeight="700" fill={c}>!</text>}
      {status === "stuck" && <text x="23" y="23" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fca5a5">×</text>}
      {status === "idle" && <rect x="16" y="14" width="14" height="3" fill="#334155" />}
      <rect x="19" y="30" width="8" height="5" fill="#64748b" />
      <rect x="12" y="35" width="22" height="3" fill="#64748b" />
    </g>
  );
}

function Robot({ kind, color, status }: { kind: Kind; color: string; status: Status }) {
  const working = status === "working";
  const eye = status === "idle" ? "#475569" : STATUS[status].color;
  const pal = { K: "#0f172a", B: color, H: "rgba(255,255,255,.45)", E: eye, T: "#64748b", W: "#f8fafc", G: "#7dd3fc", Y: "#facc15" };
  return (
    <g>
      <rect x="-20" y="26" width="40" height="4" fill="#000" opacity=".35" />
      <g className={working ? "bob" : undefined}>
        <Sprite rows={SPRITES[kind]} pal={pal} base={10} />
      </g>
      {status === "help" && (
        <g className="bobfast" fill="#fb923c">
          <rect x="28" y="-36" width="5" height="9" /><rect x="28" y="-24" width="5" height="5" />
        </g>
      )}
      {status === "stuck" && (
        <g fill="#94a3b8">
          <rect className="zz" x="-8" y="-40" width="6" height="6" />
          <rect className="zz" style={{ animationDelay: "1s" }} x="4" y="-42" width="5" height="5" />
        </g>
      )}
    </g>
  );
}

function Captain({ status }: { status: Status }) {
  const pal = { K: "#0f172a", S: "#e8bb94", H: "#1e3a8a", Y: "#facc15", U: "#1d4ed8" };
  return (
    <g>
      <rect x="-20" y="26" width="40" height="4" fill="#000" opacity=".35" />
      <g className={status === "working" ? "bob" : undefined}>
        <Sprite rows={CAPTAIN} pal={pal} base={14} />
      </g>
    </g>
  );
}

function Pile({ n, names }: { n: number; names: string }) {
  if (!n) return null;
  return (
    <g transform="translate(-66,16)">
      <title>{`Đang chờ trên bàn: ${names}`}</title>
      {[0, 1, 2].slice(0, Math.min(3, n)).map((i) => (
        <rect key={i} x={i * 2} y={-i * 4} width="26" height="18" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="2" />
      ))}
      <rect x="20" y="-14" width="16" height="14" fill="#6366f1" stroke="#0f172a" strokeWidth="2" />
      <text x="28" y="-4" textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{n}</text>
    </g>
  );
}

function Bubble({ text, status }: { text: string; status: Status }) {
  const lines = wrap(text, 27, 2);
  const h = 14 + lines.length * 15;
  const s = STATUS[status];
  return (
    <g transform={`translate(0,${-52 - h})`}>
      <rect x="-100" y="0" width="200" height={h} fill={s.bubble} stroke="#0f172a" strokeWidth="3" />
      <rect x="-97" y="3" width="6" height={h - 6} fill={s.color} />
      <rect x="-6" y={h - 1} width="12" height="6" fill="#0f172a" />
      <rect x="-3" y={h - 1} width="6" height="3" fill={s.bubble} />
      {lines.map((l, i) => (
        <text key={i} x="3" y={15 + i * 15} textAnchor="middle" fontSize="12" fill="#0f172a" fontStyle={status === "idle" ? "italic" : "normal"}>{l}</text>
      ))}
    </g>
  );
}

function Desk({ m, a, selected, onSelect }: { m: AgentMeta; a: AgentState; selected: boolean; onSelect: () => void }) {
  const s = STATUS[a.status];
  const accent = ROOM_ACCENT[m.room];
  return (
    <g
      transform={`translate(${m.x} ${m.y})`}
      role="button"
      tabIndex={0}
      aria-label={`${m.name}, ${AGENT_LABEL[m.key]}: ${s.label}. ${a.doing}`}
      style={{ cursor: "pointer", outline: "none" }}
      onClick={onSelect}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect())}
    >
      {selected && <rect x="-104" y="-112" width="208" height="222" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="8 6" />}
      <rect x="-104" y="-112" width="208" height="222" fill="transparent" />
      <Bubble text={a.doing} status={a.status} />
      <Robot kind={KIND[m.key] ?? "dome"} color={m.shirt} status={a.status} />
      <rect x="-72" y="10" width="144" height="46" fill="#e2e8f0" stroke="#64748b" strokeWidth="3" />
      <rect x="-72" y="10" width="144" height="6" fill="#f8fafc" />
      <rect x="-72" y="46" width="144" height="4" fill={accent} />
      <rect x="-26" y="24" width="34" height="8" fill="#475569" />
      <Screen status={a.status} />
      <Pile n={a.pile.length} names={a.pile.map((p) => p.keyword).join(", ")} />
      {a.status === "idle" && (
        <g>
          {[0, 1, 2].map((i) => (
            <text key={i} className="zz" style={{ animationDelay: `${i * 0.85}s` }} x={22} y={-34} fontSize={11 + i * 2} fontWeight="700" fill="#94a3b8">z</text>
          ))}
        </g>
      )}
      <text x="0" y="76" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#e2e8f0">{m.name} · {m.role}</text>
      <g transform="translate(0,90)">
        <rect x="-52" y="-9" width="104" height="17" fill={s.color} opacity=".25" />
        <rect x="-46" y="-4" width="7" height="7" fill={s.color} className={a.status === "working" ? "pulse" : undefined} />
        <text x="6" y="3.5" textAnchor="middle" fontSize="11" fill="#e2e8f0">{s.label}</text>
      </g>
    </g>
  );
}

// Biểu tượng "cây non trong chiếc ủng" — thứ được chuyển giữa các agent
const BOOT_SPROUT: string[] = [
  "..LL...LD...",
  ".LLLD.DLL...",
  ".LLDDDDL....",
  "...LDD......",
  "....DD......",
  "...GGGG.....",
  "...RSRR.....",
  "...RRRR.....",
  "...RSRRRR...",
  "..RRRRRRRRG.",
  "..GGGGGGGGG.",
];
const BOOT_PAL: Record<string, string> = { L: "#4ade80", D: "#1e9e6b", R: "#9a3f35", S: "#5c2420", G: "#6b7390" };

function Link2({ d, active, id }: { d: string; active: boolean; id: string }) {
  return (
    <g>
      <path id={id} d={d} fill="none" stroke={active ? "#22d3ee" : "#475569"} strokeWidth="3" strokeDasharray="6 6" opacity={active ? 0.95 : 0.6} markerEnd="url(#arrow)" />
      {active && (
        <g>
          <g className="bob"><Sprite rows={BOOT_SPROUT} pal={BOOT_PAL} p={2} base={11} /></g>
          <animateMotion dur="2.6s" repeatCount="indefinite" rotate="0"><mpath href={`#${id}`} /></animateMotion>
        </g>
      )}
    </g>
  );
}

function Room({ x, y, w, h, label, cx, tone, accent }: { x: number; y: number; w: number; h: number; label: string; cx: number; tone: string; accent: string }) {
  const lw = label.length * 8.4 + 28;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={tone} stroke="#e2e8f0" strokeWidth="4" />
      <rect x={x + 4} y={y + 4} width={w - 8} height={h - 8} fill="url(#floor)" />
      <rect x={x + 4} y={y + 4} width={w - 8} height="4" fill={accent} opacity=".8" />
      <rect x={x + 4} y={y + h - 8} width={w - 8} height="4" fill={accent} opacity=".35" />
      <rect x={cx - lw / 2} y={y - 20} width={lw} height="24" fill={accent} stroke="#0f172a" strokeWidth="3" />
      <text x={cx} y={y - 3} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#0b1020">{label}</text>
    </g>
  );
}

// Cây non trong chiếc ủng — kỷ vật của EVE
function Plant({ x, y }: { x: number; y: number }) {
  const rows = [".GG..GG.", "..GGGG..", "...SS...", "...SS...", "..BBBB..", "..BBBB..", "..BBBBBB", "..KKKKKK"];
  return (
    <g transform={`translate(${x} ${y - 4})`} aria-hidden="true">
      <Sprite rows={rows} pal={{ G: "#4ade80", S: "#15803d", B: "#a16207", K: "#0f172a" }} p={3} base={0} />
    </g>
  );
}

// Sao nền (cố định, không random để tránh lệch SSR)
const STARS: [number, number][] = [[60, 14], [140, 40], [260, 18], [380, 36], [520, 12], [610, 42], [700, 20], [790, 44], [880, 16], [950, 38], [330, 8], [980, 62]];

export function Office() {
  const [data, setData] = useState<OfficeState | null>(null);
  const [err, setErr] = useState("");
  const [demo, setDemo] = useState(false);
  const [sel, setSel] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const r = await fetch(`/api/office${demo ? "?demo=1" : ""}`, { cache: "no-store" });
        const j = await r.json();
        if (!alive) return;
        if (!r.ok) setErr(j.error || "Lỗi tải dữ liệu"); else { setData(j); setErr(""); }
      } catch (e: any) { if (alive) setErr(e.message); }
    };
    load();
    const t = setInterval(load, 3000);
    return () => { alive = false; clearInterval(t); };
  }, [demo]);

  const byKey = new Map((data?.agents ?? []).map((a) => [a.key as string, a]));
  const st = (k: string): Status => byKey.get(k)?.status ?? "idle";
  const flow = (from: string, to: string) => st(from) === "working" || (byKey.get(to)?.pile.length ?? 0) > 0 || st(to) === "working";
  const counts = (data?.agents ?? []).reduce((c, a) => ({ ...c, [a.status]: (c[a.status] || 0) + 1 }), {} as Record<string, number>);
  const selAgent = sel && sel !== "boss" ? byKey.get(sel) : undefined;
  const selMeta = META.find((m) => m.key === sel);
  const bossN = (data?.boss.publish.length ?? 0) + (data?.boss.attention.length ?? 0);

  return (
    <div className="space-y-3 lg:relative lg:left-1/2 lg:w-[min(1500px,96vw)] lg:-translate-x-1/2">
      <style>{CSS}</style>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">Văn phòng ảo</h1>
        {data?.demo && <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">DỮ LIỆU DEMO</span>}
        <div className="flex gap-2 text-xs" aria-live="polite">
          {(Object.keys(STATUS) as Status[]).map((k) => (
            <span key={k} className="flex items-center gap-1 rounded bg-card px-2 py-0.5 shadow-sm">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: STATUS[k].color }} />{STATUS[k].label}: <b>{counts[k] || 0}</b>
            </span>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
          <input type="checkbox" checked={demo} onChange={(e) => { setDemo(e.target.checked); setData(null); }} /> Xem thử với dữ liệu demo
        </label>
      </div>

      {err && <div className="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-800">{err}</div>}
      {data?.workerHint && !data.demo && (
        <div className="rounded border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900">
          Có việc xếp hàng hơn 2 phút mà chưa ai nhận — worker có đang chạy không? (<code>npm run worker</code>)
        </div>
      )}

      {data && !data.demo && data.bridge.pending > 0 && !data.bridge.executorOnline && (
        <div className="rounded border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900">
          Có <b>{data.bridge.pending}</b> việc đang chờ trình duyệt nhưng chưa có phiên Claude Code nào nhận. Mở terminal: <code>claude --chrome</code>, rồi gõ <code>/seo-worker</code>.
        </div>
      )}
      {data && !data.demo && data.bridge.executorOnline && (
        <div className="rounded border border-green-300 bg-green-50 p-2 text-xs text-green-900">Phiên Claude Code (Chrome) đang trực — nhận việc qua <code>/seo-worker</code>.</div>
      )}

      <div className="grid gap-3 lg:grid-cols-[1fr_340px]">
        <div className="overflow-hidden rounded-xl border-4 border-slate-900 bg-[#0b1020] shadow-sm">
          <svg viewBox="0 0 1000 950" className="px block w-full" shapeRendering="crispEdges" role="group" aria-label="Văn phòng SEO trên tàu Axiom với 9 robot Agent và sếp">
            <defs>
              <pattern id="floor" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28,0 H0 V28" fill="none" stroke="#ffffff" strokeOpacity=".07" strokeWidth="2" /></pattern>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10Z" fill="#22d3ee" /></marker>
            </defs>
            <rect width="1000" height="950" fill="#0b1020" />
            {STARS.map(([sx, sy], i) => <rect key={i} className={i % 3 === 0 ? "pulse" : undefined} x={sx} y={sy} width={i % 2 ? 3 : 4} height={i % 2 ? 3 : 4} fill="#e2e8f0" opacity=".8" />)}
            <text x="500" y="30" textAnchor="middle" fontSize="13" fontWeight="700" fill="#67e8f9">★ AXIOM · TRUNG TÂM ĐIỀU KHIỂN SEO ★</text>
            <Room x={20} y={70} w={620} h={250} label="PHÒNG NGHIÊN CỨU" cx={330} tone="#10203c" accent={ROOM_ACCENT.research} />
            <Room x={20} y={345} w={620} h={300} label="PHÒNG NỘI DUNG & CHẤT LƯỢNG" cx={330} tone="#26163a" accent={ROOM_ACCENT.content} />
            <Room x={665} y={70} w={315} h={530} label="TĂNG TRƯỞNG & CÁC SẾP" cx={822} tone="#12291f" accent={ROOM_ACCENT.growth} />
            <Room x={20} y={690} w={620} h={250} label="PHÒNG AUDIT BÀI ĐÃ ĐĂNG" cx={330} tone="#2b2210" accent={ROOM_ACCENT.audit} />
            <Plant x={45} y={300} /><Plant x={622} y={303} /><Plant x={45} y={635} /><Plant x={610} y={635} /><Plant x={950} y={105} /><Plant x={950} y={560} /><Plant x={622} y={900} /><Plant x={45} y={900} />

            <Link2 id="l1" d="M186,228 H244" active={flow("research", "competitor")} />
            <Link2 id="l2" d="M396,228 H454" active={flow("competitor", "content_gap")} />
            <Link2 id="l3" d="M606,228 H626 V310 H110 V415" active={flow("content_gap", "fact_check")} />
            <Link2 id="l4" d="M186,538 H244" active={flow("fact_check", "writer")} />
            <Link2 id="l5" d="M396,538 H454" active={flow("writer", "seo_qa")} />
            <Link2 id="l6" d="M606,538 H700 V273 H748" active={(data?.boss.publish.length ?? 0) > 0 || flow("seo_qa", "writer")} />

            {META.map((m) => {
              const a = byKey.get(m.key);
              if (!a) return null;
              return <Desk key={m.key} m={m} a={a} selected={sel === m.key} onSelect={() => setSel(sel === m.key ? null : m.key)} />;
            })}

            <g
              transform={`translate(${BOSS.x} ${BOSS.y})`}
              role="button" tabIndex={0} style={{ cursor: "pointer", outline: "none" }}
              aria-label={`Bạn (sếp): ${data?.boss.publish.length ?? 0} bài chờ đăng, ${data?.boss.attention.length ?? 0} việc cần xem`}
              onClick={() => setSel(sel === "boss" ? null : "boss")}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setSel(sel === "boss" ? null : "boss"))}
            >
              {sel === "boss" && <rect x="-104" y="-108" width="208" height="170" fill="none" stroke="#22d3ee" strokeWidth="3" strokeDasharray="8 6" />}
              <rect x="-104" y="-108" width="208" height="170" fill="transparent" />
              <g transform="translate(0,-88)">
                <rect x="-62" y="-14" width="124" height="20" fill={(data?.boss.publish.length ?? 0) ? "#16a34a" : "#64748b"} stroke="#0f172a" strokeWidth="2" />
                <text y="0" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">✓ {data?.boss.publish.length ?? 0} bài chờ đăng</text>
                <g transform="translate(0,26)">
                  <rect x="-62" y="-14" width="124" height="20" fill={(data?.boss.attention.length ?? 0) ? "#ea580c" : "#64748b"} stroke="#0f172a" strokeWidth="2" />
                  <text y="0" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">! {data?.boss.attention.length ?? 0} việc cần xem</text>
                </g>
              </g>
              <Captain status={bossN ? "working" : "idle"} />
              <rect x="-72" y="10" width="144" height="46" fill="#334155" stroke="#0f172a" strokeWidth="3" />
              <rect x="-72" y="10" width="144" height="6" fill="#64748b" />
              <rect x="-72" y="46" width="144" height="4" fill="#facc15" />
              <rect x="-26" y="24" width="34" height="8" fill="#0f172a" />
              <text x="0" y="76" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#e2e8f0">Bạn · Thuyền trưởng</text>
            </g>
            <text x="822" y="625" textAnchor="middle" fontSize="11" fill="#94a3b8">↺ Measurement đẩy bài học ngược về Research</text>
            <text x="822" y="800" textAnchor="middle" fontSize="11" fill="#94a3b8">Hằng tuần: nhập GSC → Agent đề xuất →</text>
            <text x="822" y="816" textAnchor="middle" fontSize="11" fill="#94a3b8">bạn duyệt → Agent sửa → theo dõi thứ hạng</text>
          </svg>
        </div>

        <aside className="space-y-3" aria-live="polite">
          <div className="rounded-xl border bg-card p-3 text-sm shadow-sm">
            {!sel && <p className="text-muted-foreground">Bấm vào một nhân viên để xem họ đang làm gì, hàng đợi và nhật ký gần đây. Bấm vào “Bạn” để xem các việc cần bạn xử lý.</p>}

            {selAgent && selMeta && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-7 w-7 rounded-full" style={{ background: selMeta.shirt }} />
                  <div><b>{selMeta.name}</b> <span className="text-muted-foreground">· {AGENT_LABEL[selMeta.key]}</span></div>
                  <span className="ml-auto rounded px-2 py-0.5 text-xs font-medium" style={{ background: STATUS[selAgent.status].bubble, color: "#1e293b" }}>{STATUS[selAgent.status].label}</span>
                </div>
                <p className="text-xs text-muted-foreground">{AGENT_DESC[selMeta.key]}</p>
                <p><b>Đang:</b> {selAgent.doing}</p>
                {selAgent.topic && (
                  <p><b>Chủ đề:</b> {selAgent.topic.id.startsWith("d") ? selAgent.topic.keyword : <Link className="text-primary underline" href={`/topics/${selAgent.topic.id}`}>{selAgent.topic.keyword}</Link>}</p>
                )}
                {selAgent.queued > 0 && <p><b>Xếp hàng:</b> {selAgent.queued} việc</p>}
                {!!selAgent.pile.length && (
                  <div><b>Chờ trên bàn ({selAgent.pile.length}):</b>
                    <ul className="list-disc pl-5 text-xs">{selAgent.pile.map((p) => <li key={p.id}>{p.id.startsWith("d") ? p.keyword : <Link className="text-primary underline" href={`/topics/${p.id}`}>{p.keyword}</Link>}</li>)}</ul>
                  </div>
                )}
                {selMeta.link !== "/" && <Link className="inline-block rounded bg-primary px-3 py-1 text-xs font-medium text-primary-foreground" href={selMeta.link}>Mở trang {selMeta.role}</Link>}
                <div>
                  <b>Công việc gần đây</b>
                  {!selAgent.recent.length && <p className="text-xs text-muted-foreground">Chưa có.</p>}
                  {selAgent.recent.map((j, i) => (
                    <details key={i} className="mt-1 rounded border p-1.5 text-xs">
                      <summary className="cursor-pointer"><b>{j.agent}</b> · {j.status}{j.error && <span className="text-destructive"> — {j.error.slice(0, 60)}</span>}</summary>
                      <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap text-[11px] text-muted-foreground">{j.lines.join("\n") || "(chưa có log)"}</pre>
                    </details>
                  ))}
                </div>
              </div>
            )}

            {sel === "boss" && data && (
              <div className="space-y-2">
                <b>Bạn · Giám đốc</b>
                <div><b className="text-green-700">Chờ bạn đăng ({data.boss.publish.length})</b>
                  <ul className="list-disc pl-5 text-xs">{data.boss.publish.map((p) => <li key={p.id}>{p.id.startsWith("d") ? p.keyword : <Link className="text-primary underline" href={`/topics/${p.id}`}>{p.keyword}</Link>}</li>)}{!data.boss.publish.length && <li className="list-none text-muted-foreground">Không có</li>}</ul>
                </div>
                <div><b className="text-orange-700">Cần bạn xem ({data.boss.attention.length})</b>
                  <ul className="list-disc pl-5 text-xs">{data.boss.attention.map((p) => <li key={p.id}>{p.id.startsWith("d") ? p.keyword : <Link className="text-primary underline" href={`/topics/${p.id}`}>{p.keyword}</Link>} — {p.why}</li>)}{!data.boss.attention.length && <li className="list-none text-muted-foreground">Không có</li>}</ul>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-card p-3 text-sm shadow-sm">
            <b>Nhật ký văn phòng</b>
            <ul className="mt-1 space-y-1 text-xs">
              {(data?.feed ?? []).map((f, i) => {
                const m = META.find((x) => x.key === f.agent);
                return (
                  <li key={f.at + i} className="flex gap-1.5">
                    <span className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full" style={{ background: m?.shirt }} />
                    <span><b>{m?.name}</b>: {f.text.slice(0, 110)}</span>
                  </li>
                );
              })}
              {!data?.feed.length && <li className="text-muted-foreground">Văn phòng đang yên ắng. Thử nhập một từ khoá ở Pipeline.</li>}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
