import React from "react";
import raw from "../type/metrics.json";
import { INK, KR, SAFE } from "../config/tokens";
import { clamp, inCubic, seg, step } from "./motion";

/** Kinetic captions. Every word is its own element (so it can move on its own); the widths come from the font itself
 *  (scripts/metrics.py). Everything is set flush left on the safe margin: the right 150 px of a Reel belong to its buttons. */
const M = raw as unknown as Record<string, { cap: number; adv: Record<string, number> }>;
export type Weight = 700 | 800;
export const widthOf = (text: string, size: number, weight: Weight = 700) => [...text].reduce((n, ch) => n + (M[weight].adv[ch] ?? 0.86), 0) * size;
/** the largest size (≤ max) at which a text is no wider than `width` */
export const fit = (text: string, weight: Weight, width: number, max: number) => Math.min(max, Math.floor(width / (widthOf(text, 1000, weight) / 1000)));

/** a word: text, size; `key` words are ExtraBold and land with a punch instead of sliding up */
export type Word = { t: string; size: number; key?: boolean; join?: boolean };   // join: a particle that belongs to the word before it
export type CapLine = { words: Word[]; at: number };
const ASC = 0.8, DESC = 0.26, GAP = 12;
/** baselines of a block of lines that starts at `top` */
export const baselines = (lines: CapLine[], top: number) => {
  const out: number[] = []; let y = top;
  for (const l of lines) { const s = Math.max(...l.words.map((w) => w.size)); out.push(y + ASC * s); y += (ASC + DESC) * s + GAP; }
  return out;
};
export const Caption: React.FC<{ f: number; lines: CapLine[]; out: number; top?: number; x?: number; outDur?: number }> = ({ f, lines, out, top = SAFE.top, x = SAFE.left, outDur = 9 }) => {
  if (f < lines[0].at || f >= out + outDur) return null;
  const base = baselines(lines, top);
  const leave = inCubic(seg(f, out, out + outDur));
  return (
    <g fontFamily={KR} fill={INK}>
      {lines.map((l, li) => {
        if (f < l.at) return null;
        const big = Math.max(...l.words.map((w) => w.size)), y = base[li];
        let pen = x;
        const id = `cap${l.at}_${li}`;
        return (
          <g key={li}>
            <defs><clipPath id={id}><rect x={0} y={Math.max(356, y - big * 0.93)} width={1080} height={y + big * 0.27 - Math.max(356, y - big * 0.93)} /></clipPath></defs>
            {l.words.map((w, wi) => {
              const weight: Weight = w.key ? 800 : 700, wd = widthOf(w.t, w.size, weight), x0 = pen;
              pen += wd + (l.words[wi + 1]?.join ? 0.05 : 0.23) * Math.min(w.size, l.words[wi + 1]?.size ?? w.size);
              const at = l.at + wi * 3;
              if (f < at) return null;
              if (w.key) {
                // the key word lands with a little spring — from larger where there is room for that, from smaller where the
                // word already fills the line. It grows from its top left corner: never above the safe line, never past the right one.
                const room = (SAFE.right - x0) / wd, from = room > 1.14 ? Math.min(1.34, room) : 0.74;
                const k = 1 + (from - 1) * (1 - step(f, at, 3.2, from > 1 ? 0.6 : 0.75)), ty = y - 0.76 * w.size;
                return <g key={wi} clipPath={leave > 0 ? `url(#${id})` : undefined}><text x={x0} y={y - leave * big * 1.2} fontSize={w.size} fontWeight={800} transform={`translate(${x0} ${ty}) scale(${k.toFixed(4)}) translate(${-x0} ${-ty})`}>{w.t}</text></g>;
              }
              const up = (1 - step(f, at, 3.4, 0.85)) * big * 1.05 - leave * big * 1.2;
              return <g key={wi} clipPath={`url(#${id})`}><text x={x0} y={y + up} fontSize={w.size} fontWeight={700}>{w.t}</text></g>;
            })}
          </g>
        );
      })}
    </g>
  );
};
void clamp;
