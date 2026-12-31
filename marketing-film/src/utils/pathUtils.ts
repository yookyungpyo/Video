import { layerOf } from "../art/rig";
import { Place } from "../design/layout";

export type Pt = [number, number];
export const N = 150;                                       // every shape of the blue line has this many points
const lengths = (p: Pt[]) => { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return L; };
export const lengthOf = (p: Pt[]) => lengths(p)[p.length - 1];
/** the same line as n points, equally far apart along it */
export const resample = (p: Pt[], n = N): Pt[] => {
  const L = lengths(p), total = L[L.length - 1] || 1, out: Pt[] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const d = (i / (n - 1)) * total;
    while (j < p.length - 2 && L[j + 1] < d) j++;
    const u = (d - L[j]) / Math.max(1e-6, L[j + 1] - L[j]);
    out.push([p[j][0] + (p[j + 1][0] - p[j][0]) * u, p[j][1] + (p[j + 1][1] - p[j][1]) * u]);
  }
  return out;
};
/** a rounder version of a traced line (a few passes of neighbour averaging; the ends stay) */
export const relax = (p: Pt[], passes = 2): Pt[] => { let q = p; for (let k = 0; k < passes; k++) q = q.map((v, i) => (i === 0 || i === q.length - 1 ? v : [(q[i - 1][0] + 2 * v[0] + q[i + 1][0]) / 4, (q[i - 1][1] + 2 * v[1] + q[i + 1][1]) / 4])); return q; };
/** the blue strokes of a storyboard panel, longest first, on screen */
export const blueOf = (panel: string, place: Place): Pt[][] =>
  [...layerOf(panel, "blue").strokes].sort((a, b) => b.len - a.len).map((s) => { const q: Pt[] = []; for (let i = 0; i < s.p.length; i += 2) q.push([place.ox + s.p[i] * place.s, place.oy + s.p[i + 1] * place.s]); return q; });
export const reverse = (p: Pt[]) => [...p].reverse();
/** two shapes with the same number of points, blended; `bulge` throws the middle of the move outwards (a whip) */
export const morph = (a: Pt[], b: Pt[], t: number, bulge: Pt = [0, 0]): Pt[] => {
  const k = Math.sin(Math.PI * t);
  return a.map((p, i) => { const lag = Math.sin((Math.PI * i) / (a.length - 1)); return [p[0] + (b[i][0] - p[0]) * t + bulge[0] * k * lag, p[1] + (b[i][1] - p[1]) * t + bulge[1] * k * lag]; });
};
export const toPath = (p: Pt[], close = false) => { let d = ""; for (let i = 0; i < p.length; i++) d += `${i ? "L" : "M"}${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)}`; return close ? d + "Z" : d; };
export const circle = (cx: number, cy: number, r: number, from = -200, turn = 360, n = N): Pt[] => Array.from({ length: n }, (_, i) => { const a = ((from + (turn * i) / (n - 1)) * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as Pt; });
export const line = (x0: number, y0: number, x1: number, y1: number, n = N): Pt[] => Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1)] as Pt);
/** part of a line: from fraction a to fraction b of its points */
export const part = (p: Pt[], a: number, b: number): Pt[] => { const i0 = Math.max(0, Math.floor(a * (p.length - 1))), i1 = Math.min(p.length - 1, Math.ceil(b * (p.length - 1))); return p.slice(i0, i1 + 1); };
export const affine = (p: Pt[], cx: number, cy: number, k: number, deg = 0, dx = 0, dy = 0): Pt[] => { const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180); return p.map(([x, y]) => [cx + ((x - cx) * c - (y - cy) * s) * k + dx, cy + ((x - cx) * s + (y - cy) * c) * k + dy]); };
