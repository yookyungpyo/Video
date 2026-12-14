import React from "react";
import { K } from "../data";
import { Avatar, Btn, CutProps, Panel, ScrollBar, Tick } from "../components/Kit";
import { Bars, Before, Chip } from "../components/Space";
import { Callout, Cursor, Frame, FL, Hl, Sticky, Ui, onCanvas, path, topOf } from "../components/Ui";
import { LINE, MUTE, NAVY, NAVY_RGB, SHADOW_SOFT, SOFT, T, VIOLET, VIOLET_RGB, WHITE, easeExpo, easeInOut, hit, kf, mix, ramp, spring } from "../theme";

const SEEN = [9, 20, 6], tile = (i: number): [number, number] => [300 + (i % 8) * 168, 226 + Math.floor(i / 8) * 146];
/** the loans as tiles: `lit(i)` 0–1 says how much each one is looked at */
const Tiles: React.FC<{ f: number; lit: (i: number) => number; opacity?: number; transform?: string }> = ({ f, lit, opacity = 1, transform }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity, transform, transformOrigin: "960px 500px" }}>
    {Array.from({ length: 32 }, (_, i) => { const [x, y] = tile(i), v = ramp(f, (i % 8) + Math.floor(i / 8) * 2, 10 + (i % 8) + Math.floor(i / 8) * 2), k = lit(i); return (
      <div key={i} style={{ position: "absolute", left: x, top: y, width: 148, height: 122, borderRadius: 18, background: k > 0 ? WHITE : "rgba(255,255,255,0.5)", border: `2px solid ${k > 0.5 ? VIOLET : LINE}`, boxShadow: k > 0.5 ? SHADOW_SOFT : undefined, opacity: v * mix(0.55, 1, k), transform: `scale(${1 + 0.06 * k * (1 - k) * 4})`, boxSizing: "border-box" }}>
        <div style={{ position: "absolute", left: 16, top: 18, width: 54, height: 10, borderRadius: 5, background: k > 0.5 ? NAVY : LINE }} />
        <div style={{ position: "absolute", left: 16, top: 44, width: 110, height: 8, borderRadius: 4, background: SOFT }} />
        <div style={{ position: "absolute", left: 16, top: 62, width: 80, height: 8, borderRadius: 4, background: SOFT }} />
        <svg width={28} height={28} viewBox="0 0 26 26" style={{ position: "absolute", right: 12, bottom: 10, opacity: k, transform: `scale(${mix(0.4, 1, k)})` }}><circle cx="13" cy="13" r="13" fill={VIOLET} /><path d="M7 13.5 L11.3 17.5 L19 9.5" fill="none" stroke={WHITE} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    ); })}
  </div>
);

/** C36 — BEFORE: after the loan was made, only a few could be looked at. */
export const C36: React.FC<CutProps> = ({ f }) => {
  const ticks = K(36, "tick"), keys = [[6, 1500, 780], ...ticks.flatMap((t, i) => { const [x, y] = tile(SEEN[i]); return [[t - 4, x + 74, y + 61], [t + 12, x + 74, y + 61]]; }), [118, 1500, 700]];
  const m = kf(f, keys, easeInOut);
  return (
    <>
      <Before f={f} />
      <Tiles f={f} lit={(i) => { const k = SEEN.indexOf(i); return k < 0 ? 0 : ramp(f, ticks[k], ticks[k] + 8); }} />
      <svg width={260} height={260} viewBox="-130 -130 260 260" style={{ position: "absolute", left: m[0] - 130, top: m[1] - 130, opacity: ramp(f, 6, 14), filter: `drop-shadow(0 16px 22px rgba(${NAVY_RGB},0.25))` }}>
        <circle r={78} fill="rgba(255,255,255,0.22)" stroke={NAVY} strokeWidth={13} />
        <line x1={58} y1={58} x2={112} y2={112} stroke={NAVY} strokeWidth={20} strokeLinecap="round" />
      </svg>
      <Chip x={960} y={846} text="일부 표본만 점검" tone="navy" size={27} align="center" opacity={ramp(f, 84, 94)} />
    </>
  );
};

