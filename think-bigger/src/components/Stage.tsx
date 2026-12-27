import React from "react";
import { ART, Mat, Stroke, apply, layerOf, mul } from "../art/rig";
import { H, INK, LINE, W } from "../config/tokens";
import { clamp, inOut, mix, rnd, smooth } from "./motion";

/** a panel's own coordinate system on the canvas: panel pixel (0, 0) sits at (x, y), one panel pixel is `s` canvas pixels */
export const Place: React.FC<{ x: number; y: number; s: number; children: React.ReactNode }> = ({ x, y, s, children }) => <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(4)})`}>{children}</g>;
/** the same picture mirrored at the left (x = 0) or right (x = w) edge of a panel: the landscape carries on past the panel */
export const Mirror: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => <g transform={`translate(${2 * at} 0) scale(-1 1)`}>{children}</g>;

const pathOf = (p: number[][]) => p.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join("");
/** a free line (canvas or panel pixels), drawn from its start (`d`) and taken away from its start (`erase`) */
export const Line: React.FC<{ pts: number[][]; d?: number; erase?: number; sw?: number; color?: string; opacity?: number }> = ({ pts, d = 1, erase = 0, sw = LINE, color = INK, opacity = 1 }) => {
  if (d <= 0 || erase >= 1 || opacity <= 0) return null;
  const from = clamp(erase), to = clamp(d);
  return <path d={pathOf(pts)} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${Math.max(0, to - from)} 2`} strokeDashoffset={-from} opacity={opacity} />;
};

/** Line morphing: the strokes of a layer grow out of one straight line. At t = 0 every stroke lies flat on the line
 *  y = `from` (panel pixels), at t = 1 it has its drawn shape; strokes start one after the other from left to right. */
export const Grow: React.FC<{ panel: string; layer: string; t: number; from: number; spread?: number; sw?: number; reverse?: boolean; hide?: (s: Stroke) => boolean }> = ({ panel, layer, t, from, spread = 0.45, sw = LINE, reverse, hide }) => {
  if (t <= 0) return null;
  const P = ART[panel];
  return (
    <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      {layerOf(panel, layer).strokes.map((s, i) => {
        if (hide?.(s)) return null;
        let cx = 0; for (let k = 0; k < s.p.length; k += 2) cx += s.p[k]; cx /= s.p.length / 2;
        const at = (reverse ? 1 - cx / P.w : cx / P.w) * (1 - spread);
        const e = t >= 1 ? 1 : inOut(clamp((t - at) / spread));
        if (e <= 0) return null;
        const w = sw * (s.w ? Math.min(2.3, s.w / P.sw) : 1);
        if (s.len < 0.7) return <circle key={i} cx={s.p[0]} cy={mix(from, s.p[1], e)} r={(w / 2) * smooth(e)} fill={INK} stroke="none" />;
        let d = "";
        for (let k = 0; k < s.p.length; k += 2) d += (k ? "L" : "M") + s.p[k].toFixed(2) + " " + mix(from, s.p[k + 1], e).toFixed(2);
        return <path key={i} d={d} strokeWidth={w} />;
      })}
    </g>
  );
};

/* ───────────── camera ───────────── */

