import React from "react";
import { FUTURE, QUOTES } from "../data";
import { clamp, inOut, mix, outExpo, seg, smooth, step } from "../motion";
import { FONT } from "../theme";
import { Rise, rich } from "../Text";
import type { GP } from "./Claude";

const label = (c: GP["c"], size = 30, weight = 800): React.SVGProps<SVGTextElement> => ({ fontFamily: FONT, fontSize: size, fontWeight: weight, fill: c.ink });

/** 01 · 경력에 안주하지 않았다 — already up where the flag stands, and still taking the next step */
export const Stairs: React.FC<GP> = ({ t, h, c }) => {
  const names = ["개발 환경", "LLM", "RAG", "Agent", "Claude Code"], x0 = 108, sw = 134, ground = h - 30, rise = (ground - 44) / 5;
  const tread = (i: number) => [x0 + i * sw + sw / 2, ground - (i + 1) * rise];
  let d = `M0 ${ground}H${x0}`; for (let i = 0; i < 5; i++) d += `V${ground - (i + 1) * rise}H${x0 + (i + 1) * sw}`;
  const p = seg(t, 14, 84), hop = clamp((t - 22) / 13, 0, 5), k = Math.min(4, Math.floor(hop)), u = hop >= 5 ? 1 : hop - k;
  const from = k === 0 ? [58, ground] : tread(k - 1), to = tread(k), e = smooth(u);
  const bx = mix(from[0], to[0], e), by = mix(from[1], to[1], e) - 40 * Math.sin(Math.PI * e) - 17;
  return (
    <g>
      <path d={d} fill="none" stroke={c.ink} strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" pathLength={1} strokeDasharray={`${p} 2`} />
      <g opacity={step(t, 8, 4)}><line x1={8} y1={ground} x2={8} y2={ground - 104} stroke={c.dim} strokeWidth={4} strokeLinecap="round" /><path d={`M8 ${ground - 104}h96v44h-96z`} fill={c.soft} /><text {...label(c, 27, 700)} x={56} y={ground - 72} textAnchor="middle">본부장</text></g>
      {names.map((n, i) => { const q = tread(i), s = step(t, 22 + (i + 1) * 13 - 4, 3.5, 0.65), now = (i === k && hop > i + 0.5) || (hop >= 5 && i === 4); return <text key={i} {...label(c, 30, 800)} fill={now ? c.accent : c.ink} x={i === 4 ? q[0] - sw / 2 + 16 : q[0]} y={q[1] + 42} textAnchor={i === 4 ? "start" : "middle"} opacity={Math.min(1, s)} transform={`translate(0 ${8 * (1 - s)})`}>{n}</text>; })}
      {t > 20 ? <circle cx={bx} cy={by} r={17} fill={c.accent} /> : null}
    </g>
  );
};

/** 02 · 직무 경계를 허물었다 — the box he worked in gives way, and everything he made this year is inside the new one */
export const Boundary: React.FC<GP> = ({ t, h, c }) => {
  const mid = h / 2, e = inOut(seg(t, 46, 68)), shake = t > 36 && t < 47 ? 5 * Math.sin(t * 2.4) * ((t - 36) / 11) : 0;
  const x = mix(24, 4, e) + shake, y = mix(mid - 78, 6, e), w = mix(350, 842, e), hh = mix(156, h - 12, e), a = step(t, 10, 4, 0.7);
  const chips: [string, number, number][] = [["코딩", 478, -66], ["프로토타입", 692, -66], ["디자인", 500, 66], ["영상", 690, 66]];
  return (
    <g>
      <g transform={`translate(${24 + 175} ${mid}) scale(${a}) translate(${-(24 + 175)} ${-mid})`}>
        <rect x={x} y={y} width={w} height={hh} rx={30} fill="none" stroke={c.dim} strokeWidth={4} strokeDasharray="12 12" opacity={1 - e} />
        <rect x={x} y={y} width={w} height={hh} rx={30} fill="none" stroke={c.accent} strokeWidth={5} opacity={e} />
        <text {...label(c, 38, 800)} x={199} y={mid + 14} textAnchor="middle">영업 · 사업관리</text>
      </g>
      {chips.map(([n, cx, dy], i) => { const s = step(t, 62 + i * 8, 4, 0.6), wd = n.length * 40 + 56, u = outExpo(seg(t, 62 + i * 8, 80 + i * 8));
        return s > 0 ? <g key={i} transform={`translate(${mix(199, cx, u)} ${mix(mid, mid + dy, u)}) scale(${s})`}><rect x={-wd / 2} y={-37} width={wd} height={74} rx={37} fill={c.accent} /><text {...label(c, 40, 800)} fill={c.onAccent} x={0} y={14} textAnchor="middle">{n}</text></g> : null; })}
    </g>
  );
};

