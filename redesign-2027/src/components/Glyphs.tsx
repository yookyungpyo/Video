import React from "react";
import raw from "../art/glyphs.json";
import { INK } from "../config/tokens";
import { clamp, smooth } from "./motion";

/** Type that is drawn by line: the outlines of Inter Display Bold as polylines (scripts/glyphs.py), 1000 units per em, y down. */
const G = raw as unknown as { cap: number; glyphs: Record<string, { adv: number; c: number[][] }> };
export const CAP = G.cap / 1000;
/** width of a word at a size (letter-spacing `track` in em) */
export const widthOf = (text: string, size: number, track = 0) => [...text].reduce((n, ch) => n + (G.glyphs[ch]?.adv ?? 300) / 1000 * size + track * size, 0) - track * size;
/** the outlines of a word as polylines in canvas pixels; (x, y) is the left end of the baseline */
export const outlines = (text: string, x: number, y: number, size: number, track = 0): { ch: string; i: number; pts: number[][] }[] => {
  const out: { ch: string; i: number; pts: number[][] }[] = [];
  let pen = x;
  [...text].forEach((ch, i) => {
    const g = G.glyphs[ch];
    if (!g) { pen += 0.3 * size + track * size; return; }
    for (const c of g.c) {
      const pts: number[][] = [];
      for (let k = 0; k < c.length; k += 2) pts.push([pen + (c[k] / 1000) * size, y + (c[k + 1] / 1000) * size]);
      out.push({ ch, i, pts });
    }
    pen += (g.adv / 1000) * size + track * size;
  });
  return out;
};
const dOf = (pts: number[][]) => pts.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("") + "Z";

/** a word: its outline is drawn on (`d` 0 … 1, letter after letter), then it fills (`fill` 0 … 1) */
export const Word: React.FC<{ text: string; x: number; y: number; size: number; track?: number; align?: "left" | "center" | "right"; d?: number; fill?: number; sw?: number; color?: string; opacity?: number }> = ({ text, x, y, size, track = 0, align = "left", d = 1, fill = 1, sw = 4, color = INK, opacity = 1 }) => {
  if (d <= 0 || opacity <= 0) return null;
  const w = widthOf(text, size, track);
  const list = outlines(text, align === "center" ? x - w / 2 : align === "right" ? x - w : x, y, size, track);
  const n = text.length, spread = 0.5;
  const byLetter = new Map<number, string>();
  for (const o of list) byLetter.set(o.i, (byLetter.get(o.i) ?? "") + dOf(o.pts));
  return (
    <g opacity={opacity}>
      {fill > 0 ? [...byLetter].map(([i, path]) => <path key={"f" + i} d={path} fill={color} fillRule="nonzero" opacity={fill} />) : null}
      {fill < 1 ? list.map((o, k) => {
        const on = d >= 1 ? 1 : smooth(clamp((d - (o.i / n) * (1 - spread)) / spread));
        if (on <= 0.004) return null;
        return <path key={k} d={dOf(o.pts)} fill="none" stroke={color} strokeWidth={sw} strokeLinejoin="round" pathLength={1} strokeDasharray={`${on} 2`} opacity={1 - fill} />;
      }) : null}
    </g>
  );
};
