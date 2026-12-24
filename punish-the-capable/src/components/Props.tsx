import React from "react";
import { GREY, INK, WHITE } from "../config/tokens";
import { clamp, frac, mix, smooth } from "./motion";

/** Things that move on their own: drawn in the storyboard's hand (shapes taken from its panels), in panel pixels,
 *  each with a white body so it covers what is behind it. */
type Base = { x: number; y: number; s?: number; rot?: number; sw: number; color?: string; opacity?: number; d?: number; squash?: number; flip?: boolean };
const frame = (p: Base, pivotY = 0) => {
  const q = p.squash ?? 0;                                    // > 0: pressed flat (wider, lower) about its bottom
  return `translate(${p.x} ${p.y}) rotate(${p.rot ?? 0}) scale(${(p.s ?? 1) * (p.flip ? -1 : 1) * (1 + q * 0.5)} ${(p.s ?? 1) * (1 - q)}) translate(0 ${pivotY})`;
};
const dash = (d: number | undefined) => (d === undefined || d >= 1 ? {} : { pathLength: 1, strokeDasharray: `${Math.max(0, d)} 2` });
const poly = (pts: number[][]) => pts.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join("") + "Z";

/** the lidded file box of panels 4, 5 and 7 — origin: middle of its bottom */
export const BOX = {
  bodyL: [[-61, -32.7], [13, -52.5], [18, -10], [-55, 8]], bodyR: [[14, -52.7], [58, -42.4], [59, -7], [18, -10]],
  lidL: [[-66, -50], [12, -72], [14, -53], [-64, -33]], lidR: [[12, -72], [59, -57], [60, -42], [14, -53]],
};
export const Box: React.FC<Base & { dashed?: boolean }> = (p) => {
  const st = { fill: WHITE, stroke: p.color ?? INK, strokeWidth: p.sw / (p.s ?? 1), strokeLinejoin: "round" as const, strokeLinecap: "round" as const, fillOpacity: p.d === undefined ? 1 : smooth(clamp((p.d - 0.3) / 0.5)), ...(p.dashed ? { strokeDasharray: "7 6" } : dash(p.d)) };
  return (
    <g transform={frame(p)} opacity={p.opacity ?? 1}>
      <path d={poly(BOX.bodyL)} {...st} /><path d={poly(BOX.bodyR)} {...st} /><path d={poly(BOX.lidL)} {...st} /><path d={poly(BOX.lidR)} {...st} />
      <path d="M 30 -32.5 L 42 -29.8" {...st} fill="none" strokeWidth={(p.sw * 1.9) / (p.s ?? 1)} strokeDasharray={undefined} opacity={p.d === undefined ? 1 : clamp((p.d - 0.8) * 5)} />
    </g>
  );
};

/** the gift of panel 8 — origin: its middle */
export const Gift: React.FC<Base> = (p) => {
  const st = { fill: WHITE, stroke: p.color ?? INK, strokeWidth: p.sw / (p.s ?? 1), strokeLinejoin: "round" as const, strokeLinecap: "round" as const, ...dash(p.d) };
  return (
    <g transform={frame(p, -29)} opacity={p.opacity ?? 1}>
      <g transform="translate(0 29)">
        <path d="M 0 -31 C -8 -52 -33 -52 -30 -38 C -28 -29 -10 -30 0 -31 Z" {...st} /><path d="M 0 -31 C 8 -52 33 -52 30 -38 C 28 -29 10 -30 0 -31 Z" {...st} />
        <rect x={-38} y={-19} width={76} height={48} rx={3} {...st} /><rect x={-43} y={-31} width={86} height={13} rx={3} {...st} />
        <path d="M -6 -31 L -6 29 M 6 -31 L 6 29" {...st} fill="none" />
      </g>
    </g>
  );
};

