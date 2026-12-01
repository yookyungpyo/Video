import React from "react";
import { CUE } from "../config/cues";
import { Person, walk } from "../components/Person";
import { GREY, ICE, STAGE, WHITE, easeOut, ramp } from "../theme";

// WATCHERS — 정체. Work goes past him: colleagues carry boxes across, a task in front of him keeps calling.
// He only turns his eyes. In the middle of the sentence time stops — and nothing on this stage moves again.
const F = STAGE.floor;
const Box: React.FC<{ x: number; y: number; w?: number; c?: string }> = ({ x, y, w = 40, c = "#8A8F95" }) => <rect x={x - w / 2} y={y - w * 0.8} width={w} height={w * 0.8} rx={4} fill="none" stroke={c} strokeWidth={4} />;
export const WatcherScene: React.FC<{ g: number }> = ({ g }) => {
  const { start2: a, freeze2: f } = CUE;
  const t = Math.min(g, f) - a;                          // the stage's own clock — it stops at f
  const k = g - f;
  const frozen = k >= 0;
  const cold = ramp(g, f, f + 10, easeOut);
  // two colleagues at work, further back
  const w1 = -60 + t * 6.4;
  const w2 = STAGE.w + 40 - Math.max(0, t - 26) * 5.6;
  const tone = frozen ? "#7E8A94" : "#7A7F85";
  const me = 250;
  const nearest = Math.abs(w1 - me) < Math.abs(w2 - me) ? w1 : w2;
  const look = Math.max(-1, Math.min(1, (nearest - me) / 260));
  const blink = !frozen && Math.floor(t / 9) % 2 === 0;
  const ticks = Math.floor(Math.max(0, t - 2) / CUE.tick2);
  const part = (Math.max(0, t - 2) % CUE.tick2) / CUE.tick2;
  const hand = (ticks + (frozen ? Math.min(part, 0.5) : Math.min(1, part * 4))) * 30 + (frozen && k < 7 ? Math.sin(k * 2.6) * 2.4 * (1 - k / 7) : 0);
  const waves = [0, 7].map((d) => (k - d) / 28);
  return (
    <>
      <svg width={STAGE.w} height={STAGE.h} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={50} y1={F} x2={STAGE.w - 50} y2={F} stroke="#3A3D40" strokeWidth={3} />
        <line x1={50} y1={F - 34} x2={STAGE.w - 50} y2={F - 34} stroke="#232527" strokeWidth={2} />
        {/* the others: carrying their boxes across */}
        <g opacity={0.85}>
          <Person x={w1} y={F - 34} s={0.66} color={tone} pose={{ ...walk(t * 0.42), armF: [62, 30], armB: [56, 30] }} eyes={false} />
          <g transform={`translate(${w1 + 40}, ${F - 34 - 92})`}><Box x={0} y={0} w={38} c={tone} /></g>
          <Person x={w2} y={F - 34} s={0.66} flip color={tone} pose={{ ...walk(t * 0.4 + 2), armF: [62, 30], armB: [56, 30] }} eyes={false} />
          <g transform={`translate(${w2 - 40}, ${F - 34 - 92})`}><Box x={0} y={0} w={38} c={tone} /></g>
        </g>
        {/* the task in front of him: it keeps asking */}
        <rect x={500} y={F - 96} width={124} height={96} rx={8} fill="#17191B" stroke={frozen ? ICE : "#BFC3C7"} strokeWidth={4} />
        <line x1={500} y1={F - 62} x2={624} y2={F - 62} stroke={frozen ? ICE : "#BFC3C7"} strokeWidth={3} />
        <g transform={`translate(650, ${F - 128})`} opacity={frozen ? 0.5 : blink ? 1 : 0.25}>
          <circle r={24} fill="none" stroke={frozen ? ICE : WHITE} strokeWidth={4} />
          <line x1={0} y1={-12} x2={0} y2={4} stroke={frozen ? ICE : WHITE} strokeWidth={5} strokeLinecap="round" /><circle cx={0} cy={12} r={3} fill={frozen ? ICE : WHITE} />
        </g>
        {/* grey wave when time stops */}
        {waves.map((u, i) => (u > 0 && u < 1 ? <circle key={i} cx={me} cy={F - 140} r={50 + 520 * easeOut(u)} fill="none" stroke={GREY} strokeWidth={12 * (1 - u) + 2} opacity={0.6 * (1 - u)} /> : null))}
        {/* him: hands down, only the eyes move */}
        <Person x={me} y={F} s={1} color={frozen ? ICE : WHITE} pose={{ look, armF: [4, 6], armB: [-6, 6], legF: [4, -3], legB: [-5, -3] }} glow={frozen ? `rgba(190,220,245,${(0.6 * cold).toFixed(2)})` : undefined} />
        {/* clock */}
        <g transform={`translate(${STAGE.w - 96}, 92)`}>
          <circle r={44} fill="#101214" stroke={frozen ? ICE : "#DADADA"} strokeWidth={4} />
          {Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={-38} x2={0} y2={i % 3 === 0 ? -29 : -33} stroke={frozen ? ICE : "#DADADA"} strokeWidth={i % 3 === 0 ? 3.5 : 2} transform={`rotate(${i * 30})`} />)}
          <line x1={0} y1={8} x2={0} y2={-32} stroke={frozen ? ICE : WHITE} strokeWidth={4} strokeLinecap="round" transform={`rotate(${hand.toFixed(2)})`} />
          <circle r={4.5} fill={frozen ? ICE : WHITE} />
        </g>
      </svg>
      {frozen && <div style={{ position: "absolute", inset: 0, opacity: cold, background: "radial-gradient(ellipse 75% 75% at 50% 50%, transparent 45%, rgba(170,200,225,0.14) 100%)", boxShadow: "inset 0 0 60px rgba(190,215,235,0.2)" }} />}
      {frozen && k < 3 && <div style={{ position: "absolute", inset: 0, background: "#FFFFFF", opacity: [0.24, 0.12, 0.04][k] }} />}
    </>
  );
};
