import React from "react";
import { BLACK, BLUE, PAPER, WHITE as PURE } from "../config/colors";
import { FONT, SAFE, TRACK, widthOf } from "../config/typography";
import { clamp, inCubic, outCubic, outExpo, seg, step } from "./motion";

/** Captions as kinetic type. Every word is its own element with its own way of arriving; once a word has landed it does
 *  not move again while it is being read. Widths come from the font (scripts/metrics.py), so the layout is exact. */
export type Fx = "up" | "calm" | "punch" | "slide" | "snap" | "pop" | "open" | "focus" | "land" | "fall" | "shake" | "drop";
export type Word = { t: string; size: number; blue?: boolean; white?: boolean; fx?: Fx; join?: boolean; d?: number };   // d: frames after the line
export type Line = { at: number; words: Word[] };
const ASC = 0.8, DESC = 0.26, GAP = 8;
export const heightOf = (lines: Line[]) => lines.reduce((n, l) => n + (ASC + DESC) * Math.max(...l.words.map((w) => w.size)) + GAP, -GAP);

/** the clean version of the film is rendered without type */
export const captions = { on: true };
export const KineticText: React.FC<{ f: number; lines: Line[]; out: number; top?: number; x?: number; outDur?: number; halo?: number; ground?: string }> = ({ f, lines, out, top = SAFE.top, x = SAFE.left, outDur = 5, halo = 14, ground = PAPER }) => {
  if (!captions.on || f < lines[0].at || f >= out + outDur) return null;
  const leave = inCubic(seg(f, out, out + outDur));
  let y0 = top;
  return (
    <g fontFamily={FONT} fontWeight={800} style={{ letterSpacing: `${TRACK}em` }}>
      {lines.map((l, li) => {
        const big = Math.max(...l.words.map((w) => w.size)), y = y0 + ASC * big;
        y0 += (ASC + DESC) * big + GAP;
        if (f < l.at) return null;
        let pen = x;
        const id = `kt${l.at}_${li}_${Math.round(top)}`, clipTop = Math.max(356, y - big * 0.95 - (l.words.some((q) => q.fx === "fall") ? 400 : 0));
        return (
          <g key={li}>
            <defs><clipPath id={id}><rect x={SAFE.left - 10} y={clipTop} width={1080} height={y + big * 0.3 - clipTop} /></clipPath></defs>
            {l.words.map((w, wi) => {
              const wd = widthOf(w.t, w.size), x0 = pen, at = l.at + (w.d ?? wi * 2), fx = w.fx ?? "up";
              pen += wd + (l.words[wi + 1]?.join ? 0.04 : 0.24) * Math.min(w.size, l.words[wi + 1]?.size ?? w.size);
              if (f < at) return null;
              const t = f - at, cx = x0 + wd / 2, ty = y - 0.74 * w.size;
              let tr = "", clip = false, dy = 0, track = 0, blur = 0, opacity = 1;
              if (fx === "up") { dy = (1 - step(f, at, 2.0, 0.8)) * big * 1.05; clip = true; }
              else if (fx === "calm") { dy = (1 - outCubic(seg(f, at, at + 10))) * big * 1.05; clip = true; }
              else if (fx === "punch") { const room = (SAFE.right - x0) / wd, from = room > 1.12 ? Math.min(1.4, room) : 0.72; const k = 1 + (from - 1) * (1 - step(f, at, 1.8, 0.55)); tr = `translate(${x0} ${ty}) scale(${k.toFixed(4)}) translate(${-x0} ${-ty})`; }
              else if (fx === "slide") { const e = outExpo(seg(f, at, at + 7)); tr = `translate(${(-(1 - e) * 520).toFixed(1)} 0) translate(${x0} ${y}) skewX(${(-22 * (1 - e)).toFixed(2)}) translate(${-x0} ${-y})`; clip = t < 7; }
              else if (fx === "snap") { const k = t < 3 ? 2.1 - 1.1 * outExpo(t / 3) : 1 + 0.1 * Math.exp(-(t - 3) / 2) * Math.cos((t - 3) * 1.4); const lim = Math.min(k, (SAFE.right - x0) / wd); tr = `translate(${x0} ${ty}) scale(${lim.toFixed(4)}) translate(${-x0} ${-ty})`; }
              else if (fx === "pop") { const k = step(f, at, 1.6, 0.5); tr = `translate(${cx} ${y}) scale(${k.toFixed(4)}) translate(${-cx} ${-y})`; }
              else if (fx === "fall") { dy = -(1 - step(f, at, 3.2, 0.55)) * 380; clip = t < 12; }
              else if (fx === "drop") { const u = Math.min(1, t / 6); dy = -(1 - u * u) * 300 + (t >= 6 ? -10 * Math.exp(-(t - 6) / 2.2) * Math.abs(Math.cos((t - 6) * 0.9)) : 0); clip = t < 7; }
              else if (fx === "shake") { const k = step(f, at, 1.8, 0.5), a = Math.exp(-t / 9); tr = `translate(${(9 * a * Math.sin(t * 1.3)).toFixed(2)} ${(5 * a * Math.cos(t * 1.7)).toFixed(2)}) translate(${cx} ${ty}) rotate(${(5 * a * Math.sin(t * 0.9)).toFixed(2)}) scale(${k.toFixed(4)}) translate(${-cx} ${-ty})`; }
              else if (fx === "open") { dy = (1 - step(f, at, 2.0, 0.8)) * big * 1.05; clip = t < 8; track = 0.09 * Math.exp(-t / 5) * (t < 3 ? t / 3 : 1); }
              else if (fx === "focus") { blur = 9 * Math.max(0, 1 - t / 9); opacity = Math.min(1, t / 3); }
              else if (fx === "land") { const u = Math.min(1, t / 11), k = u < 0.62 ? 1.15 - 0.165 * (u / 0.62) : 0.985 + 0.015 * ((u - 0.62) / 0.38); tr = `translate(${cx} ${ty}) scale(${k.toFixed(4)}) translate(${-cx} ${-ty})`; track = 0.07 * (1 - Math.min(1, t / 10)); blur = 6 * Math.max(0, 1 - t / 8); opacity = Math.min(1, t / 2); }
              const yy = y + dy - leave * big * 1.25;
              return (
                <g key={wi} clipPath={fx === "slide" && t < 7 && leave <= 0 ? `url(#${id}w${wi})` : clip || leave > 0 ? `url(#${id})` : undefined}>
                  {fx === "slide" && t < 7 ? <defs><clipPath id={`${id}w${wi}`}><rect x={x0 - 8} y={clipTop} width={1200} height={y + big * 0.3 - clipTop} /></clipPath></defs> : null}
                  <text x={x0 - (track * w.size * (w.t.length - 1)) / 2} y={yy} fontSize={w.size} transform={tr || undefined} fill={w.blue ? BLUE : w.white ? PURE : BLACK} stroke={ground} strokeWidth={halo} strokeLinejoin="round" paintOrder="stroke" opacity={opacity < 1 ? opacity : undefined} style={{ letterSpacing: track ? `${(TRACK + track).toFixed(4)}em` : undefined, filter: blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : undefined }}>{w.t}</text>
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
};
void clamp;
