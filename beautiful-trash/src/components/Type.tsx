// Typography in motion — restrained, like a luxury advertisement. One block of text per <Tx>.
// Markup inside the text:  {…} gold emphasis (larger, gold),  […] ash emphasis (larger, pale),  \n line break.
// `kind` is the way it arrives:
//   mask    rises out of a line mask          focus   from blur to sharp
//   track   letter-spacing closes, out of blur  impact  lands from large, growing upwards only so that it never reaches
//                                                      into the bottom of the screen (for the few hits of the film)
//   slideL / slideR   crosses in from one side    cut     simply there
// It leaves with `outKind`: fade / blur / mask.
import React from "react";
import { ASH, GOLD_FILL, KR, WHITE, easeExpo, easeIn, easeOut, ramp } from "../theme";

export type Kind = "mask" | "track" | "focus" | "impact" | "slideL" | "slideR" | "cut";
export type TxProps = {
  g: number; at: number; out?: number; kind?: Kind; outKind?: "fade" | "blur" | "mask"; dur?: number;
  x: number; y: number; size: number; weight?: number; color?: string; align?: "left" | "center" | "right"; spacing?: number; lineHeight?: number;
  em?: number;            // how much larger emphasised words are (default 1.16)
  alpha?: number; scale?: number; blur?: number; dy?: number; shadow?: boolean; children: string;
};

const parts = (text: string) => text.split(/(\{[^}]*\}|\[[^\]]*\])/).filter(Boolean).map((s) => s[0] === "{" ? { t: s.slice(1, -1), k: "gold" } : s[0] === "[" ? { t: s.slice(1, -1), k: "ash" } : { t: s, k: "" });
/** the text without its markup */
export const plain = (text: string) => text.replace(/[{}\[\]]/g, "");

export const Tx: React.FC<TxProps> = ({ g, at, out, kind = "mask", outKind = "fade", dur, x, y, size, weight = 800, color = WHITE, align = "center", spacing = -0.025, lineHeight = 1.26, em = 1.16, alpha = 1, scale = 1, blur = 0, dy = 0, shadow = false, children }) => {
  if (g < at || (out !== undefined && g > out + 9)) return null;
  const d = dur ?? { mask: 12, track: 18, focus: 14, impact: 8, slideL: 13, slideR: 13, cut: 1 }[kind];
  const t = kind === "cut" ? 1 : ramp(g, at, at + d, kind === "focus" || kind === "track" ? easeOut : easeExpo);
  const o = out !== undefined ? ramp(g, out, out + 8, easeIn) : 0;
  let op = alpha, bl = blur, tf = "", ls = spacing, inner = "";
  if (kind === "mask") inner = `translateY(${((1 - t) * 106).toFixed(2)}%)`;
  if (kind === "track") { ls = spacing + (1 - t) * 0.4; op *= ramp(g, at, at + 7); bl += (1 - t) * 9; }
  if (kind === "focus") { op *= t; bl += (1 - t) * 20; tf = `scale(${(1.06 - 0.06 * t).toFixed(4)})`; }
  if (kind === "impact") { tf = `scale(${(1 + (1 - t) * 0.8).toFixed(4)})`; op *= ramp(g, at, at + 2); bl += (1 - t) * 10; }
  if (kind === "slideL") { tf = `translateX(${(-(1 - t) * 700).toFixed(1)}px)`; op *= ramp(g, at, at + 5); bl += (1 - t) * 6; }
  if (kind === "slideR") { tf = `translateX(${((1 - t) * 700).toFixed(1)}px)`; op *= ramp(g, at, at + 5); bl += (1 - t) * 6; }
  if (o > 0) {
    if (outKind === "mask") inner = `translateY(${(-o * 106).toFixed(2)}%)`;
    else { op *= 1 - o; if (outKind === "blur") bl += o * 16; }
  }
  if (op <= 0.004) return null;
  const ax = align === "center" ? "-50%" : align === "right" ? "-100%" : "0";
  const masked = kind === "mask" || (o > 0 && outKind === "mask");
  return (
    <div style={{ position: "absolute", left: x, top: y + dy, transform: `translateX(${ax}) ${tf} scale(${scale.toFixed(4)})`, transformOrigin: kind === "impact" ? "50% 100%" : align === "center" ? "50% 50%" : align === "right" ? "100% 50%" : "0% 50%", opacity: op, filter: bl > 0.2 ? `blur(${bl.toFixed(1)}px)` : undefined, overflow: masked ? "hidden" : "visible", padding: masked ? "0 10px" : undefined }}>
      <div style={{ fontFamily: KR, fontWeight: weight, fontSize: size, lineHeight, letterSpacing: `${ls.toFixed(4)}em`, whiteSpace: "pre", textAlign: align, color, transform: inner || undefined, textShadow: shadow ? "0 2px 18px rgba(0,0,0,0.9), 0 0 4px rgba(0,0,0,0.8)" : undefined }}>
        {parts(children).map((s, i) => s.k === "gold"
          ? <span key={i} style={{ fontSize: `${em}em`, background: GOLD_FILL, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent", textShadow: "none" }}>{s.t}</span>
          : s.k === "ash" ? <span key={i} style={{ fontSize: `${em}em`, color: ASH }}>{s.t}</span>
          : <React.Fragment key={i}>{s.t}</React.Fragment>)}
      </div>
    </div>
  );
};
