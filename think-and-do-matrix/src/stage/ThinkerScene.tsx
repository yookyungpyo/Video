import React from "react";
import { CUE, SPAN } from "../config/cues";
import { Person } from "../components/Person";
import { SANS, STAGE, WHITE, easeBack, easeOut, ramp, rand } from "../theme";

// THINKERS — 무한 반복. Hand on his chin, and one big thought: it fills up to 99 % — and starts again from 0.
// Round and round; he never takes the hand from his chin.
const F = STAGE.floor;
const ME = 250, S = 1.34;
const [CX, CY, R] = [700, 236, 150];
export const ThinkerScene: React.FC<{ g: number }> = ({ g }) => {
  const [a] = SPAN.THINKERS;
  const t = g - a;
  const round = ((Math.max(0, g - CUE.start3) % CUE.round3) + CUE.round3) % CUE.round3;
  const started = g >= CUE.start3;
  const climbing = started && round < CUE.climb3;
  const u = climbing ? easeOut(round / CUE.climb3) : 0;
  const pct = !started ? 0 : climbing ? Math.min(99, Math.round(99 * u)) : 0;
  const back = started && !climbing ? (round - CUE.climb3) / (CUE.round3 - CUE.climb3) : 1;
  const jolt = back < 1 ? (rand(g * 3.3) - 0.5) * 14 * (1 - back) : 0;        // the thought shakes as it falls back to 0
  const shown = !started ? 0 : climbing ? 0.99 * u : 0.99 * (1 - easeOut(Math.min(1, back * 1.6)));
  const C = 2 * Math.PI * R;
  const pop = ramp(g, a + 4, a + 14, easeBack);
  return (
    <>
      <svg width={STAGE.w} height={STAGE.h} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={50} y1={F} x2={STAGE.w - 50} y2={F} stroke="#2E3033" strokeWidth={4} strokeLinecap="round" />
        {/* from his head to the thought */}
        {[0, 1, 2].map((i) => <circle key={i} cx={ME + 76 + i * 62} cy={F - 340 - i * 12 + i * i * 8} r={9 + i * 7} fill="none" stroke={WHITE} strokeWidth={5} opacity={0.85 * ramp(g, a + 2 + i * 3, a + 8 + i * 3)} />)}
        {/* the thought: a ring that fills to 99 % and empties again */}
        <g transform={`translate(${(CX + jolt).toFixed(1)}, ${CY}) scale(${pop.toFixed(3)})`}>
          <circle r={R + 34} fill="#101214" stroke={WHITE} strokeWidth={5} />
          <circle r={R} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={22} />
          <circle r={R} fill="none" stroke={WHITE} strokeWidth={22} strokeLinecap="round" strokeDasharray={`${(C * shown).toFixed(1)} ${C.toFixed(1)}`} transform="rotate(-90)" />
          {/* it keeps going round */}
          {[0, 1, 2].map((i) => { const ang = t * 0.11 + (i * Math.PI * 2) / 3; return <circle key={i} cx={Math.cos(ang) * (R + 34)} cy={Math.sin(ang) * (R + 34)} r={9} fill={WHITE} />; })}
        </g>
        <Person x={ME} y={F} s={S} pose={{ armF: [32, 138], armB: [26, 60], legF: [5, -3], legB: [-6, -3], lean: 3, nod: 4 + 2 * Math.sin(t / 9) }} />
      </svg>
      <div style={{ position: "absolute", left: CX - 200 + jolt, top: CY - 60, width: 400, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 104, lineHeight: "120px", color: WHITE, fontVariantNumeric: "tabular-nums",
        opacity: pop * (climbing || !started ? 1 : 0.55), transform: `scale(${pop.toFixed(3)})` }}>{pct}<span style={{ fontSize: 56 }}>%</span></div>
    </>
  );
};
