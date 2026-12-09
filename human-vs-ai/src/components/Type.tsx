// Typography. <Tx> is a line of the sentence (Medium / SemiBold, dark). <Key> is the key word of a scene: ExtraBold,
// lime on a dark rounded block — lime never sits on the light backdrop — followed by the rest of the sentence.
// The key word arrives differently in every scene (`kind`).
import React from "react";
import { KR, LIME, TEXT, easeExpo, easeOut, ramp, spring } from "../theme";

export type Kind = "rise" | "pop" | "focus" | "cut";
export const Tx: React.FC<{ g: number; at: number; kind?: Kind; x: number; y: number; size: number; weight?: number; color?: string; align?: "left" | "center"; spacing?: number; alpha?: number; children: string }> =
  ({ g, at, kind = "rise", x, y, size, weight = 600, color = TEXT, align = "center", spacing = -0.03, alpha = 1, children }) => {
    if (g < at) return null;
    const t = kind === "cut" || kind === "pop" ? 1 : ramp(g, at, at + (kind === "focus" ? 14 : 10), kind === "focus" ? easeOut : easeExpo);
    const tf = kind === "pop" ? `scale(${spring(g, at).toFixed(4)})` : kind === "focus" ? `scale(${(1.05 - 0.05 * t).toFixed(4)})` : "";
    return (
      <div style={{ position: "absolute", left: x, top: y, transform: `translateX(${align === "center" ? "-50%" : "0"}) ${tf}`, overflow: kind === "rise" ? "hidden" : "visible", padding: kind === "rise" ? "0 8px 6px" : undefined, opacity: alpha * (kind === "focus" ? t : 1), filter: kind === "focus" && t < 1 ? `blur(${((1 - t) * 14).toFixed(1)}px)` : undefined }}>
        <div style={{ fontFamily: KR, fontWeight: weight, fontSize: size, lineHeight: 1.2, letterSpacing: `${spacing}em`, whiteSpace: "pre", textAlign: align, color, transform: kind === "rise" ? `translateY(${((1 - t) * 104).toFixed(2)}%)` : undefined }}>{children}</div>
      </div>
    );
  };

export type KeyKind = "grow" | "bounce" | "wipe" | "beat" | "rise" | "bloom" | "settle";
/** The key word on its dark block, then the rest of the sentence. Centred on x; y = top of the block. */
export const Key: React.FC<{ g: number; at: number; kind: KeyKind; x: number; y: number; size: number; after?: string; afterSize?: number; beats?: number[]; children: string }> = ({ g, at, kind, x, y, size, after = "", afterSize = 66, beats = [], children }) => {
  if (g < at) return null;
  let sc = 1, op = 1, ty = 0, blur = 0, clip: string | undefined;
  if (kind === "grow") { const t = ramp(g, at, at + 16, easeOut); sc = 0.55 + 0.45 * t; op = ramp(g, at, at + 5); blur = (1 - t) * 10; }
  if (kind === "bounce") sc = spring(g, at, 0.32);
  if (kind === "wipe") { const t = ramp(g, at, at + 12, easeExpo); clip = `inset(-20% ${((1 - t) * 100).toFixed(2)}% -20% -5%)`; ty = 0; }
  if (kind === "beat") sc = spring(g, at, 0.2) * (1 + beats.reduce((a, b) => a + 0.07 * Math.max(0, 1 - Math.abs(g - b - 2) / 5), 0));
  if (kind === "rise") { const t = ramp(g, at, at + 12, easeExpo); ty = (1 - t) * 150 - 14 * ramp(g, at + 12, at + 90); op = ramp(g, at, at + 4); }
  if (kind === "bloom") { const t = ramp(g, at, at + 14, easeExpo); sc = 0.2 + 0.8 * t; op = ramp(g, at, at + 3); }
  if (kind === "settle") { const t = ramp(g, at, at + 20, easeOut); sc = 1.28 - 0.28 * t; op = ramp(g, at, at + 6); blur = (1 - t) * 6; }
  const a = ramp(g, at + 5, at + 13, easeExpo);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 866, transform: "translateX(-50%)", display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", columnGap: 20, rowGap: 14 }}>
      <div style={{ transform: `translateY(${ty.toFixed(1)}px) scale(${sc.toFixed(4)})`, opacity: op, filter: blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : undefined, clipPath: clip, background: TEXT, borderRadius: size * 0.26, padding: `${(size * 0.1).toFixed(0)}px ${(size * 0.3).toFixed(0)}px ${(size * 0.13).toFixed(0)}px`,
        fontFamily: KR, fontWeight: 800, fontSize: size, lineHeight: 1.1, letterSpacing: "-0.03em", color: LIME, whiteSpace: "pre" }}>{children}</div>
      {after && <div style={{ fontFamily: KR, fontWeight: 600, fontSize: afterSize, letterSpacing: "-0.03em", color: TEXT, whiteSpace: "pre", opacity: a, transform: `translateX(${((1 - a) * -24).toFixed(1)}px)` }}>{after}</div>}
    </div>
  );
};
