import React from "react";
import { K, STAGES, VERBS } from "../data";
import { CutProps } from "../components/Kit";
import { Orb, Person, Words } from "../components/Space";
import { BLUE, LINE, MUTE, NAVY, SHADOW, SHADOW_SOFT, T, VIOLET, VIOLET_RGB, WHITE, easeExpo, easeInOut, hit, mix, ramp, spring } from "../theme";

const SX = (i: number) => 260 + i * 280;
/** C40 — the six steps, complete: find, prepare, propose, review, look after, check. */
export const C40: React.FC<CutProps> = ({ f, g }) => {
  const pops = K(40, "pop"), grow = ramp(f, 0, 18, easeExpo), run = ramp(f, pops[0] - 6, pops[5] + 4), ox = mix(SX(0), SX(5), run);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: `translateY(${(1 - grow) * -250}px) scale(${mix(0.62, 1, grow)})`, transformOrigin: "960px 400px", opacity: ramp(f, 0, 8) }}>
      <div style={{ position: "absolute", left: SX(0), top: 396, width: SX(5) - SX(0), height: 8, borderRadius: 4, background: LINE }} />
      <div style={{ position: "absolute", left: SX(0), top: 396, width: (SX(5) - SX(0)) * run, height: 8, borderRadius: 4, background: `linear-gradient(90deg, ${NAVY}, ${VIOLET})` }} />
      {STAGES.map((name, i) => { const on = spring(f, pops[i], 0.25), k = Math.min(1, on); return (
        <React.Fragment key={i}>
          <div style={{ position: "absolute", left: SX(i) - 56, top: 344, width: 112, height: 112, borderRadius: "50%", background: k > 0 ? VIOLET : WHITE, border: `4px solid ${k > 0 ? VIOLET : LINE}`, boxShadow: k > 0 ? `0 14px 30px rgba(${VIOLET_RGB},0.35)` : SHADOW_SOFT, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", ...T(42, 800, k > 0 ? WHITE : MUTE), transform: `scale(${1 + 0.16 * hit(f, pops[i], 12)})` }}>{`0${i + 1}`}</div>
          <div style={{ position: "absolute", left: SX(i) - 140, top: 480, width: 280, textAlign: "center", ...T(29, 700, k > 0 ? NAVY : MUTE) }}>{name}</div>
          <div style={{ position: "absolute", left: SX(i) - 140, top: 548, width: 280, textAlign: "center", ...T(i === 5 ? 46 : 50, 800, VIOLET), opacity: Math.min(1, on * 1.8), transform: `translateY(${(1 - k) * 22}px) scale(${mix(0.8, 1, Math.min(1.08, on))})` }}>{VERBS[i]}</div>
        </React.Fragment>
      ); })}
      <Orb x={ox} y={250 + Math.sin(g * 0.1) * 6} size={110} g={g} opacity={ramp(f, 6, 16)} />
      <div style={{ display: "none" }}>{BLUE}{easeInOut(0)}</div>
    </div>
  );
};

/** C41 — the AI prepares, the member of staff decides. */
export const C41: React.FC<CutProps> = ({ f, g }) => {
  const h0 = K(41, "hit")[0], v = spring(f, 4);
  return (
    <>
      <div style={{ position: "absolute", left: 480 - 300, top: 500 - 300, width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 70%)", opacity: ramp(f, 0, 12) }} />
      <Person kind="rm" x={480} y={820 + (1 - Math.min(1, v)) * 40} size={520} g={g} opacity={Math.min(1, v * 1.6)} />
      <Orb x={900} y={330} size={120} g={g} opacity={ramp(f, 8, 18)} scale={mix(0.6, 1, Math.min(1.06, spring(f, 8)))} />
      <Words x={990} y={278} text="AI가 준비하고," f={f} at={12} step={6} size={88} align="left" accent={["AI"]} w={900} />
      <Words x={820} y={430} text="직원이 판단합니다" f={f} at={h0} step={7} size={104} align="left" w={1060} />
      <div style={{ position: "absolute", left: 824, top: 574, width: 840 * ramp(f, h0 + 10, h0 + 28, easeExpo), height: 10, borderRadius: 5, background: `linear-gradient(90deg, ${VIOLET}, ${BLUE})` }} />
    </>
  );
};

/** C42 — the ending: the line, the name, and the goal (a goal, not a result). */
export const C42: React.FC<CutProps> = ({ f, g }) => {
  const [h1, h2, h3] = K(42, "hit"), up = ramp(f, h2 - 10, h2 + 8, easeInOut), name = spring(f, h2), goal = spring(f, h3);
  return (
    <>
      <Orb x={960} y={mix(300, 236, up)} size={mix(210, 130, up)} g={g} opacity={ramp(f, 0, 12)} scale={mix(0.5, 1, Math.min(1.06, spring(f, 2)))} />
      {[0, 1].map((i) => { const k = ramp(f, h1 - 6 + i * 14, h1 + 30 + i * 14, easeExpo); return k <= 0 || k >= 1 ? null : <div key={i} style={{ position: "absolute", left: 960 - 110 - 300 * k, top: 300 - 110 - 300 * k, width: 220 + 600 * k, height: 220 + 600 * k, borderRadius: "50%", border: `3px solid ${VIOLET}`, opacity: (1 - k) * 0.4 }} />; })}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, opacity: 1 - up, transform: `translateY(${-up * 60}px)` }}>
        <Words x={960} y={470} text="여신 업무의 기다림은 더 짧게," f={f} at={h1} step={5} size={72} accent={["짧게"]} />
        <Words x={960} y={580} text="고객 곁은 더 든든하게" f={f} at={h1 + 24} step={5} size={72} accent={["든든하게"]} />
      </div>
      <div style={{ position: "absolute", left: 0, top: 340, width: 1920, textAlign: "center", opacity: Math.min(1, name * 1.8), transform: `scale(${mix(0.9, 1, Math.min(1.04, name))})`, ...T(128, 800) }}>우리은행 <span style={{ color: VIOLET }}>AI Agent</span></div>
      <div style={{ position: "absolute", left: 0, top: 520, width: 1920, textAlign: "center", opacity: ramp(f, h2 + 10, h2 + 22), ...T(38, 600, MUTE) }}>기다림은 더 짧게, 고객 곁은 더 든든하게</div>
      <div style={{ position: "absolute", left: 0, top: 650, width: 1920, display: "flex", justifyContent: "center", opacity: Math.min(1, goal * 1.8), transform: `translateY(${(1 - Math.min(1, goal)) * 26}px)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, padding: "22px 44px 22px 26px", borderRadius: 999, background: WHITE, boxShadow: SHADOW }}>
          <span style={{ ...T(30, 800, WHITE), background: VIOLET, borderRadius: 999, padding: "8px 24px" }}>목표</span>
          <span style={T(34, 600, MUTE)}>평균</span>
          <span style={{ ...T(76, 800, MUTE), lineHeight: 1 }}>10</span>
          <svg width={70} height={36} viewBox="0 0 70 36"><path d="M4 18 H60 M46 5 L61 18 L46 31" fill="none" stroke={VIOLET} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - ramp(f, h3 + 6, h3 + 20)} /></svg>
          <span style={{ ...T(92, 800, VIOLET), lineHeight: 1, transform: `scale(${1 + 0.18 * hit(f, h3 + 18, 14)})`, display: "inline-block" }}>6</span>
          <span style={T(40, 700)}>영업일 단축</span>
        </div>
      </div>
      <div style={{ display: "none" }}>{NAVY}</div>
    </>
  );
};
