import React from "react";
import { BLACK, BLUE } from "../config/colors";
import { rnd } from "./motion";

/** Speed lines that stream past (from right to left), in a box; `travel` is how far the world has moved (px). */
export const SpeedLines: React.FC<{ x: number; y: number; w: number; h: number; travel: number; n?: number; sw?: number; color?: string }> = ({ x, y, w, h, travel, n = 9, sw = 12, color = BLUE }) => (
  <g stroke={color} strokeWidth={sw} strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => {
      const len = 70 + 120 * rnd(i, 1), span = w + len, px = x + w - (((travel * (0.7 + 0.6 * rnd(i, 2)) + span * rnd(i, 3)) % span)), py = y + (h * (i + 0.5)) / n + 10 * (rnd(i, 4) - 0.5);
      const a = Math.max(x, px), b = Math.min(x + w, px + len);
      return b > a ? <line key={i} x1={a} y1={py} x2={b} y2={py - (b - a) * 0.06} /> : null;
    })}
  </g>
);
/** lines that burst outwards from a point (k: 0 → 1 the burst travels and thins out) */
export const Burst: React.FC<{ x: number; y: number; r0: number; r1: number; k: number; n?: number; sw?: number; color?: string; from?: number; to?: number }> = ({ x, y, r0, r1, k, n = 10, sw = 12, color = BLUE, from = 0, to = 360 }) => k <= 0 || k >= 1 ? null : (
  <g stroke={color} strokeWidth={sw * (1 - k * 0.7)} strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => { const a = ((from + ((to - from) * (i + 0.5)) / n) * Math.PI) / 180, ra = r0 + (r1 - r0) * k, rb = ra + (r1 - r0) * 0.3 * (1 - k); return <line key={i} x1={x + Math.cos(a) * ra} y1={y + Math.sin(a) * ra} x2={x + Math.cos(a) * rb} y2={y + Math.sin(a) * rb} />; })}
  </g>
);
/** the small black "!" strokes around a head */
export const Ticks: React.FC<{ x: number; y: number; r: number; k: number; from: number; to: number; n?: number; sw?: number; len?: number }> = ({ x, y, r, k, from, to, n = 3, sw = 12, len = 46 }) => k <= 0.02 ? null : (
  <g stroke={BLACK} strokeWidth={sw} strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => { const a = ((from + ((to - from) * i) / Math.max(1, n - 1)) * Math.PI) / 180; return <line key={i} x1={x + Math.cos(a) * r} y1={y + Math.sin(a) * r} x2={x + Math.cos(a) * (r + len * k)} y2={y + Math.sin(a) * (r + len * k)} />; })}
  </g>
);
