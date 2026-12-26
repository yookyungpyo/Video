import React from "react";
import { INK, WHITE } from "../config/tokens";
import { clamp, smooth } from "./motion";

/** The vocabulary of the people this film is for — a UI/UX team: screens as wireframes, the pointer, the handles of a
 *  selected object. All of it in the same single ink line as the drawing; no text, no colour. */
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const dot = (x: number, y: number) => `M${x} ${y}h0.001`;
type Kind = { frame?: string; parts: string[]; dashed?: boolean };
/** unit glyphs: about one unit wide, centred on (0, 0) */
const KINDS: Record<string, Kind> = {
  web: { frame: rr(-0.5, -0.36, 1, 0.72, 0.07), parts: ["M-.5 -.2H.5", dot(-0.4, -0.28) + dot(-0.32, -0.28) + dot(-0.24, -0.28), rr(-0.38, -0.08, 0.32, 0.32, 0.03), "M.06 -.05H.38", "M.06 .08H.38", "M.06 .21H.26"] },
  phone: { frame: rr(-0.27, -0.5, 0.54, 1, 0.09), parts: ["M-.07 -.41H.07", rr(-0.17, -0.3, 0.34, 0.28, 0.03), "M-.17 .08H.17", "M-.17 .2H.05", dot(0, 0.38)] },
  chart: { frame: rr(-0.5, -0.36, 1, 0.72, 0.07), parts: ["M-.4 .22H.4", "M-.28 .22V.04", "M-.09 .22V-.1", "M.1 .22V-.02", "M.29 .22V-.2"] },
  code: { parts: ["M-.16 -.22L-.42 0L-.16 .22", "M.07 -.3L-.07 .3", "M.16 -.22L.42 0L.16 .22"] },
  pen: { parts: ["M-.42 .24C-.42 -.36 .42 -.36 .42 .24", "M-.3 -.21H.3", rr(-0.48, 0.18, 0.12, 0.12, 0), rr(0.36, 0.18, 0.12, 0.12, 0), rr(-0.06, -0.27, 0.12, 0.12, 0), dot(-0.3, -0.21) + dot(0.3, -0.21)] },
  blank: { frame: rr(-0.5, -0.36, 1, 0.72, 0.07), parts: ["M-.1 0H.1M0 -.1V.1"], dashed: true },
  phoneBlank: { frame: rr(-0.27, -0.5, 0.54, 1, 0.09), parts: ["M-.09 0H.09M0 -.09V.09"], dashed: true },
};
export type GlyphKind = keyof typeof KINDS;

/** a wireframe glyph `s` canvas (or panel) pixels wide at (x, y); `d` draws it on line by line */
export const Glyph: React.FC<{ kind: string; x: number; y: number; s: number; d?: number; sw?: number; rot?: number; skew?: number; ky?: number; color?: string; fill?: boolean }> = ({ kind, x, y, s, d = 1, sw = 1.8, rot = 0, skew = 0, ky = 1, color = INK, fill = true }) => {
  if (d <= 0) return null;
  const K = KINDS[kind], w = sw / s;
  const all = [...(K.frame ? [K.frame] : []), ...K.parts], n = all.length, spread = 0.45;
  const pop = K.dashed ? 0.7 + 0.3 * smooth(clamp(d * 1.6)) : 1;
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot}) skewX(${skew}) scale(${(s * pop).toFixed(3)} ${(s * pop * ky).toFixed(3)})`} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      {K.frame && fill ? <path d={K.frame} fill={WHITE} stroke="none" opacity={smooth(clamp(d * 2.5))} /> : null}
      {all.map((p, i) => {
        if (K.dashed) return <path key={i} d={p} strokeDasharray={i === 0 ? "0.07 0.06" : undefined} opacity={smooth(clamp(d * 1.6))} />;
        const on = d >= 1 ? 1 : smooth(clamp((d - (i / n) * (1 - spread)) / spread));
        if (on <= 0.004) return null;
        return on >= 0.999 ? <path key={i} d={p} /> : <path key={i} d={p} pathLength={1} strokeDasharray={`${on} 2`} />;
      })}
    </g>
  );
};

/** the pointer; (x, y) is its tip */
export const Cursor: React.FC<{ x: number; y: number; s?: number; k?: number; sw?: number }> = ({ x, y, s = 2.6, k = 1, sw = 3.2 }) => k <= 0.01 ? null : (
  <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${(s * k).toFixed(3)})`}>
    <path d="M0 0V17.2L4.7 13.1L7.8 20.2L10.5 19L7.5 12.1H13.4Z" fill={WHITE} stroke={INK} strokeWidth={sw / s} strokeLinejoin="round" />
  </g>
);
/** a handle of a selected object: a small square, white with an ink edge */
export const Anchor: React.FC<{ x: number; y: number; a?: number; k?: number; sw?: number }> = ({ x, y, a = 16, k = 1, sw = 3 }) => k <= 0.01 ? null : (
  <rect x={x - (a * k) / 2} y={y - (a * k) / 2} width={a * k} height={a * k} fill={WHITE} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
);