/** C37 — now every loan is looked at, together with the AI (B-27). */
export const C37: React.FC<CutProps> = ({ f }) => {
  const h0 = K(37, "hit")[0], cam = kf(f, [[0, 2057, 900, 1.6], [74, 2057, 900, 1.6], [150, 2057, 2150, 1.6]]), P = onCanvas(FL, "B-27", cam), go = ramp(f, h0 - 4, h0 + 12, easeExpo);
  const a = ramp(f, h0 + 14, h0 + 26) * (1 - ramp(f, 72, 80));
  return (
    <>
      <Tiles f={1000} lit={(i) => Math.max(SEEN.includes(i) ? 1 : 0, ramp(f, 3 + (i % 8) * 2 + Math.floor(i / 8) * 3, 11 + (i % 8) * 2 + Math.floor(i / 8) * 3))} opacity={1 - go} transform={`scale(${1 + 0.12 * go})`} />
      <Ui name="B-27" frame={FL} cam={cam} opacity={go} transform={`scale(${mix(0.9, 1, go)})`}>
        <Hl r={[926, 372, 3189, 452]} v={a} pad={10} />
      </Ui>
      <ScrollBar frame={FL} p={(cam[1] - 900) / 4900} span={0.2} opacity={ramp(f, h0 + 10, h0 + 20)} />
      <Callout p={P(3189, 412)} x={1460} y={230} text="모든 여신을 AI와 점검" sub="감리 수행 현황을 한눈에" v={a} />
      <Chip x={1460} y={560} text="여신 점검 대시보드" tone="navy" size={25} opacity={ramp(f, 84, 94) * (1 - ramp(f, 142, 150))} dot />
    </>
  );
};

const TABS = ["재무분석", "채권보전분석", "동태분석", "여신분석", "내규/지침 분석", "산업점검", "공유차주 분석", "외부리포트 점검"];
const HEAD = 845, T0 = 62, STEP = 20;
/** C38 — B-30 → the eight analyses (B-31 … B-38, the header stays in place) → B-39, the draft opinion. */
export const C38: React.FC<CutProps> = ({ f }) => {
  const ticks = K(38, "tick"), h0 = K(38, "hit")[0], end = T0 + 8 * STEP, n = ticks.filter((t) => f >= t).length;
  const cam0 = kf(f, [[0, 2030, 697, 1.55], [14, 2030, 697, 1.55], [50, 2030, 1463, 1.55]]), P0 = onCanvas(FL, "B-30", cam0);
  const cur = path(f, [[38, 1250, 520], [T0 - 6, ...P0(1010, 1771)]]);
  const cam9 = kf(f, [[end, 2030, 697, 1.55], [270, 2030, 1100, 1.55]]);
  return (
    <>
      <Ui name="B-30" frame={FL} cam={cam0} opacity={ramp(f, 0, 6) * (1 - ramp(f, T0 + 4, T0 + 6))}>
        <Hl r={[870, 345, 3190, 740]} v={ramp(f, 4, 14) * (1 - ramp(f, 24, 32))} pad={8} fill={false} />
      </Ui>
      {TABS.map((_, i) => { const s = T0 + i * STEP, name = `B-${31 + i}`; if (f < s || f >= s + STEP + 5) return null; const cam = [2030, 697 + 520 * ramp(f, s + 3, s + STEP, easeInOut), 1.55]; return <Ui key={i} name={name} frame={FL} cam={cam} opacity={ramp(f, s, s + 5)} lift={0}><Sticky name={name} h={HEAD} top={topOf(FL, name, cam)} /></Ui>; })}
      <Ui name="B-39" frame={FL} cam={cam9} opacity={ramp(f, end, end + 6)} lift={0} />
      <Callout p={P0(3190, 540)} x={1460} y={200} text="AI 한 줄 요약" sub="감리 결과를 먼저 정리" v={ramp(f, 6, 18) * (1 - ramp(f, 24, 32))} />
      <div style={{ position: "absolute", left: 1460, top: 150, width: 390, opacity: ramp(f, T0 - 4, T0 + 6) * (1 - ramp(f, end - 2, end + 6)) }}>
        <div style={{ ...T(24, 700, VIOLET) }}>분석 Agent 8개가 함께</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginTop: 2 }}><span style={{ ...T(96, 800), transform: `scale(${1 + 0.12 * ticks.reduce((a, t) => a + hit(f, t, 8), 0)})`, display: "inline-block", transformOrigin: "0 80%" }}>{Math.max(1, Math.min(8, Math.floor((f - T0) / STEP) + 1))}</span><span style={T(44, 700, MUTE)}>/ 8</span></div>
        {TABS.map((t, i) => { const on = Math.floor((f - T0) / STEP) === i, done = i < n; return (
          <div key={i} style={{ position: "relative", height: 50, marginTop: 6, borderRadius: 14, background: on ? WHITE : "transparent", boxShadow: on ? SHADOW_SOFT : undefined, display: "flex", alignItems: "center", gap: 14, paddingLeft: 14, ...T(23, on ? 800 : 600, on || done ? NAVY : MUTE) }}>
            <span style={{ width: 24, height: 24, borderRadius: "50%", background: done ? VIOLET : on ? `rgba(${VIOLET_RGB},0.25)` : LINE, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{done ? <svg width={14} height={14} viewBox="0 0 26 26"><path d="M5 13.5 L11 19 L21 7.5" fill="none" stroke={WHITE} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}</span>{t}
          </div>
        ); })}
      </div>
      <Callout p={onCanvas(FL, "B-39", cam9)(3190, cam9[1] - 300)} x={1460} y={250} text="지적·권고 의견서 초안" sub="분석 결과를 모아 AI가 먼저 작성" v={ramp(f, h0, h0 + 12) * (1 - ramp(f, 262, 270))} />
      <Chip x={1460} y={470} text="최종 판단은 사람이" tone="navy" size={25} opacity={ramp(f, h0 + 12, h0 + 22) * (1 - ramp(f, 262, 270))} dot />
      <Cursor p={cur} f={f} clicks={[T0 - 2]} opacity={ramp(f, 38, 46) * (1 - ramp(f, T0 + 4, T0 + 10))} />
    </>
  );
};

