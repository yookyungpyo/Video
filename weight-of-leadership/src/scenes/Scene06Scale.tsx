import React from "react";
import { INK, RED } from "../config";
import { Cam, Crowd, Cut, P, Svg } from "../components/kit";
import { clamp, mix, outCubic, outExpo, rnd, seg, smooth } from "../motion";

/** 06 · 360–450 · THE SCALE. His back, close. Then the camera lets go — three times: some dozens behind him, hundreds,
 *  thousands, one stream that bends where he bends. All of them are people, each walking a line of their own. */
const X = (s: number) => 800 * Math.sin(s / 2600 + 0.706), HW = (d: number) => 70 + 940 * smooth(clamp(d / 1700));
const band = (n: number, a: number, b: number, salt: number) => Array.from({ length: n }, (_, i) => ({ d: a + (b - a) * Math.pow(rnd(i, salt), 0.8), o: rnd(i, salt + 1) + rnd(i, salt + 2) - 1, v: 0.84 + 0.32 * rnd(i, salt + 3), ph: 6.28 * rnd(i, salt + 4), w: rnd(i, salt + 5) * 6.28, tone: ["#11110F", "#11110F", "#24231F", "#35332E"][Math.floor(rnd(i, salt + 6) * 4)] }));
const PEOPLE = [...band(36, 270, 640, 11), ...band(340, 640, 1900, 21), ...band(2700, 1900, 9800, 31)];
export const view = (f: number) => {
  const e1 = outExpo(seg(f, 378, 394)), e2 = outExpo(seg(f, 396, 412)), e3 = outExpo(seg(f, 414, 434));
  return { z: 6 * mix(1, 0.88, seg(f, 360, 378)) * mix(1, 0.377, e1) * mix(1, 0.375, e2) * mix(1, 0.307, e3) * mix(1, 0.94, seg(f, 436, 450)), lx: 540 + 40 * e1 + 60 * e2 + 120 * e3, ly: 1480 - 440 * e1 - 140 * e2 - 100 * e3 };
};

export const Scene06: React.FC<{ f: number }> = ({ f }) => {
  if (f < 359 || f >= 450) return null;
  const { z, lx, ly } = view(f), sL = 9 * (f - 360), xL = X(sL), hL = 150 * z, s = hL / 163;
  const people: P[] = [];
  for (let i = 0; i < PEOPLE.length; i++) {
    const p = PEOPLE[i], d = p.d + 16 * Math.sin(f * 0.05 + p.w), sy = ly + d * z * 0.75;
    if (sy > 2300) continue;
    const pf = 1 + (0.45 * (sy - ly)) / 1400, wx = X(sL - d) + (p.o * HW(d) + 12 * Math.sin(f * 0.04 + p.w * 1.7)) - xL, slope = -(X(sL - d + 40) - X(sL - d - 40)) / 80;
    people.push({ x: lx + wx * z * pf, y: sy, h: 150 * z * pf * p.v, a: Math.atan2(-1, -slope * 0.9), ph: p.ph + f * 0.55 * p.v, mv: 1, tone: p.tone });
  }
  const arrive = 1 - outExpo(seg(f, 359, 368)), bob = Math.abs(Math.sin(f * 0.55)) * 0.018 * hL, grow = outCubic(seg(f, 362, 380));
  return (
    <Cam id="mb6" ax={540} ay={1000} k={1 + 0.5 * arrive} blur={[0, 36 * arrive]}>
      <Crowd people={people} />
      <Svg>
        <path d={`M${lx} ${ly - 0.1 * hL}Q${lx + 0.9 * hL + 120} ${ly - 1.6 * hL - 60} 1140 ${ly - 2.2 * hL - 300}`} fill="none" stroke={RED} strokeWidth={clamp(hL * 0.02, 4.5, 12)} strokeLinecap="round" pathLength={1} strokeDasharray={`${grow} 2`} />
        <path d={`M${lx - hL * 0.09} ${ly}L${lx + hL * 0.09} ${ly}L${lx - 0.78 * 1.25 * hL + hL * 0.05} ${ly + 0.42 * 1.25 * hL}L${lx - 0.78 * 1.25 * hL - hL * 0.05} ${ly + 0.42 * 1.25 * hL}Z`} fill={INK} opacity={0.3} />
        <Cut name="stand" ox={lx - 166 * s} oy={ly - 380 * s - bob} s={s} t={`rotate(${(1.1 * Math.sin(f * 0.55)).toFixed(2)} ${lx.toFixed(1)} ${ly.toFixed(1)})`} />
        {arrive > 0.02 ? <g stroke={INK} strokeLinecap="round" opacity={arrive}>{Array.from({ length: 26 }, (_, i) => { const a = rnd(i, 61) * 6.283, r0 = 260 + 500 * rnd(i, 62), r1 = r0 + 900 * arrive; return <line key={i} x1={540 + Math.cos(a) * r0} y1={1000 + Math.sin(a) * r0} x2={540 + Math.cos(a) * r1} y2={1000 + Math.sin(a) * r1} strokeWidth={3 + 5 * rnd(i, 63)} />; })}</g> : null}
      </Svg>
    </Cam>
  );
};
