import React from "react";
import { INK, RED } from "../config";
import { Cam, Crowd, P, Svg } from "../components/kit";
import { inCubic, inOut, mix, outExpo, rnd, seg, smooth, swell } from "../motion";
import { DIR } from "./Scene03Decision";

/** 04 · 210–300 · THE MOVEMENT. Hundreds of people, every one on a way of their own. The red line goes through them;
 *  whoever it passes turns into its direction — first one, then the ones next to them, then everybody. */
const DF: [number, number] = [0.6947, -0.7193], NN: [number, number] = [0.7193, 0.6947], P0: [number, number] = [-760, 980], LEN = 4700, AMP = 150, WAVE = 820;
const front = (f: number) => LEN * inOut(seg(f, 222, 266));
const FRONT = Array.from({ length: 50 }, (_, i) => front(220 + i));
const line = (s: number): [number, number] => { const o = AMP * Math.sin(s / WAVE); return [P0[0] + DF[0] * s + NN[0] * o, P0[1] + DF[1] * s + NN[1] * o]; };
const PEOPLE = Array.from({ length: 460 }, (_, i) => {
  const x = -1250 + 2900 * rnd(i, 1), y = -3000 + 5600 * rnd(i, 2), s = (x - P0[0]) * DF[0] + (y - P0[1]) * DF[1], l = (x - P0[0]) * NN[0] + (y - P0[1]) * NN[1] - AMP * Math.sin(s / WAVE);
  const k = FRONT.findIndex((v) => v >= s), at = 220 + (k < 0 ? 52 : k) + Math.abs(l) / 34 + 7 * rnd(i, 3);
  const c = (AMP / WAVE) * Math.cos(s / WAVE), aF = Math.atan2(DF[1] + NN[1] * c, DF[0] + NN[0] * c) + (rnd(i, 4) - 0.5) * 0.2;
  return { x, y, at, aF, a0: aF + (1 + 4.2 * rnd(i, 5)), v0: 1.1 + 1.5 * rnd(i, 6), v1: 5.2 + 2.4 * rnd(i, 7), h: 150 * (0.86 + 0.28 * rnd(i, 8)), ph: 6.28 * rnd(i, 9) };
});

export const Scene04: React.FC<{ f: number }> = ({ f }) => {
  if (f < 209 || f >= 301) return null;
  const t = f - 210, rise = inOut(seg(f, 262, 290)), z = mix(1.55, 0.62, rise), ky = mix(0.55, 0.72, rise);
  const run = t < 20 ? 0 : t < 50 ? (5.5 * (t - 20) * (t - 20)) / 60 : 5.5 * (15 + t - 50), cx = DF[0] * run + 220 * rise, cy = DF[1] * run - 500 * rise;
  const map = (x: number, y: number): [number, number] => [540 + (x - cx) * z, 1060 + (y - cy) * z * ky];
  const people: P[] = PEOPLE.map((p) => {
    const a = Math.min(t, p.at - 210), b = Math.max(0, f - p.at), turn = smooth(b / 12), ang = mix(p.a0, p.aF, turn);
    const [x, y] = map(p.x + Math.cos(p.a0) * p.v0 * a + Math.cos(p.aF) * p.v1 * b, p.y + Math.sin(p.a0) * p.v0 * a + Math.sin(p.aF) * p.v1 * b);
    return { x, y, h: p.h * z, a: Math.atan2(Math.sin(ang) * ky, Math.cos(ang)), ph: p.ph + (p.v0 * a + p.v1 * b) / 15, mv: 0.55 + 0.45 * turn, sq: 1 - 0.4 * swell(f, p.at, 3) };
  });
  const sf = front(f), pts: string[] = [], head: string[] = [];
  for (let s = 0; s <= sf; s += 50) { const q = map(...line(s)), str = `${q[0].toFixed(1)} ${q[1].toFixed(1)}`; pts.push(str); if (s > sf - 420) head.push(str); }
  const enter = 1 - outExpo(seg(f, 209, 218)), wipe = inCubic(seg(f, 289, 298));
  return (
    <>
      <Cam id="mb4" px={540 + DIR[0] * 1800 * enter} py={960 + DIR[1] * 1800 * enter} blur={[46 * enter, 28 * enter]}>
        <Crowd people={people} />
        <Svg>
          {pts.length > 1 ? <path d={`M${pts.join("L")}`} fill="none" stroke={RED} strokeWidth={4.5 + 2 * (1 - rise)} strokeLinecap="round" strokeLinejoin="round" /> : null}
          {head.length > 1 && f < 270 ? <path d={`M${head.join("L")}`} fill="none" stroke={RED} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" /> : null}
        </Svg>
      </Cam>
      {wipe > 0 ? <Svg><path d="M-1600 -300H900C1180 300 1010 800 1260 1400C1370 1750 1210 2000 1320 2300H-1600Z" fill={INK} transform={`translate(${mix(-1560, 260, wipe).toFixed(1)} 0)`} /></Svg> : null}
    </>
  );
};
