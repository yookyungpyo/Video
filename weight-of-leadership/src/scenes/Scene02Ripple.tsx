import React from "react";
import { RED } from "../config";
import { Cam, Crowd, Cut, P, Svg, inExpo } from "../components/kit";
import { clamp, mix, outCubic, outExpo, rnd, seg, step, swell } from "../motion";

/** 02 · 60–150 · THE RIPPLE. Seen from behind and above: he stands, some dozens of people stand around. Three red
 *  rings leave him. Whoever a ring reaches turns — each at the moment it gets there — and the camera climbs. */
const F0 = [66, 90, 120], RMAX = 2400, SPAN = 46, TH = (-117 * Math.PI) / 180;
export const FINGER: [number, number] = [744, 720];
const PEOPLE = Array.from({ length: 92 }, (_, i) => {
  const r = 250 + 1900 * Math.sqrt(rnd(i, 1)), th = ((186 + 168 * rnd(i, 2)) * Math.PI) / 180, x = r * Math.cos(th), y = r * Math.sin(th) * 0.5, rho = Math.hypot(x, 2 * y);
  return { x, y, rho, a0: rnd(i, 3) * 6.283, v: 0.85 + 0.3 * rnd(i, 4), hits: F0.map((s) => s + SPAN * (1 - Math.cbrt(Math.max(0, 1 - rho / RMAX)))) };
});
const radius = (f: number, k: number) => RMAX * outCubic(seg(f, F0[k], F0[k] + SPAN));
const zoomAt = (f: number) => mix(1.3, 1.05, outCubic(seg(f, 66, 88))) * mix(1, 0.8, outCubic(seg(f, 90, 116))) * mix(1, 0.74, outCubic(seg(f, 120, 142)));

export const Scene02: React.FC<{ f: number }> = ({ f }) => {
  if (f < 59 || f >= 150) return null;
  const z = zoomAt(f), cy = 1540, enter = 1 - outExpo(seg(f, 59, 67)), crash = inExpo(seg(f, 142, 150));
  const people: P[] = PEOPLE.map((p) => {
    const n = p.hits.filter((h) => f >= h).length, last = n ? p.hits[n - 1] : -99, toC = Math.atan2(-p.y, -p.x), t1 = step(f, p.hits[0], 4), t3 = step(f, p.hits[2], 4);
    const a = mix(mix(p.a0, toC, t1), -Math.PI / 2, t3), d = Math.hypot(p.x, p.y) || 1, away = t1 * (1 - 0.6 * t3);
    return { x: 540 + p.x * z, y: cy + p.y * z, h: (175 * z * p.v) / (1 + -p.y / 1500), a, sq: 1 - 0.62 * swell(f, last, 2.5) * (n ? 1 : 0), lift: 9 * z * swell(f, last + 1, 2.5), puff: n ? clamp((f - last) / 12) : 0,
      sx: mix(-0.78, (p.x / d) * 0.85, away), sy: mix(0.42, (p.y / d) * 0.85 + 0.12, away) };
  });
  const ls = mix(0.9, 1.13, clamp((z - 0.62) / 0.68)), rx3 = radius(146, 2) * zoomAt(146), A: [number, number] = [540 + rx3 * Math.cos(TH), cy + 0.5 * rx3 * Math.sin(TH)], k = 1 + 8 * crash;
  return (
    <Cam id="mb2" ax={A[0]} ay={A[1]} px={mix(A[0], FINGER[0], crash) + 1700 * enter} py={mix(A[1], FINGER[1], crash)} k={k} rot={-18.7 * crash} blur={[70 * enter + 26 * crash, 10 * crash]}>
      <Crowd people={people} />
      <Svg>
        {F0.map((s, i) => { const r = radius(f, i) * z, u = seg(f, s, s + SPAN); return f >= s && r > 4 ? <ellipse key={i} cx={540} cy={cy} rx={r} ry={r * 0.5} fill="none" stroke={RED} strokeWidth={(i === 2 && crash > 0 ? 9 : mix(12, 3.5, u)) / k} opacity={i === 2 ? 1 : 1 - 0.75 * seg(u, 0.75, 1)} /> : null; })}
        <Cut name="back" ox={540 - 170 * 3} oy={1928 - 498 * 3} s={3} t={`translate(540 1928) scale(${ls.toFixed(4)}) translate(-540 -1928)`} />
      </Svg>
    </Cam>
  );
};
