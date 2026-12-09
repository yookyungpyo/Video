// Typography. Two things:
//   <Hae>  the signature of the film — "해." in acid yellow with a black edge and a hard black shadow. Always the same
//          font, colour and motion (a short scale-up, then it springs back); only place and size change.
//   <Tx>   everything else: bold black (or any colour) type. `kind` is the way it arrives:
//          rise (up out of a line mask) · pop (springs up from small) · slam (lands from large) · left / right (slides in) · cut
import React from "react";
import { BLACK, KR, YELLOW, easeExpo, easeIn, ramp, spring } from "../theme";

export const Hae: React.FC<{ g: number; at: number; out?: number; x: number; y: number; size: number; rot?: number; children: string }> = ({ g, at, out, x, y, size, rot = -4, children }) => {
  if (g < at || (out !== undefined && g >= out)) return null;
  const s = spring(g, at, 0.34);
  const e = size / 26;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${s.toFixed(4)})`, fontFamily: KR, fontWeight: 900, fontSize: size, lineHeight: 1, letterSpacing: "-0.04em", whiteSpace: "pre", color: YELLOW,
      WebkitTextStroke: `${(e * 1.9).toFixed(1)}px ${BLACK}`, paintOrder: "stroke fill", textShadow: `0 ${(e * 1.5).toFixed(1)}px 0 ${BLACK}` }}>{children}</div>
  );
};

export type Kind = "rise" | "pop" | "slam" | "left" | "right" | "cut";
export type TxProps = {
  g: number; at: number; out?: number; kind?: Kind; dur?: number;
  x: number; y: number; size: number; weight?: number; color?: string; align?: "left" | "center" | "right"; spacing?: number; lineHeight?: number;
  alpha?: number; scale?: number; dx?: number; dy?: number; rot?: number; children: string; style?: React.CSSProperties;
};
export const Tx: React.FC<TxProps> = ({ g, at, out, kind = "rise", dur, x, y, size, weight = 900, color = BLACK, align = "left", spacing = -0.035, lineHeight = 1.12, alpha = 1, scale = 1, dx = 0, dy = 0, rot = 0, children, style }) => {
  if (g < at || (out !== undefined && g > out + 7)) return null;
  const d = dur ?? { rise: 9, pop: 1, slam: 7, left: 11, right: 11, cut: 1 }[kind];
  const t = kind === "cut" || kind === "pop" ? 1 : ramp(g, at, at + d, easeExpo);
  const o = out !== undefined ? ramp(g, out, out + 6, easeIn) : 0;
  let op = alpha, tf = "", inner = "";
  if (kind === "rise") inner = `translateY(${((1 - t) * 104).toFixed(2)}%)`;
  if (kind === "pop") tf = `scale(${spring(g, at, 0.22).toFixed(4)})`;
  if (kind === "slam") { tf = `scale(${(1 + (1 - t) * 0.6).toFixed(4)})`; op *= ramp(g, at, at + 2); }
  if (kind === "left") { tf = `translateX(${(-(1 - t) * 640).toFixed(1)}px)`; op *= ramp(g, at, at + 4); }
  if (kind === "right") { tf = `translateX(${((1 - t) * 640).toFixed(1)}px)`; op *= ramp(g, at, at + 4); }
  if (o > 0) inner = `translateY(${(-o * 104).toFixed(2)}%)`;
  if (op <= 0.004) return null;
  const ax = align === "center" ? "-50%" : align === "right" ? "-100%" : "0";
  const masked = kind === "rise" || o > 0;
  return (
    <div style={{ position: "absolute", left: x + dx, top: y + dy, transform: `translateX(${ax}) rotate(${rot}deg) ${tf} scale(${scale.toFixed(4)})`, transformOrigin: align === "center" ? "50% 60%" : align === "right" ? "100% 60%" : "0% 60%", opacity: op, overflow: masked ? "hidden" : "visible", padding: masked ? "0 8px 4px" : undefined, margin: masked ? "0 -8px" : undefined }}>
      <div style={{ fontFamily: KR, fontWeight: weight, fontSize: size, lineHeight, letterSpacing: `${spacing}em`, whiteSpace: "pre", textAlign: align, color, transform: inner || undefined, ...style }}>{children}</div>
    </div>
  );
};
