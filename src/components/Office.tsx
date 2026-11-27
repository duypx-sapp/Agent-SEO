"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AGENT_DESC, AGENT_LABEL } from "@/lib/pipeline";
import type { AgentState, OfficeState, Status } from "@/lib/office";
import { AGENT_META, type AgentMeta } from "@/lib/officeMeta";

const META = AGENT_META;
const BOSS = { x: 820, y: 385 };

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
@media (prefers-reduced-motion:reduce){.hl,.hr,.blink,.zz,.pulse,.scr,.bob,.bobfast{animation:none}}
`;

function Screen({ status }: { status: Status }) {
  const c = STATUS[status].color;
  return (
    <g transform="translate(24,-10)">
      <rect x="0" y="0" width="46" height="30" rx="4" fill={status === "stuck" ? "#7f1d1d" : status === "help" ? "#7c2d12" : "#0f172a"} stroke="#475569" />
      {status === "working" && [0, 1, 2, 3].map((i) => (
        <rect key={i} className="scr" style={{ animationDelay: `${i * 0.22}s` }} x="5" y={5 + i * 6} width={14 + ((i * 11) % 22)} height="2.5" rx="1" fill={c} />
      ))}
      {status === "waiting" && [0, 1, 2].map((i) => (
        <circle key={i} className="pulse" style={{ animationDelay: `${i * 0.25}s` }} cx={15 + i * 8} cy="15" r="2.5" fill={c} />
      ))}
      {status === "help" && <text x="23" y="22" textAnchor="middle" fontSize="18" fontWeight="700" fill={c}>!</text>}
      {status === "stuck" && <text x="23" y="22" textAnchor="middle" fontSize="18" fontWeight="700" fill="#fca5a5">×</text>}
      {status === "idle" && <rect x="16" y="14" width="14" height="2" rx="1" fill="#334155" />}
      <rect x="19" y="30" width="8" height="5" fill="#64748b" />
      <rect x="12" y="35" width="22" height="3" rx="1.5" fill="#64748b" />
    </g>
  );
}

function Person({ m, status, boss }: { m: { skin: string; hair: string; shirt: string }; status: Status; boss?: boolean }) {
  const awake = status !== "idle";
  const working = status === "working";
  return (
    <g>
      <ellipse cx="0" cy="14" rx="28" ry="10" fill="#475569" opacity=".35" />
      <g className={working ? "bob" : undefined}>
        <rect x="-17" y="-8" width="34" height="36" rx="12" fill={m.shirt} />
        {boss && <path d="M0,-6 L-4,6 L0,22 L4,6 Z" fill="#dc2626" />}
        <circle cy="-22" r="15" fill={m.skin} />
        <path d="M-15,-23 A15,15 0 0 1 15,-23 Q8,-31 0,-29 Q-8,-31 -15,-23Z" fill={m.hair} />
        {awake ? (
          <g className="blink">
            <circle cx="-6" cy="-21" r="2" fill="#1e293b" />
            <circle cx="6" cy="-21" r="2" fill="#1e293b" />
          </g>
        ) : (
          <path d="M-9,-21 q3,3 6,0 M3,-21 q3,3 6,0" stroke="#1e293b" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        )}
        {boss && <g fill="none" stroke="#1e293b" strokeWidth="1.2"><circle cx="-6" cy="-21" r="4.5" /><circle cx="6" cy="-21" r="4.5" /><path d="M-1.5,-21 h3" /></g>}
        {status === "stuck" ? (
          <path d="M-4,-11 q4,-4 8,0" stroke="#1e293b" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        ) : working ? (
          <path d="M-4,-14 q4,4 8,0" stroke="#1e293b" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        ) : (
          <path d="M-3,-13 h6" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
        )}
        {status === "stuck" && <path d="M18,-30 q3,5 0,8 q-3,-3 0,-8Z" fill="#60a5fa" />}
        {status === "help" && (
          <g className="bobfast">
            <rect x="19" y="-30" width="6" height="26" rx="3" fill={m.shirt} />
            <circle cx="22" cy="-33" r="4.5" fill={m.skin} />
          </g>
        )}
      </g>
      {!boss && (
        <>
          <rect x="-20" y="4" width="7" height="20" rx="3" fill={m.shirt} />
          <rect x="1" y="4" width="7" height="20" rx="3" fill={m.shirt} />
          <circle className={working ? "hl" : undefined} cx="-16" cy="27" r="4.5" fill={m.skin} />
          <circle className={working ? "hr" : undefined} cx="5" cy="27" r="4.5" fill={m.skin} />
        </>
      )}
    </g>
  );
}

function Pile({ n, names }: { n: number; names: string }) {
  if (!n) return null;
  return (
    <g transform="translate(-66,16)">
      <title>{`Đang chờ trên bàn: ${names}`}</title>
      {[0, 1, 2].slice(0, Math.min(3, n)).map((i) => (
        <rect key={i} x={i * 1.5} y={-i * 3} width="26" height="18" rx="2" fill="#fff" stroke="#cbd5e1" transform={`rotate(${i * 3 - 3} 13 9)`} />
      ))}
      <circle cx="26" cy="-4" r="8" fill="#6366f1" />
      <text x="26" y="-1" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">{n}</text>
    </g>
  );
}

function Bubble({ text, status }: { text: string; status: Status }) {
  const lines = wrap(text, 27, 2);
  const h = 14 + lines.length * 15;
  const s = STATUS[status];
  return (
    <g transform={`translate(0,${-48 - h})`}>
      <rect x="-100" y="0" width="200" height={h} rx="9" fill={s.bubble} stroke={s.color} />
      <path d={`M-6,${h} L0,${h + 7} L6,${h}Z`} fill={s.bubble} stroke={s.color} />
      <path d={`M-5,${h - 0.5} L5,${h - 0.5}`} stroke={s.bubble} strokeWidth="2" />
      {lines.map((l, i) => (
        <text key={i} x="0" y={15 + i * 15} textAnchor="middle" fontSize="12" fill="#1e293b" fontStyle={status === "idle" ? "italic" : "normal"}>{l}</text>
      ))}
    </g>
  );
}

function Desk({ m, a, selected, onSelect }: { m: AgentMeta; a: AgentState; selected: boolean; onSelect: () => void }) {
  const s = STATUS[a.status];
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
      {selected && <rect x="-104" y="-112" width="208" height="222" rx="14" fill="none" stroke="#6366f1" strokeWidth="2" strokeDasharray="6 4" />}
      <rect x="-104" y="-112" width="208" height="222" rx="14" fill="transparent" />
      <Bubble text={a.doing} status={a.status} />
      <Person m={m} status={a.status} />
      <rect x="-72" y="10" width="144" height="46" rx="8" fill="#c8a46e" stroke="#a8854f" />
      <rect x="-72" y="10" width="144" height="6" rx="3" fill="#dcbb86" />
      <rect x="-26" y="24" width="34" height="8" rx="2" fill="#334155" />
      <Screen status={a.status} />
      <Pile n={a.pile.length} names={a.pile.map((p) => p.keyword).join(", ")} />
      {a.status === "idle" && (
        <g>
          {[0, 1, 2].map((i) => (
            <text key={i} className="zz" style={{ animationDelay: `${i * 0.85}s` }} x={16} y={-44} fontSize={11 + i * 2} fontWeight="700" fill="#64748b">z</text>
          ))}
        </g>
      )}
      <text x="0" y="76" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#1e293b">{m.name} · {m.role}</text>
      <g transform="translate(0,90)">
        <rect x="-52" y="-9" width="104" height="17" rx="8.5" fill={s.color} opacity=".16" />
        <circle cx="-40" cy="-1" r="3.5" fill={s.color} className={a.status === "working" ? "pulse" : undefined} />
        <text x="6" y="3.5" textAnchor="middle" fontSize="11" fill="#334155">{s.label}</text>
      </g>
    </g>
  );
}

function Link2({ d, active, id }: { d: string; active: boolean; id: string }) {
  return (
    <g>
      <path id={id} d={d} fill="none" stroke={active ? "#6366f1" : "#94a3b8"} strokeWidth="2" strokeDasharray="5 5" opacity={active ? 0.9 : 0.5} markerEnd="url(#arrow)" />
      {active && (
        <g>
          <rect width="11" height="14" x="-5.5" y="-7" rx="1.5" fill="#fff" stroke="#6366f1" />
          <path d="M-3,-3 h6 M-3,0 h6 M-3,3 h4" stroke="#6366f1" strokeWidth="1" />
          <animateMotion dur="2.6s" repeatCount="indefinite" rotate="0"><mpath href={`#${id}`} /></animateMotion>
        </g>
      )}
    </g>
  );
}