/** where the camera looks (canvas pixel that sits in the middle of the frame), how close (z) and how it is rolled (degrees) */
export type CamState = { x: number; y: number; z: number; r: number };
export type CamKey = [f: number, x: number, y: number, z: number, r?: number];
/** the camera between its key positions: it leaves and arrives softly */
export const camAt = (f: number, keys: CamKey[], life = 1): CamState => {
  let i = 0;
  while (i < keys.length - 2 && f > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[Math.min(keys.length - 1, i + 1)];
  const e = smooth(seg0(f, a[0], b[0]));
  // a held camera is never dead still: it breathes a little
  return { x: mix(a[1], b[1], e) + life * (2.4 * Math.sin(f / 53) + 1.3 * Math.sin(f / 31 + 1)), y: mix(a[2], b[2], e) + life * (1.7 * Math.sin(f / 47 + 2) + 1.0 * Math.sin(f / 29)),
    z: mix(a[3], b[3], e), r: mix(a[4] ?? 0, b[4] ?? 0, e) + life * 0.07 * Math.sin(f / 61 + 0.5) };
};
const seg0 = (f: number, a: number, b: number) => clamp((f - a) / Math.max(1e-6, b - a));
/** canvas → screen for a camera. `depth` < 1: a layer far away (it moves and grows less), > 1: one close to the lens */
export const camM = (c: CamState, depth = 1): Mat => {
  const z = 1 + (c.z - 1) * depth, x = W / 2 + (c.x - W / 2) * depth, y = H / 2 + (c.y - H / 2) * depth;
  const co = Math.cos((c.r * Math.PI) / 180) * z, si = Math.sin((c.r * Math.PI) / 180) * z;
  return [co, si, -si, co, W / 2 - (co * x - si * y), H / 2 - (si * x + co * y)];
};
export const placeM = (x: number, y: number, s: number): Mat => [s, 0, 0, s, x, y];
export const matStr = (m: Mat) => `matrix(${m.map((v) => v.toFixed(5)).join(" ")})`;
export const Cam: React.FC<{ c: CamState; depth?: number; children: React.ReactNode }> = ({ c, depth = 1, children }) => <g transform={matStr(camM(c, depth))}>{children}</g>;
/** the panel y that lies on a screen height, for a camera without roll */
export const panelY = (screenY: number, c: CamState, oy: number, s: number) => ((screenY - H / 2) / c.z + c.y - oy) / s;

/* ───────────── cuts ───────────── */
/** a pan from one place to the next: the old picture leaves by D (canvas pixels), the new one arrives from the other side */
export const slideOut = (f: number, at: number, D: [number, number], dur = 50) => { const e = inOut(seg0(f, at - dur / 2, at + dur / 2)); return `translate(${(D[0] * e).toFixed(2)} ${(D[1] * e).toFixed(2)})`; };
export const slideIn = (f: number, at: number, D: [number, number], dur = 50) => { const e = inOut(seg0(f, at - dur / 2, at + dur / 2)); return `translate(${(-D[0] * (1 - e)).toFixed(2)} ${(-D[1] * (1 - e)).toFixed(2)})`; };
export const about = (x: number, y: number, s: number) => `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(5)}) translate(${(-x).toFixed(2)} ${(-y).toFixed(2)})`;

/** A cut by one travelling line: a straight edge crosses the frame in the direction `ang` (degrees, 0 = to the right,
 *  90 = down). Ahead of the edge the old picture still stands, behind it the new one is already there. */
export type WipeState = { e: number; s: number; n: [number, number] };
export const wipeAt = (f: number, at: number, dur: number, ang: number): WipeState => {
  const n: [number, number] = [Math.cos((ang * Math.PI) / 180), Math.sin((ang * Math.PI) / 180)];
  const c = [0, W * n[0], H * n[1], W * n[0] + H * n[1]];
  const e = inOut(seg0(f, at - dur / 2, at + dur / 2));
  return { e, s: mix(Math.min(...c) - 12, Math.max(...c) + 12, e), n };
};
const FAR = 5000;
/** the clip for one side of the edge: "old" = ahead of it, "new" = behind it */
export const WipeClip: React.FC<{ id: string; w: WipeState; side: "old" | "new" }> = ({ id, w, side }) => {
  const [nx, ny] = w.n, k = side === "old" ? 1 : -1;
  const px = nx * w.s, py = ny * w.s, tx = -ny * FAR, ty = nx * FAR;
  const pts = [[px + tx, py + ty], [px - tx, py - ty], [px - tx + nx * k * 2 * FAR, py - ty + ny * k * 2 * FAR], [px + tx + nx * k * 2 * FAR, py + ty + ny * k * 2 * FAR]];
  return <defs><clipPath id={id}><polygon points={pts.map((q) => q.map((v) => v.toFixed(1)).join(",")).join(" ")} /></clipPath></defs>;
};
/** the edge itself: the one line of the film, crossing the frame */
export const WipeLine: React.FC<{ w: WipeState; sw?: number }> = ({ w, sw = 5.5 }) => {
  if (w.e <= 0 || w.e >= 1) return null;
  const [nx, ny] = w.n, px = nx * w.s, py = ny * w.s;
  return <line x1={px - ny * FAR} y1={py + nx * FAR} x2={px + ny * FAR} y2={py - nx * FAR} stroke={INK} strokeWidth={sw} strokeLinecap="round" />;
};
/** the picture closes to one level line (e 0 → 1): two blinds come together at the screen height y — nothing is squeezed */
export const Shutter: React.FC<{ id: string; y: number; e: number; top?: number }> = ({ id, y, e, top = -50 }) => (
  <defs><clipPath id={id}><rect x={-50} y={mix(top, y, e)} width={W + 100} height={Math.max(0, mix(H + 50, y, e) - mix(top, y, e))} /></clipPath></defs>
);
/** … and the edges of the two blinds are lines themselves: they meet and are the one line, which then draws in to x0 … x1 */
export const ShutterLines: React.FC<{ y: number; e: number; rest: number; x0?: number; x1?: number; sw?: number; top?: number }> = ({ y, e, rest, x0 = 250, x1 = W - 250, sw = 5.5, top = -50 }) => {
  if (e <= 0) return null;
  const a = mix(-20, x0, inOut(rest)), b = mix(W + 20, x1, inOut(rest));
  return (
    <g stroke={INK} strokeWidth={sw} strokeLinecap="round">
      <line x1={a} x2={b} y1={mix(top, y, e)} y2={mix(top, y, e)} />
      {e < 1 ? <line x1={a} x2={b} y1={mix(H + 50, y, e)} y2={mix(H + 50, y, e)} /> : null}
    </g>
  );
};

/* ───────────── line morphing ───────────── */
const lenOf = (p: number[][]) => { let n = 0; for (let i = 1; i < p.length; i++) n += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return n; };
export const resample = (p: number[][], K: number): number[][] => {
  const acc = [0]; for (let i = 1; i < p.length; i++) acc.push(acc[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = acc[acc.length - 1], out: number[][] = []; let j = 0;
  for (let k = 0; k < K; k++) {
    const d = (L * k) / (K - 1);
    while (j < p.length - 2 && acc[j + 1] < d) j++;
    const u = acc[j + 1] > acc[j] ? (d - acc[j]) / (acc[j + 1] - acc[j]) : 0;
    out.push([mix(p[j][0], p[j + 1][0], u), mix(p[j][1], p[j + 1][1], u)]);
  }
  return out;
};
const restCache = new Map<string, number[][][]>();
/** the strokes of a layer as they are drawn (panel pixels), each with K points, longest first */
export const restStrokes = (panel: string, layer: string, K = 40, min = 3): number[][][] => {
  const key = `${panel}|${layer}|${K}|${min}`;
  let v = restCache.get(key);
  if (!v) {
    v = layerOf(panel, layer).strokes.filter((s) => s.len >= min).map((s) => { const q: number[][] = []; for (let i = 0; i < s.p.length; i += 2) q.push([s.p[i], s.p[i + 1]]); return q; })
      .sort((a, b) => lenOf(b) - lenOf(a)).map((q) => resample(q, K));
    restCache.set(key, v);
  }
  return v;
};
export const mapPts = (list: number[][][], m: Mat) => list.map((p) => p.map((q) => apply(m, q[0], q[1]) as number[]));
/** every line of `a` becomes a line of `b` (t 0 → 1), one after the other, on a slightly curved way */
export const MorphLines: React.FC<{ a: number[][][]; b: number[][][]; t: number; sw?: number; sw2?: number; arc?: number; stagger?: number }> = ({ a, b, t, sw = 5, sw2, arc = 40, stagger = 0.4 }) => {
  const n = Math.max(a.length, b.length);
  return (
    <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      {Array.from({ length: n }, (_, i) => {
        const A = a[i % a.length]; let B = b[i % b.length];
        const K = A.length, e0 = A[0], e1 = A[K - 1];
        if (Math.hypot(e0[0] - B[0][0], e0[1] - B[0][1]) + Math.hypot(e1[0] - B[K - 1][0], e1[1] - B[K - 1][1]) > Math.hypot(e0[0] - B[K - 1][0], e0[1] - B[K - 1][1]) + Math.hypot(e1[0] - B[0][0], e1[1] - B[0][1])) B = [...B].reverse();
        const e = inOut(clamp((t - (i / n) * stagger) / (1 - stagger)));
        const lift = Math.sin(Math.PI * e) * arc * (rnd(i, 5) - 0.35);
        let d = "";
        for (let k = 0; k < K; k++) d += (k ? "L" : "M") + mix(A[k][0], B[k][0], e).toFixed(1) + " " + (mix(A[k][1], B[k][1], e) - lift).toFixed(1);
        return <path key={i} d={d} strokeWidth={mix(sw, sw2 ?? sw, e)} />;
      })}
    </g>
  );
};
export const mixM = (a: Mat, b: Mat, t: number): Mat => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t), mix(a[4], b[4], t), mix(a[5], b[5], t)];
export { mul };
