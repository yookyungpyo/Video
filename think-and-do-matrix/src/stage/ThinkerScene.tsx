import React from "react";
import { CUE, SPAN } from "../config/cues";
import { Person, Pose } from "../components/Person";
import { SANS, STAGE, WHITE, easeBack, easeInOut, easeOut, ramp, rand } from "../theme";

// THINKERS — 무한 반복. Hand on his chin, the thoughts multiply and go round and round. Every time the plan is
// 99 % ready his other hand goes towards the start button — hesitates — comes back. And the plan starts over.
const F = STAGE.floor;
const Idea: React.FC<{ kind: number }> = ({ kind }) => {
  const st = { fill: "none", stroke: WHITE, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  if (kind === 0) return <g {...st}><path d="M-7,-6 a7,7 0 1 1 9,7 v5" /><circle cx={2} cy={12} r={1.2} fill={WHITE} /></g>;                       // ?
  if (kind === 1) return <g {...st}><circle r={9} cy={-3} /><line x1={-4} y1={10} x2={4} y2={10} /></g>;                                          // bulb
  if (kind === 2) return <g {...st}><polyline points="-10,8 -3,0 3,5 10,-8" /></g>;                                                              // chart
  if (kind === 3) return <g {...st}><rect x={-8} y={-9} width={16} height={18} rx={2} /><line x1={-4} y1={-3} x2={4} y2={-3} /><line x1={-4} y1={3} x2={4} y2={3} /></g>; // doc
  return <g {...st}><circle r={4} /><circle r={10} strokeDasharray="4 5" /></g>;                                                                  // gear
};
export const ThinkerScene: React.FC<{ g: number }> = ({ g }) => {
  const [a] = SPAN.THINKERS;
  const t = g - a;
  const round = ((Math.max(0, g - CUE.start3) % CUE.round3) + CUE.round3) % CUE.round3;
  const started = g >= CUE.start3;
  const climbing = started && round < CUE.climb3;
  const u = climbing ? round / CUE.climb3 : 0;
  const pct = !started ? 0 : climbing ? Math.min(99, Math.round(99 * easeOut(u))) : 0;
  const back = started && !climbing ? (round - CUE.climb3) / (CUE.round3 - CUE.climb3) : 0;      // 0 → 1 while it falls back
  // the hand that never presses: out while the plan nears 99 %, a tremble at the top, and back
  const reach = climbing ? ramp(u, 0.5, 0.96, easeInOut) : 1 - easeInOut(back);
  const tremble = (climbing && u > 0.9) || (!climbing && started && back < 0.3) ? Math.sin(g * 2.4) * 3 : 0;
  const pose: Pose = { armF: [34, 136], armB: [-4 + 84 * reach + tremble, 8 + 4 * reach], legF: [5, -4], legB: [-6, -4], look: 0.3 + 0.5 * reach, lean: 2 };
  const count = Math.min(9, 3 + Math.floor(t / 16));
  const cx = 640, cy = 196;
  return (
    <>
      <svg width={STAGE.w} height={STAGE.h} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={50} y1={F} x2={STAGE.w - 50} y2={F} stroke="#3A3D40" strokeWidth={3} />
        {/* the start button — never pressed */}
        <rect x={372} y={F - 206} width={16} height={206} fill="#2A2C2E" />
        <g transform={`translate(380, ${F - 186})`}>
          <circle r={36} fill="#17191B" stroke={WHITE} strokeWidth={4} opacity={0.55 + 0.45 * reach} />
          <polygon points="-9,-14 15,0 -9,14" fill={WHITE} opacity={0.55 + 0.45 * reach} />
        </g>
        {/* thoughts: three dots up from his head, then more and more ideas on one orbit */}
        {[0, 1, 2].map((i) => <circle key={i} cx={282 + i * 34} cy={F - 262 - i * 22} r={5 + i * 3} fill="none" stroke={WHITE} strokeWidth={3} opacity={0.7 * ramp(g, a + 2 + i * 3, a + 8 + i * 3)} />)}
        <ellipse cx={cx} cy={cy} rx={196} ry={92} fill="none" stroke={WHITE} strokeWidth={1.5} strokeDasharray="4 10" opacity={0.3 * ramp(g, a + 6, a + 16)} />
        {Array.from({ length: count }, (_, i) => {
          const born = a + 8 + i * 16 - (i < 3 ? i * 12 : 32);
          const s = ramp(g, born, born + 9, easeBack);
          if (s <= 0) return null;
          const ang = (i / 9) * Math.PI * 2 + t * 0.075;
          const x = cx + Math.cos(ang) * 196, y = cy + Math.sin(ang) * 92;
          const shake = !climbing && started ? (rand(g * 3.1 + i) - 0.5) * 8 * (1 - back) : 0;
          return (
            <g key={i} transform={`translate(${(x + shake).toFixed(1)}, ${y.toFixed(1)}) scale(${s.toFixed(3)})`}>
              <circle r={30} fill="#141414" stroke={WHITE} strokeWidth={3} opacity={0.9} />
              <Idea kind={i % 5} />
            </g>
          );
        })}
        <Person x={236} y={F} s={1} pose={pose} />
      </svg>
      {/* the plan: up to 99 %, and again from 0 */}
      <div style={{ position: "absolute", left: 500, top: 172, width: 280, opacity: ramp(g, a + 8, a + 16) }}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 54, color: WHITE, textAlign: "center", fontVariantNumeric: "tabular-nums", lineHeight: 1, opacity: climbing ? 1 : 0.5, transform: `scale(${climbing ? 1 : 0.9})` }}>{pct}%</div>
        <div style={{ marginTop: 12, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.16)", overflow: "hidden" }}><div style={{ width: `${pct}%`, height: "100%", background: WHITE, borderRadius: 5 }} /></div>
      </div>
    </>
  );
};
