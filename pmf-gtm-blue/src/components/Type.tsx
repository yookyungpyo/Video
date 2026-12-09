// Typography in motion. One line of text per <Tx>; `kind` is the way it arrives, `outKind` the way it leaves.
//   mask     rises out of a line mask            track    letter-spacing opens up, out of a blur
//   stagger  letter by letter                    impact   lands from large
//   focus    from blur to sharp                  slideL / slideR   crosses in from one side
//   cut      simply there
import React from "react";
import { EN, WHITE, easeExpo, easeIn, easeOut, ramp } from "../theme";

export type Kind = "mask" | "track" | "stagger" | "impact" | "focus" | "slideL" | "slideR" | "cut";
export type TxProps = {
  g: number; at: number; out?: number; kind?: Kind; outKind?: "fade" | "blur" | "mask" | "cut"; dur?: number;
  x: number; y: number; size: number; weight?: number; color?: string; font?: string; spacing?: number; align?: "left" | "center" | "right";
  outline?: number; hi?: string; hiColor?: string; alpha?: number; scale?: number; blur?: number; origin?: string; children: string; style?: React.CSSProperties;
};

export const Tx: React.FC<TxProps> = ({ g, at, out, kind = "mask", outKind = "fade", dur, x, y, size, weight = 800, color = WHITE, font = EN, spacing = 0, align = "left", outline, hi, hiColor = "#009DFF", alpha = 1, scale = 1, blur = 0, origin, children, style }) => {
  if (g < at || (out !== undefined && g > out + 8)) return null;
  const d = dur ?? { mask: 10, track: 16, stagger: 8, impact: 7, focus: 12, slideL: 12, slideR: 12, cut: 1 }[kind];
  const t = kind === "cut" ? 1 : ramp(g, at, at + d, kind === "focus" || kind === "track" ? easeOut : easeExpo);
  const o = out !== undefined ? ramp(g, out, out + 7, easeIn) : 0;
  let op = alpha, bl = blur, tf = "", ls = spacing, inner = "";
  if (kind === "mask") inner = `translateY(${((1 - t) * 108).toFixed(2)}%)`;
  if (kind === "track") { ls = spacing + (1 - t) * 0.45; op *= ramp(g, at, at + 6); bl += (1 - t) * 10; }
  if (kind === "impact") { tf = `scale(${(1 + (1 - t) * 0.7).toFixed(4)})`; op *= ramp(g, at, at + 2); bl += (1 - t) * 8; }
  if (kind === "focus") { op *= t; bl += (1 - t) * 22; tf = `scale(${(1.08 - 0.08 * t).toFixed(4)})`; }
  if (kind === "slideL") { tf = `translateX(${(-(1 - t) * 900).toFixed(1)}px)`; bl += (1 - t) * 5; }
  if (kind === "slideR") { tf = `translateX(${((1 - t) * 900).toFixed(1)}px)`; bl += (1 - t) * 5; }
  if (o > 0) {
    if (outKind === "cut") return null;
    if (outKind === "mask") inner = `translateY(${(-o * 108).toFixed(2)}%)`;
    else { op *= 1 - o; if (outKind === "blur") bl += o * 18; }
  }
  if (op <= 0.004) return null;
  const ax = align === "center" ? "-50%" : align === "right" ? "-100%" : "0";
  const fill: React.CSSProperties = outline ? { color: "transparent", WebkitTextStroke: `${outline}px ${color}` } : { color };
  const base: React.CSSProperties = { fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: 1.16, letterSpacing: `${ls.toFixed(4)}em`, whiteSpace: "pre", ...fill, ...style };
  const body = kind === "stagger"
    ? [...children].map((ch, i) => { const k = ramp(g, at + i * 1.3, at + i * 1.3 + d, easeExpo); return <span key={i} style={{ display: "inline-block", transform: `translateY(${((1 - k) * 0.55).toFixed(3)}em)`, opacity: k, whiteSpace: "pre" }}>{ch}</span>; })
    : hi && children.includes(hi)
      ? <>{children.slice(0, children.indexOf(hi))}<span style={{ color: hiColor }}>{hi}</span>{children.slice(children.indexOf(hi) + hi.length)}</>
      : children;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translateX(${ax}) ${tf} scale(${scale.toFixed(4)})`, transformOrigin: origin ?? (align === "center" ? "50% 50%" : align === "right" ? "100% 50%" : "0% 50%"), opacity: op, filter: bl > 0.2 ? `blur(${bl.toFixed(1)}px)` : undefined, overflow: kind === "mask" || (o > 0 && outKind === "mask") ? "hidden" : "visible" }}>
      <div style={{ ...base, transform: inner || undefined }}>{body}</div>
    </div>
  );
};

/** an arrow drawn with lines (up / down / right), blue by default */
export const Arrow: React.FC<{ x: number; y: number; len: number; dir: "up" | "down" | "right"; w?: number; color?: string; t?: number }> = ({ x, y, len, dir, w = 12, color = "#009DFF", t = 1 }) => {
  if (t <= 0.01) return null;
  const L = len * Math.min(1, t), a = Math.min(len * 0.34, 46);
  const rot = dir === "up" ? -90 : dir === "down" ? 90 : 0;
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: x, top: y, overflow: "visible" }}>
      <g transform={`rotate(${rot})`} stroke={color} strokeWidth={w} fill="none" strokeLinecap="square" strokeLinejoin="miter">
        <path d={`M ${-len / 2} 0 L ${-len / 2 + L} 0`} />
        <path d={`M ${-len / 2 + L - a} ${-a} L ${-len / 2 + L} 0 L ${-len / 2 + L - a} ${a}`} />
      </g>
    </svg>
  );
};
