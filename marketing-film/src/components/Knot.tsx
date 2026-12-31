import React from "react";
import { BG, BLUE } from "../design/colors";
import { BLUE_W } from "../design/layout";
import { mix } from "../utils/easing";
import { Pt, toPath } from "../utils/pathUtils";

/** Two ropes and the knot they make: an overhand knot, drawn as what it is — one line that goes round and through
 *  itself three times (the open form of a trefoil: x = sin t + 2 sin 2t, y = cos t − 2 cos 2t). The left rope is its
 *  first half, the right rope its second; they meet inside the knot. `size` is the knot in px per unit: at 0 the two
 *  ropes are straight lines that meet, as it grows the ends wind round each other, and pulled back to its final size it
 *  is tight. Where the line crosses itself is found from the points; along the line it goes over, under, over … and at
 *  every crossing the part on top is drawn across a gap in the part below. */
export type KnotState = { a0: Pt; b0: Pt; c: Pt; gap: number; size: number; rot: number };
const SQ = 0.74, HALF = 80;
const tre = (t: number): Pt => [Math.sin(t) + 2 * Math.sin(2 * t), (Math.cos(t) - 2 * Math.cos(2 * t) + 0.9) * SQ];   // its middle on the rope's own height
const lead = (from: Pt, to: Pt, n = 26): Pt[] => Array.from({ length: n }, (_, i) => { const u = i / n, s = u * u * u * (u * (6 * u - 15) + 10); return [mix(from[0], to[0], u), mix(from[1], to[1], s)] as Pt; });

export const ropes = (s: KnotState): { A: Pt[]; B: Pt[] } => {
  const [cx, cy] = s.c;
  if (s.size <= 0.01) return { A: [s.a0, [cx - s.gap / 2, cy]], B: [s.b0, [cx + s.gap / 2, cy]] };
  const c = Math.cos((s.rot * Math.PI) / 180), sn = Math.sin((s.rot * Math.PI) / 180);
  const at = (t: number): Pt => { const [x, y] = tre(t); return [cx + (x * c - y * sn) * s.size, cy + (x * sn + y * c) * s.size]; };
  const first = Array.from({ length: HALF + 1 }, (_, i) => at(Math.PI + (i / HALF) * Math.PI));             // t: π → 2π
  const second = Array.from({ length: HALF + 1 }, (_, i) => at(3 * Math.PI - (i / HALF) * Math.PI));        // t: 3π → 2π (from the right end inwards)
  return { A: [...lead(s.a0, first[0]), ...first], B: [...lead(s.b0, second[0]), ...second] };
};
/** where a line crosses itself: [earlier point index, later point index] */
const crossings = (p: Pt[]) => {
  const out: [number, number][] = [];
  for (let i = 0; i < p.length - 1; i++) for (let j = i + 4; j < p.length - 1; j++) {
    const [x1, y1] = p[i], [x2, y2] = p[i + 1], [x3, y3] = p[j], [x4, y4] = p[j + 1];
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4); if (Math.abs(den) < 1e-9) continue;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den, u = ((x1 - x3) * (y1 - y2) - (y1 - y3) * (x1 - x2)) / den;
    if (t >= 0 && t < 1 && u >= 0 && u < 1) out.push([i, j]);
  }
  return out;
};
const around = (p: Pt[], i: number, m: number) => p.slice(Math.max(0, i - m), Math.min(p.length, i + m + 2));

export const Knot: React.FC<{ A: Pt[]; B: Pt[]; w?: number; bg?: string }> = ({ A, B, w = BLUE_W, bg = BG }) => {
  const st = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (A.length < 4) return <g><path d={toPath(A)} stroke={BLUE} strokeWidth={w} {...st} /><path d={toPath(B)} stroke={BLUE} strokeWidth={w} {...st} /></g>;
  const line = [...A, ...[...B].reverse().slice(1)];        // one line, from the left hand to the right
  const X = crossings(line);
  const visits = X.flatMap(([i, j], n) => [{ at: i, n }, { at: j, n }]).sort((a, b) => a.at - b.at);
  const top = new Map<number, number>();                    // crossing → the point index that is on top there
  visits.forEach((v, k) => { if (k % 2 === 0) top.set(v.n, v.at); });
  const m = Math.max(3, Math.round(HALF / 16));
  return (
    <g>
      <path d={toPath(line)} stroke={BLUE} strokeWidth={w} {...st} />
      {[...top.values()].map((i, k) => (
        <g key={k}>
          <path d={toPath(around(line, i, m))} stroke={bg} strokeWidth={w + 10} {...st} strokeLinecap="butt" />
          <path d={toPath(around(line, i, m + 3))} stroke={BLUE} strokeWidth={w} {...st} />
        </g>
      ))}
    </g>
  );
};