/** 03 · 회사의 미래 먹거리 — eight things with a name, and the line from this year's revenue to being here later */
export const Future: React.FC<GP> = ({ t, h, c }) => {
  const y = h - 66, p = inOut(seg(t, 84, 124));
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: 850, display: "flex", flexWrap: "wrap", gap: 14 }}>
        {FUTURE.map((n, i) => { const s = step(t, 20 + i * 7, 4, 0.62); return <div key={i} style={{ transform: `scale(${s})`, transformOrigin: "0 50%", opacity: Math.min(1, s * 2), visibility: s < 0.1 ? "hidden" : "visible", border: `3px solid ${c.accent}`, borderRadius: 999, padding: "10px 24px", fontSize: 34, fontWeight: 700, color: c.ink, lineHeight: "42px", whiteSpace: "nowrap" }}>{n}</div>; })}
      </div>
      <svg width={850} height={h} viewBox={`0 0 850 ${h}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <line x1={14} y1={y} x2={836} y2={y} stroke={c.soft} strokeWidth={6} strokeLinecap="round" opacity={step(t, 76, 4)} />
        <line x1={14} y1={y} x2={mix(14, 836, p)} y2={y} stroke={c.accent} strokeWidth={6} strokeLinecap="round" opacity={p > 0 ? 1 : 0} />
        <circle cx={14} cy={y} r={13 * step(t, 76, 4, 0.6)} fill={c.ink} />
        <circle cx={836} cy={y} r={13 * step(t, 118, 4, 0.6)} fill={c.accent} />
        <text {...label(c, 36, 700)} x={0} y={y + 58} opacity={step(t, 78, 4)}>현재의 매출</text>
        <text {...label(c, 36, 800)} fill={c.accent} x={850} y={y + 58} textAnchor="end" opacity={step(t, 118, 4)}>미래의 생존</text>
      </svg>
    </>
  );
};

/** 04 · 리더십 철학 — four sentences, one at a time, each long enough to be read */
export const QUOTE_AT = 40, QUOTE_LEN = 60;
export const Quotes: React.FC<GP> = ({ t, D, h, c }) => {
  const k = clamp(Math.floor((t - QUOTE_AT) / QUOTE_LEN), 0, 3), a = QUOTE_AT + k * QUOTE_LEN, on = step(t, QUOTE_AT - 4, 4), top = Math.max(0, (h - 400) / 2 - 10);
  return (
    <div style={{ position: "absolute", left: 0, top, width: 850, height: 400, opacity: Math.min(1, on * 1.5) }}>
      <div style={{ position: "absolute", left: 0, top: 30, width: 9, height: 272 * on, borderRadius: 5, background: c.accent }} />
      <div style={{ position: "absolute", left: 40, top: 14, fontSize: 130, lineHeight: "104px", fontWeight: 900, color: c.accent }}>“</div>
      <div style={{ position: "absolute", left: 40, top: 134, fontSize: 56, fontWeight: 800, color: c.ink, letterSpacing: "-0.035em" }}>
        {QUOTES[k].map((l, i) => <Rise key={`${k}-${i}`} t={t} at={a + i * 4} out={k < 3 ? a + QUOTE_LEN - 8 : D - 8} h={80} dur={16}>{rich(l, c.accent, 800)}</Rise>)}
      </div>
      <div style={{ position: "absolute", left: 40, top: 346, display: "flex", gap: 12 }}>
        {QUOTES.map((_, i) => <div key={i} style={{ width: i === k ? 64 : 18, height: 12, borderRadius: 6, background: i <= k && t >= QUOTE_AT ? c.accent : c.soft }} />)}
      </div>
    </div>
  );
};

/** 05 · 실행력 — idea, scenario, picture, build, check: and then the way from the first to the last gets short */
export const Pipeline: React.FC<GP> = ({ t, h, c }) => {
  const names = ["아이디어", "시나리오", "시각화", "구현", "검증"], y = h / 2 - 30, p = inOut(seg(t, 18, 70)), cl = inOut(seg(t, 98, 128));
  const xs = names.map((_, i) => mix(62 + i * 181.5, 425 + (i - 2) * 54, cl));
  return (
    <g>
      <line x1={xs[0]} y1={y} x2={xs[4]} y2={y} stroke={c.soft} strokeWidth={6} strokeLinecap="round" opacity={step(t, 10, 4)} />
      <line x1={xs[0]} y1={y} x2={mix(xs[0], xs[4], p)} y2={y} stroke={c.accent} strokeWidth={8} strokeLinecap="round" opacity={p > 0 ? 1 : 0} />
      {names.map((n, i) => { const on = smooth(clamp((p * 4 - i) * 5 + 1)), a = step(t, 10 + i * 3, 4, 0.7), end = i === 0 || i === 4; return (
        <g key={i}>
          <circle cx={xs[i]} cy={y} r={(end ? 26 : mix(26, 15, cl)) * a} fill={on > 0.5 ? c.accent : c.bg} stroke={on > 0.5 ? c.accent : c.ink} strokeWidth={5} />
          <text {...label(c, 34, 800)} x={clamp(xs[i], 70, 800)} y={y + 82} textAnchor="middle" opacity={a * (1 - Math.min(1, cl * 2.5))}>{n}</text>
        </g>); })}
      <text {...label(c, 48, 900)} x={xs[0] - 46} y={y + 17} textAnchor="end" opacity={clamp(cl * 2 - 1)}>아이디어</text>
      <text {...label(c, 48, 900)} fill={c.accent} x={xs[4] + 46} y={y + 17} textAnchor="start" opacity={clamp(cl * 2 - 1)}>결과물</text>
    </g>
  );
};
