import React from "react";
import { Ink } from "../components/Ink";
import { clamp, frac, outCubic, rnd, seg, step } from "../components/motion";
import { Robot } from "../components/Props";
import { BASE, LINE, T, WHITE } from "../config/tokens";
import { Place, SceneProps } from "./common";

/** 09 · AI LEVERAGE: the last field lights up and its blue floods the screen (the flood is a circle in Film.tsx; this drawing
 *  is revealed by it). Behind the figure the chart climbs. */
const BARS = [[590, 112], [682, 184], [774, 276], [866, 388], [958, 506]];
const ARROW = "M 70 1262 C 380 1200 650 1050 992 646";

export const Scene09: React.FC<SceneProps> = ({ f }) => {
  const c = T.s09, s = 2.4, sw = LINE / s;
  const hop = -16 * Math.abs(Math.sin((Math.PI * (f - 690)) / 15)) * seg(f, 694, 702);
  const ad = outCubic(seg(f, c.arrow[0], c.arrow[1]));
  return (
    <g>
      <defs><radialGradient id="glow" gradientUnits="userSpaceOnUse" cx={540} cy={1010} r={540}><stop offset="0" stopColor={WHITE} stopOpacity="0.22" /><stop offset="1" stopColor={WHITE} stopOpacity="0" /></radialGradient></defs>
      <g transform={`rotate(${f * 0.3} 540 1010)`}>{Array.from({ length: 12 }, (_, i) => <path key={i} d="M 540 1010 L 1080 968 L 1080 1052 Z" fill="url(#glow)" transform={`rotate(${i * 30} 540 1010)`} />)}</g>
      {Array.from({ length: 16 }, (_, i) => { const u = frac((f - 690) / (46 + rnd(i) * 40) + rnd(i, 2)); return <circle key={i} cx={90 + rnd(i, 4) * 900 + Math.sin(f * 0.1 + i) * 8} cy={BASE - u * 640} r={3.5 + rnd(i, 6) * 4} fill={WHITE} opacity={0.75 * Math.sin(Math.PI * u) * seg(f, 700, 712)} />; })}
      {BARS.map(([x, h], i) => { const g = step(f, c.bars[i], 3.6, 0.6), hh = Math.max(0, h * g); return <rect key={i} x={x - 33} y={BASE - hh} width={66} height={hh + 20} rx={9} fill={WHITE} opacity={0.94} />; })}
      {ad > 0 ? (
        <g fill="none" stroke={WHITE} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round">
          <path d={ARROW} pathLength={1} strokeDasharray={`${ad} 2`} />
          {ad > 0.97 ? <path d="M 928 668 L 992 646 L 986 714" opacity={clamp((ad - 0.97) * 40)} /> : null}
        </g>
      ) : null}
      <Robot x={872} y={1178 + Math.sin(f * 0.24) * 7 - 14 * Math.abs(Math.sin((Math.PI * (f - 697.5)) / 15))} s={1.3} rot={4 * Math.sin(f * 0.2)} sw={LINE} mood="happy" armL={62 + 16 * Math.sin(f * 0.6)} armR={62 + 16 * Math.sin(f * 0.6 + 1.4)} />
      <Place x={60} y={BASE - 176 * s + hop} s={s}><Ink panel="p09" groups={["man"]} sw={sw} /></Place>
    </g>
  );
};
