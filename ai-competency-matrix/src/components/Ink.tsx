import React from "react";
import raw from "../art/strokes.json";
import { INK, WHITE } from "../config/tokens";
import { clamp, smooth } from "./motion";

/** The storyboard's own lines, traced by scripts/trace_storyboard.py: every stroke is a polyline in panel pixels.
 *  <Ink> draws the strokes of one or more things of a panel — fully, or part-way (`d`: drawn on stroke by stroke,
 *  `erase`: taken away again), with the white body under them so other things can pass behind. */
export type Stroke = { p: number[][]; len: number; g: string; w?: number };
type Panel = { w: number; h: number; sw: number; strokes: Stroke[]; fills: Record<string, number[][][]> };
export const ART = raw as unknown as Record<string, Panel>;

const dCache = new Map<Stroke, string>();
export const pathOf = (s: Stroke) => {
  let d = dCache.get(s);
  if (!d) { d = s.p.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join(""); dCache.set(s, d); }
  return d;
};
const pick = new Map<string, Stroke[]>();
export const strokesOf = (panel: string, groups: string[]) => {
  const key = panel + "|" + groups.join(",");
  let v = pick.get(key);
  if (!v) { v = ART[panel].strokes.filter((s) => groups.includes(s.g)); pick.set(key, v); }
  return v;
};

export type InkProps = {
  panel: string; groups: string[];
  sw: number;                     // line width, in panel pixels
  d?: number;                     // 0 … 1: how much is drawn (default: all)
  erase?: number;                 // 0 … 1: how much is taken away again
  spread?: number;                // share of the drawing time one stroke takes (smaller: more one-after-another)
  order?: "top" | "bottom";       // drawn from the top down (default) or from the ground up
  color?: string; fill?: boolean; fillOpacity?: number;
  hide?: (s: Stroke) => boolean;  // strokes left out (a mouth that is replaced, …)
  move?: (s: Stroke) => string | undefined;   // an extra transform for single strokes (eyes that look somewhere)
};

export const Ink: React.FC<InkProps> = ({ panel, groups, sw, d = 1, erase = 0, spread = 0.34, order = "top", color = INK, fill = true, fillOpacity = 1, hide, move }) => {
  if (d <= 0 || erase >= 1) return null;
  const P = ART[panel];
  let list = strokesOf(panel, groups);
  if (order === "bottom") list = [...list].sort((a, b) => Math.max(...b.p.map((q) => q[1])) - Math.max(...a.p.map((q) => q[1])));
  const total = list.reduce((n, s) => n + s.len + 4, 0);
  let cum = 0;
  const body = fill ? smooth(clamp((d - 0.25) / 0.5)) * (1 - smooth(clamp((erase - 0.15) / 0.5))) * fillOpacity : 0;
  return (
    <g>
      {body > 0.01 ? groups.flatMap((g) => (P.fills[g] ?? []).map((poly, i) => <path key={g + i} d={poly.map((q, k) => `${k ? "L" : "M"}${q[0]} ${q[1]}`).join("") + "Z"} fill={WHITE} opacity={body} />)) : null}
      <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
        {list.map((s, i) => {
          const start = (cum / total) * (1 - spread); cum += s.len + 4;
          if (hide?.(s)) return null;
          const on = d >= 1 ? 1 : smooth(clamp((d - start) / spread));
          const left = erase <= 0 ? 1 : 1 - smooth(clamp((erase - start) / spread));
          if (on <= 0.004 || left <= 0.004) return null;
          const w = sw * (s.w ? Math.min(2.3, s.w / P.sw) : 1);
          const tr = move?.(s);
          if (s.len < 0.7) return <circle key={i} cx={s.p[0][0]} cy={s.p[0][1]} r={(w / 2) * Math.min(on, left)} fill={color} stroke="none" transform={tr} />;
          if (on >= 0.999 && left >= 0.999) return <path key={i} d={pathOf(s)} strokeWidth={w} transform={tr} />;
          // drawn from its start; erased from its start too (what is left is the far end)
          const from = left < 1 ? 1 - left : 0, to = left < 1 ? 1 : on;
          return <path key={i} d={pathOf(s)} strokeWidth={w} pathLength={1} strokeDasharray={`${to - from} 2`} strokeDashoffset={-from} transform={tr} />;
        })}
      </g>
    </g>
  );
};

/** a panel's own coordinate system on the canvas */
export const Place: React.FC<{ x: number; y: number; s: number; flip?: boolean; w?: number; children: React.ReactNode }> = ({ x, y, s, flip, w = 325, children }) => (
  <g transform={flip ? `translate(${x + w * s} ${y}) scale(${-s} ${s})` : `translate(${x} ${y}) scale(${s})`}>{children}</g>
);