function Room({ x, y, w, h, label, cx, tone }: { x: number; y: number; w: number; h: number; label: string; cx: number; tone: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="18" fill={tone} stroke="#cbd5e1" strokeWidth="2" />
      <rect x={x} y={y} width={w} height={h} rx="18" fill="url(#floor)" opacity=".5" />
      <rect x={cx - label.length * 4.2 - 14} y={y - 18} width={label.length * 8.4 + 28} height="22" rx="11" fill="#1e293b" />
      <text x={cx} y={y - 3} textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#fff">{label}</text>
    </g>
  );
}

function Plant({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <circle cx="0" cy="-8" r="9" fill="#22c55e" /><circle cx="-6" cy="-3" r="6" fill="#16a34a" /><circle cx="6" cy="-3" r="6" fill="#4ade80" />
      <path d="M-7,2 h14 l-2,10 h-10Z" fill="#b45309" />
    </g>
  );
}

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
            <span key={k} className="flex items-center gap-1 rounded bg-white px-2 py-0.5 shadow-sm">
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: STATUS[k].color }} />{STATUS[k].label}: <b>{counts[k] || 0}</b>
            </span>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-1 text-xs text-slate-600">
          <input type="checkbox" checked={demo} onChange={(e) => { setDemo(e.target.checked); setData(null); }} /> Xem thử với dữ liệu demo
        </label>
      </div>

      {err && <div className="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-800">{err}</div>}
      {data?.workerHint && !data.demo && (
        <div className="rounded border border-amber-300 bg-amber-50 p-2 text-sm text-amber-900">
          Có việc xếp hàng hơn 2 phút mà chưa ai nhận — worker có đang chạy không? (<code>npm run worker</code>)
        </div>
      )}

      <div className="grid gap-3 lg:grid-cols-[1fr_340px]">
        <div className="overflow-hidden rounded-xl border bg-slate-100 shadow-sm">
          <svg viewBox="0 0 1000 705" className="block w-full" role="group" aria-label="Văn phòng SEO với 8 nhân viên Agent">
            <defs>
              <pattern id="floor" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28,0 H0 V28" fill="none" stroke="#e2e8f0" strokeWidth="1" /></pattern>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10Z" fill="#6366f1" /></marker>
            </defs>
            <rect width="1000" height="705" fill="#e2e8f0" />
            <Room x={20} y={70} w={620} h={250} label="PHÒNG NGHIÊN CỨU" cx={330} tone="#eef2ff" />
            <Room x={20} y={345} w={620} h={300} label="PHÒNG NỘI DUNG & CHẤT LƯỢNG" cx={330} tone="#fdf2f8" />
            <Room x={665} y={70} w={315} h={605} label="TĂNG TRƯỞNG & CÁC SẾP" cx={822} tone="#ecfdf5" />
            <Plant x={45} y={300} /><Plant x={582} y={303} /><Plant x={45} y={635} /><Plant x={610} y={635} /><Plant x={950} y={105} /><Plant x={950} y={660} />

            <Link2 id="l1" d="M186,228 H244" active={flow("research", "competitor")} />
            <Link2 id="l2" d="M396,228 H454" active={flow("competitor", "content_gap")} />
            <Link2 id="l3" d="M606,228 H626 V310 H110 V415" active={flow("content_gap", "fact_check")} />
            <Link2 id="l4" d="M186,538 H244" active={flow("fact_check", "writer")} />
            <Link2 id="l5" d="M396,538 H454" active={flow("writer", "seo_qa")} />
            <Link2 id="l6" d="M606,538 H700 V418 H748" active={(data?.boss.publish.length ?? 0) > 0 || flow("seo_qa", "writer")} />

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
              {sel === "boss" && <rect x="-104" y="-108" width="208" height="170" rx="14" fill="none" stroke="#6366f1" strokeWidth="2" strokeDasharray="6 4" />}
              <rect x="-104" y="-108" width="208" height="170" rx="14" fill="transparent" />
              <g transform="translate(0,-78)">
                <rect x="-62" y="-14" width="124" height="20" rx="10" fill={(data?.boss.publish.length ?? 0) ? "#16a34a" : "#94a3b8"} />
                <text y="0" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">✓ {data?.boss.publish.length ?? 0} bài chờ đăng</text>
                <g transform="translate(0,26)">
                  <rect x="-62" y="-14" width="124" height="20" rx="10" fill={(data?.boss.attention.length ?? 0) ? "#ea580c" : "#94a3b8"} />
                  <text y="0" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">! {data?.boss.attention.length ?? 0} việc cần xem</text>
                </g>
              </g>
              <Person m={{ skin: "#e8bb94", hair: "#222", shirt: "#1e293b" }} status={bossN ? "working" : "idle"} boss />
              <rect x="-72" y="10" width="144" height="46" rx="8" fill="#7c5a36" stroke="#5c4226" />
              <rect x="-72" y="10" width="144" height="6" rx="3" fill="#9a7447" />
              <rect x="-26" y="24" width="34" height="8" rx="2" fill="#334155" />
              <text x="0" y="76" textAnchor="middle" fontSize="12.5" fontWeight="700" fill="#1e293b">Bạn · Giám đốc</text>
            </g>
            <text x="822" y="692" textAnchor="middle" fontSize="11" fill="#64748b">↺ Measurement đẩy bài học ngược về Research</text>
          </svg>
        </div>

        <aside className="space-y-3" aria-live="polite">
          <div className="rounded-xl border bg-white p-3 text-sm shadow-sm">
            {!sel && <p className="text-slate-500">Bấm vào một nhân viên để xem họ đang làm gì, hàng đợi và nhật ký gần đây. Bấm vào “Bạn” để xem các việc cần bạn xử lý.</p>}

            {selAgent && selMeta && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-7 w-7 rounded-full" style={{ background: selMeta.shirt }} />
                  <div><b>{selMeta.name}</b> <span className="text-slate-500">· {AGENT_LABEL[selMeta.key]}</span></div>
                  <span className="ml-auto rounded px-2 py-0.5 text-xs font-medium" style={{ background: STATUS[selAgent.status].bubble, color: "#1e293b" }}>{STATUS[selAgent.status].label}</span>
                </div>
                <p className="text-xs text-slate-600">{AGENT_DESC[selMeta.key]}</p>
                <p><b>Đang:</b> {selAgent.doing}</p>
                {selAgent.topic && (
                  <p><b>Chủ đề:</b> {selAgent.topic.id.startsWith("d") ? selAgent.topic.keyword : <Link className="text-indigo-700 underline" href={`/topics/${selAgent.topic.id}`}>{selAgent.topic.keyword}</Link>}</p>
                )}
                {selAgent.queued > 0 && <p><b>Xếp hàng:</b> {selAgent.queued} việc</p>}
                {!!selAgent.pile.length && (
                  <div><b>Chờ trên bàn ({selAgent.pile.length}):</b>
                    <ul className="list-disc pl-5 text-xs">{selAgent.pile.map((p) => <li key={p.id}>{p.id.startsWith("d") ? p.keyword : <Link className="text-indigo-700 underline" href={`/topics/${p.id}`}>{p.keyword}</Link>}</li>)}</ul>
                  </div>
                )}
                {selMeta.link !== "/" && <Link className="inline-block rounded bg-indigo-600 px-3 py-1 text-xs font-medium text-white" href={selMeta.link}>Mở trang {selMeta.role}</Link>}
                <div>
                  <b>Công việc gần đây</b>
                  {!selAgent.recent.length && <p className="text-xs text-slate-400">Chưa có.</p>}
                  {selAgent.recent.map((j, i) => (
                    <details key={i} className="mt-1 rounded border p-1.5 text-xs">
                      <summary className="cursor-pointer"><b>{j.agent}</b> · {j.status}{j.error && <span className="text-red-600"> — {j.error.slice(0, 60)}</span>}</summary>
                      <pre className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap text-[11px] text-slate-600">{j.lines.join("\n") || "(chưa có log)"}</pre>
                    </details>
                  ))}
                </div>
              </div>
            )}

            {sel === "boss" && data && (
              <div className="space-y-2">
                <b>Bạn · Giám đốc</b>
                <div><b className="text-green-700">Chờ bạn đăng ({data.boss.publish.length})</b>
                  <ul className="list-disc pl-5 text-xs">{data.boss.publish.map((p) => <li key={p.id}>{p.id.startsWith("d") ? p.keyword : <Link className="text-indigo-700 underline" href={`/topics/${p.id}`}>{p.keyword}</Link>}</li>)}{!data.boss.publish.length && <li className="list-none text-slate-400">Không có</li>}</ul>
                </div>
                <div><b className="text-orange-700">Cần bạn xem ({data.boss.attention.length})</b>
                  <ul className="list-disc pl-5 text-xs">{data.boss.attention.map((p) => <li key={p.id}>{p.id.startsWith("d") ? p.keyword : <Link className="text-indigo-700 underline" href={`/topics/${p.id}`}>{p.keyword}</Link>} — {p.why}</li>)}{!data.boss.attention.length && <li className="list-none text-slate-400">Không có</li>}</ul>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border bg-white p-3 text-sm shadow-sm">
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
              {!data?.feed.length && <li className="text-slate-400">Văn phòng đang yên ắng. Thử nhập một từ khoá ở Dashboard.</li>}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