/** C39 — and a person checks every single point. */
export const C39: React.FC<CutProps> = ({ f }) => {
  const ticks = K(39, "tick"), click = K(39, "click")[0], h0 = K(39, "hit")[0], done = f >= h0, rows = ["재무", "채권보전", "동태", "산업"];
  const cur = path(f, [[16, 1560, 800], ...ticks.flatMap((t, i) => [[t - 3, 1292, 300 + i * 112], [t + 5, 1292, 300 + i * 112]]), [click - 4, 1010, 790]]);
  return (
    <>
      <Avatar x={330} y={470} size={230} label="감리 담당자" opacity={ramp(f, 0, 10)} tone={NAVY} />
      <Panel x={620} y={150} w={760} h={720} title="AI 분석 결과" opacity={ramp(f, 0, 10)} transform={`translateY(${(1 - ramp(f, 0, 14, easeExpo)) * 30}px)`}>
        {rows.map((t, i) => (
          <div key={i} style={{ position: "absolute", left: 28, top: 92 + i * 112, width: 704, height: 96, borderRadius: 18, background: f >= ticks[i] ? `rgba(${VIOLET_RGB},0.05)` : SOFT, border: `1.5px solid ${f >= ticks[i] ? `rgba(${VIOLET_RGB},0.4)` : LINE}` }}>
            <div style={{ position: "absolute", left: 22, top: 30, width: 130, textAlign: "center", ...T(22, 700, WHITE), background: NAVY, borderRadius: 10, padding: "3px 0" }}>{t}</div>
            <Bars x={176} y={30} w={410} n={2} gap={24} />
            <Tick x={634} y={29} f={f} at={ticks[i]} size={38} />
          </div>
        ))}
        <Btn x={225} y={606} w={310} h={64} text={done ? "확인 완료" : "담당자 확인"} press={hit(f, click - 2, 10)} tone={done ? "navy" : "violet"} size={27} />
      </Panel>
      <Chip x={1440} y={330} text="AI가 먼저 분석" tone="violet" size={27} opacity={ramp(f, 10, 20)} dot />
      <Chip x={1440} y={420} text="사람이 하나하나 확인" tone="navy" size={27} opacity={ramp(f, ticks[0], ticks[0] + 10)} transform={`scale(${1 + 0.08 * hit(f, h0, 12)})`} dot />
      <Cursor p={cur} f={f} clicks={[...ticks, click]} opacity={ramp(f, 16, 24) * (1 - ramp(f, 112, 120))} />
      <div style={{ display: "none" }}>{spring(0, 0)}</div>
    </>
  );
};
export type { Frame };