/** a check box (panel 3): `box` and `tick` are drawn on separately — origin: its middle */
export const Check: React.FC<Base & { box?: number; tick?: number }> = (p) => {
  const st = { stroke: p.color ?? INK, strokeWidth: p.sw / (p.s ?? 1), strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const b = p.box ?? 1, t = p.tick ?? 0;
  return (
    <g transform={frame(p)} opacity={p.opacity ?? 1}>
      {b > 0.01 ? <rect x={-21} y={-19} width={42} height={38} rx={6} fill={WHITE} {...st} {...dash(b)} /> : null}
      {t > 0.01 ? <path d="M -10 1 L -1 10 L 27 -19" fill="none" {...st} strokeWidth={(p.sw * 1.5) / (p.s ?? 1)} {...dash(t)} /> : null}
    </g>
  );
};

/** a file of the paper stack (panel 3) — origin: middle of its bottom */
export const Slab: React.FC<Base & { wide?: number }> = (p) => {
  const w = p.wide ?? 100, st = { fill: WHITE, stroke: p.color ?? INK, strokeWidth: p.sw / (p.s ?? 1), strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  return (
    <g transform={frame(p)} opacity={p.opacity ?? 1}>
      <rect x={-w / 2} y={-14} width={w} height={14} rx={2.5} {...st} />
      <path d={`M ${-w / 2 + 12} -7 L ${w / 2 - 34} -7 M ${w / 2 - 20} -11 L ${w / 2 - 20} -3`} {...st} fill="none" />
    </g>
  );
};

/** a music note — origin: its head */
export const Note: React.FC<Base & { two?: boolean }> = (p) => (
  <g transform={frame(p)} opacity={p.opacity ?? 1}>
    <path d={p.two ? "M 4 -1 L 4 -27 L 22 -31 L 22 -6" : "M 4 -1 L 4 -28 Q 15 -25 14 -14"} fill="none" stroke={p.color ?? INK} strokeWidth={p.sw / (p.s ?? 1)} strokeLinecap="round" strokeLinejoin="round" {...dash(p.d)} />
    <ellipse cx={-1} cy={0} rx={6.2} ry={4.6} transform="rotate(-22)" fill={p.color ?? INK} opacity={p.d === undefined ? 1 : clamp(p.d * 3)} />
    {p.two ? <ellipse cx={17} cy={-5} rx={6.2} ry={4.6} transform="rotate(-22 17 -5)" fill={p.color ?? INK} opacity={p.d === undefined ? 1 : clamp(p.d * 3)} /> : null}
  </g>
);

/** a drop of sweat — origin: its middle, the tip points up */
export const Drop: React.FC<Base> = (p) => (
  <g transform={frame(p)} opacity={p.opacity ?? 1}>
    <path d="M 0 -10 C 6 -2 7.5 4 0 7.5 C -7.5 4 -6 -2 0 -10 Z" fill={WHITE} stroke={p.color ?? INK} strokeWidth={p.sw / (p.s ?? 1)} strokeLinejoin="round" />
  </g>
);

/** short rays around something (the storyboard's "!" marks) */
export const Rays: React.FC<{ x: number; y: number; r0: number; r1: number; n?: number; from?: number; to?: number; sw: number; d?: number; color?: string }> = ({ x, y, r0, r1, n = 3, from = -125, to = -55, sw, d = 1, color = INK }) => (
  <g stroke={color} strokeWidth={sw} strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => {
      const a = ((from + ((to - from) * i) / Math.max(1, n - 1)) * Math.PI) / 180, e = mix(r0, r1, clamp(d));
      return d > 0.02 ? <line key={i} x1={x + Math.cos(a) * r0} y1={y + Math.sin(a) * r0} x2={x + Math.cos(a) * e} y2={y + Math.sin(a) * e} /> : null;
    })}
  </g>
);

/** one step of a walk: where a foot is (relative to the hip's x, and above the ground) and how it is turned */
const STANCE = 0.62;
export const gait = (ph: number, stride: number, lift: number) => {
  const u = frac(ph);
  if (u < STANCE) { const t = u / STANCE; return { x: stride * (0.5 - t), y: 0, a: t < 0.14 ? mix(-13, 0, smooth(t / 0.14)) : t > 0.72 ? mix(0, 20, smooth((t - 0.72) / 0.28)) : 0 }; }
  const t = (u - STANCE) / (1 - STANCE), e = smooth(t);
  return { x: stride * (-0.5 + e), y: -lift * Math.sin(Math.PI * t), a: mix(20, -13, e) };
};
/** how far the ground moves under a walking figure per unit of phase */
export const groundPerPhase = (stride: number) => stride / STANCE;

export type Foot = { x: number; y: number; a: number };
/** A pair of trouser legs with shoes, seen from the side, walking to the right. The storyboard's figures are cut-outs of
 *  one pose each; with their own legs taken out and these put under the body, they can actually walk and buckle.
 *  `hip`: where the legs start (under the body's hem) · `ground`: y of the floor · feet: from `gait` or set by hand. */
