import React from "react";
import { Cut, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { PaperPlane } from "../components/PaperPlane";
import { In, PLACE, at } from "../components/Stage";
import { BLACK, BLUE, WHITE } from "../config/colors";
import { inCubic, inExpo, inOut, land, mix, outCubic, outExpo, rnd, seg, swell } from "../config/motion";
import { T } from "../config/timing";
import { LENS } from "./Scene01";

/** SCENE 10 · 615–750 · just do it, for once. He has the plane. He leans back, everything gathers in his hand — a step,
 *  shoulder, elbow, wrist: thrown. One hard frame, the world turns blue, the plane comes straight at us and is gone.
 *  What is left is his arm, still out, and the sentence. */
const P = PLACE.throw, HAND: [number, number] = [262, 252], FOCUS = at(P, 150, 300);
const rays = (seed: number, n = 26) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.2 * rnd(i, seed), w = 0.018 + 0.05 * rnd(i, seed + 1), r0 = 330 + 260 * rnd(i, seed + 2), r1 = 2400; return `M${(FOCUS[0] + r0 * Math.cos(a)).toFixed(0)} ${(FOCUS[1] + r0 * Math.sin(a)).toFixed(0)}L${(FOCUS[0] + r1 * Math.cos(a - w)).toFixed(0)} ${(FOCUS[1] + r1 * Math.sin(a - w)).toFixed(0)}L${(FOCUS[0] + r1 * Math.cos(a + w)).toFixed(0)} ${(FOCUS[1] + r1 * Math.sin(a + w)).toFixed(0)}Z`; }).join("");

/** what is behind everything: one hard frame of black, then blue with white speed lines */
export const Scene10Back: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.impact) return null;
  if (f === T.impact) return <g><rect x={0} y={0} width={1080} height={1920} fill={BLACK} /><path d={rays(3, 18)} fill={BLUE} /></g>;
  return <g><rect x={0} y={0} width={1080} height={1920} fill={BLUE} /><path d={rays(f < 684 ? Math.floor(f / 3) % 5 : 2)} fill={WHITE} opacity={mix(1, 0.3, seg(f, 672, 684))} /></g>;
};

export const Scene10: React.FC<{ f: number }> = ({ f }) => {
  if (f < 615) return null;
  const back = inOut(seg(f, 617, 636)), go = outExpo(seg(f, T.throw, T.impact + 2)), settle = seg(f, T.impact + 2, T.impact + 16);
  const rot = -11 * back * (1 - go) + 6 * go * (1 - land(settle, 0.1)) + (f > 636 && f < T.throw ? 0.5 * Math.sin(f * 2.2) : 0);
  const hand = at(P, HAND[0], HAND[1]), home = at(P, 205, 104);
  const out = land(seg(f, T.impact, T.impact + 9), 0.04), near = inExpo(seg(f, 664, 675));
  const gather = seg(f, 618, T.throw - 2);
  const loop = seg(f, 737, 749);
  const arrive = outCubic(seg(f, 615, 624));
  return (
    <g>
      {/* before the throw: lines from all around run into his hand */}
      {gather > 0 && gather < 1 ? (
        <g strokeLinecap="round" strokeWidth={9}>
          {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2 + rnd(i, 9), u = (gather * 1.6 + rnd(i, 4)) % 1, r = mix(900, 90, inCubic(u)), len = 110 * (1 - u) + 30; return <line key={i} x1={hand[0] - 70 + r * Math.cos(a)} y1={hand[1] + r * Math.sin(a)} x2={hand[0] - 70 + (r + len) * Math.cos(a)} y2={hand[1] + (r + len) * Math.sin(a)} stroke={i % 3 ? BLACK : BLUE} opacity={0.25 + 0.75 * u} />; })}
        </g>
      ) : null}
      <g transform={`translate(${(-120 * (1 - arrive)).toFixed(1)} 0)`}>
        <In p={P}>
          <g transform={tf(140, 486, rot, 1 + 0.1 * swell(f, T.throw + 2, 2), 1, -12 * back * (1 - go) + 10 * go * (1 - settle), 0)}>
            <Cut panel="10" name="man" />
            {f < T.throw + 6 ? <PaperPlane x={HAND[0] + 16} y={HAND[1] - 20} size={78} rot={-8} /> : null}
          </g>
        </In>
      </g>
      {f >= T.throw + 6 && near < 1 ? <PaperPlane kind="hero" x={mix(mix(hand[0], home[0], out), 560, near)} y={mix(mix(hand[1], home[1], out), 1000, near)} size={mix(mix(180, 612, out), 12000, near)} rot={mix(-14, 0, out)} /> : null}
      {/* the line the plane leaves behind — and at the very end it closes into two circles: where the film begins */}
      {f >= 676 ? <path d={`M${hand[0] - 20} ${hand[1] - 10}C${hand[0] + 60} ${hand[1] - 240} 760 900 1120 800`} fill="none" stroke={WHITE} strokeWidth={22} strokeLinecap="round" pathLength={1} strokeDasharray={`${outCubic(seg(f, 676, 690))} 2`} opacity={0.95} /> : null}
      {loop > 0 ? [LENS.l, LENS.r].map((L, i) => <circle key={i} cx={L[0]} cy={L[1]} r={L[2]} fill="none" stroke={WHITE} strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray={`${seg(loop, i * 0.35, 0.65 + i * 0.35)} 2`} transform={`rotate(-100 ${L[0]} ${L[1]})`} />) : null}
      <KineticText f={f} out={5000} ground={BLUE} halo={16} top={384} lines={[
        { at: 675, words: [{ t: "그냥", size: 150, white: true, fx: "punch" }, { t: "좀", size: 170, white: true, fx: "snap", d: 6 }] },
        { at: 687, words: [{ t: "해보자", size: 170, white: true, fx: "punch" }, { t: "!", size: 170, white: true, join: true, fx: "drop", d: 7 }, { t: "!", size: 170, white: true, join: true, fx: "drop", d: 10 }, { t: "!", size: 170, white: true, join: true, fx: "drop", d: 13 }] },
      ]} />
    </g>
  );
};