export const Legs: React.FC<{ hip: [number, number]; ground: number; front: Foot; back: Foot; L: number; w?: number; sw: number; spread?: number; color?: string; d?: number }> = ({ hip, ground, front, back, L, w = 27, sw, spread = 7, color = INK, d }) => {
  if (d !== undefined && d <= 0) return null;
  const leg = (f: Foot, hx: number, key: string) => {
    const H = [hx, hip[1]], A = [hip[0] + f.x, ground + f.y - 9];
    let dx = A[0] - H[0], dy = A[1] - H[1], dist = Math.hypot(dx, dy);
    const max = 2 * L - 0.6;
    if (dist > max) { A[0] = H[0] + (dx / dist) * max; A[1] = H[1] + (dy / dist) * max; dx = A[0] - H[0]; dy = A[1] - H[1]; dist = max; }
    const base = Math.atan2(dy, dx), a = Math.acos(clamp(dist / (2 * L), -1, 1));
    const K = [H[0] + Math.cos(base - a) * L, H[1] + Math.sin(base - a) * L];             // the knee points forward (+x)
    const k1 = [mix(K[0], H[0], 0.32), mix(K[1], H[1], 0.32)], k2 = [mix(K[0], A[0], 0.32), mix(K[1], A[1], 0.32)];
    const path = `M ${H[0]} ${H[1]} L ${k1[0]} ${k1[1]} Q ${K[0]} ${K[1]} ${k2[0]} ${k2[1]} L ${A[0]} ${A[1]}`;
    const sh = Math.atan2(A[1] - K[1], A[0] - K[0]), nx = -Math.sin(sh), ny = Math.cos(sh);
    return (
      <g key={key}>
        <g transform={`translate(${A[0]} ${A[1]}) rotate(${f.a})`}>
          <path d="M -10 -4 L -11 6 Q -11 9.5 -6 9.5 L 26 9.5 Q 32.5 9 30 3.5 Q 24 -3 11 -6 Z" fill={WHITE} stroke={color} strokeWidth={sw} strokeLinejoin="round" />
        </g>
        <path d={path} fill="none" stroke={color} strokeWidth={w + sw} strokeLinejoin="round" />
        <path d={path} fill="none" stroke={WHITE} strokeWidth={w - sw} strokeLinejoin="round" />
        <line x1={A[0] - nx * (w / 2)} y1={A[1] - ny * (w / 2)} x2={A[0] + nx * (w / 2)} y2={A[1] + ny * (w / 2)} stroke={color} strokeWidth={sw} strokeLinecap="round" />
      </g>
    );
  };
  return <g opacity={d === undefined ? 1 : smooth(clamp(d * 1.4))}>{leg(back, hip[0] - spread, "b")}{leg(front, hip[0] + spread, "f")}</g>;
};

/** the floor: a line, and short marks on it that slide by when someone walks */
export const Ground: React.FC<{ y: number; x0: number; x1: number; shift?: number; sw: number; d?: number; marks?: boolean; color?: string }> = ({ y, x0, x1, shift = 0, sw, d = 1, marks = true, color = INK }) => {
  if (d <= 0) return null;
  const gap = 118, n = Math.ceil((x1 - x0) / gap) + 2, off = ((shift % gap) + gap) % gap, mid = (x0 + x1) / 2, half = ((x1 - x0) / 2) * smooth(clamp(d));
  return (
    <g stroke={color} strokeWidth={sw} strokeLinecap="round">
      <line x1={mid - half} y1={y} x2={mid + half} y2={y} />
      {marks ? Array.from({ length: n }, (_, i) => {
        const x = x0 - gap + i * gap + off, edge = clamp(Math.min(x - x0, x1 - x) / 40);
        return x > x0 + 4 && x < x1 - 28 ? <line key={i} x1={x} y1={y + 9} x2={x + 22} y2={y + 9} stroke={GREY} opacity={edge * clamp(d * 2 - 1)} /> : null;
      }) : null}
    </g>
  );
};

/** the box's five lines as polylines on the canvas of its parent (for morphing something else into a box) */
export const boxLines = (x: number, y: number, s: number): number[][][] =>
  [[...BOX.bodyL, BOX.bodyL[0]], [...BOX.bodyR, BOX.bodyR[0]], [...BOX.lidL, BOX.lidL[0]], [...BOX.lidR, BOX.lidR[0]], [[30, -32.5], [42, -29.8]]].map((l) => l.map((q) => [x + q[0] * s, y + q[1] * s]));

const resample = (pts: number[][], n: number) => {
  const d = [0];
  for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = d[d.length - 1] || 1, out: number[][] = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const at = (total * k) / (n - 1);
    while (j < d.length - 2 && d[j + 1] < at) j++;
    const u = clamp((at - d[j]) / Math.max(1e-6, d[j + 1] - d[j]));
    out.push([mix(pts[j][0], pts[j + 1][0], u), mix(pts[j][1], pts[j + 1][1], u)]);
  }
  return out;
};
const length = (pts: number[][]) => pts.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
/** line morphing: one set of lines turns into another (longest into longest), t 0 → 1 */
export const Morph: React.FC<{ from: number[][][]; to: number[][][]; t: number; sw: number; color?: string }> = ({ from, to, t, sw, color = INK }) => {
  const N = 44, a = [...from].sort((p, q) => length(q) - length(p)), b = [...to].sort((p, q) => length(q) - length(p));
  const n = Math.max(a.length, b.length);
  return (
    <g fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round">
      {Array.from({ length: n }, (_, i) => {
        const A = resample(a[i % a.length], N), B = resample(b[i % b.length], N);
        return <path key={i} d={A.map((q, k) => `${k ? "L" : "M"}${mix(q[0], B[k][0], t).toFixed(2)} ${mix(q[1], B[k][1], t).toFixed(2)}`).join("")} />;
      })}
    </g>
  );
};
