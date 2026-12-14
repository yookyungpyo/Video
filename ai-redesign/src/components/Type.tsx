import React from "react";
import { Block, lineOffset, spoken } from "../data";
import { CAP_C, CX, KR, LIME, LIME_RGB, MUTE, WHITE, easeExpo, ramp } from "../theme";

type Piece = { t: string; key: "" | "lime" | "big" | "strike"; w: number; first: boolean };
/** "{+운전기사 없이} 운행하는" → pieces; {…} = lime, {+…} = lime and larger, {-…} = struck out; w = the number of the word */
const parse = (text: string) => {
  const out: Piece[] = [];
  let key: Piece["key"] = "", w = 0, cur = "", first = true;
  const flush = () => { if (cur) { out.push({ t: cur, key, w, first }); first = false; cur = ""; } };
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === "{") { flush(); key = chars[i + 1] === "+" ? "big" : chars[i + 1] === "-" ? "strike" : "lime"; if (key !== "lime") i++; } else if (ch === "}") { flush(); key = ""; } else if (ch === " ") { flush(); w++; first = true; } else cur += ch;
  }
  flush();
  return out;
};

/** A caption block of scene n (its block number i): white Pretendard ExtraBold, key words in neon lime. Every word
 *  comes up at the frame the narrator says it; the block leaves when its time is over. */
export const Cap: React.FC<{ n: number; i: number; b: Block; g: number; yc?: number; cx?: number; size?: number; opacity?: number; colour?: string; shadow?: boolean }> = ({ n, i, b, g, yc = CAP_C, cx, size, opacity = 1, colour = WHITE, shadow }) => {
  if (g < b.from - 1 || g >= b.to) return null;
  const sz = size ?? b.size, LH = b.lh && !size ? b.lh : Math.round(sz * 1.3), mid = cx ?? b.cx ?? CX, said = spoken(n), off = lineOffset(n, i);
  const o = (1 - ramp(g, b.to - 5, b.to - 1)) * opacity;
  if (o <= 0.002) return null;
  return (
    <div style={{ position: "absolute", left: 0, width: 2 * mid, top: yc - (b.lines.length * LH) / 2, opacity: o }}>
      {b.lines.map((l, li) => (
        <div key={li} style={{ height: LH, lineHeight: `${LH}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: KR, fontSize: sz, fontWeight: 800, letterSpacing: "-0.02em", color: colour, textShadow: shadow ? "0 2px 22px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.9)" : undefined }}>
          {parse(l.text).map((p, k) => {
            const at = said[off + li][p.w], v = ramp(g, at - 1, at + 7, easeExpo), cut = p.key === "strike" ? ramp(g, at + 12, at + 22, easeExpo) : 0;
            return (
              <span key={k} style={{ position: "relative", display: "inline-block", marginLeft: p.first && k > 0 ? "0.26em" : 0, opacity: v, transform: `translateY(${(1 - v) * 0.4}em)`, fontSize: p.key === "big" ? "1.6em" : undefined, color: p.key === "lime" || p.key === "big" ? LIME : cut > 0.5 ? MUTE : undefined, textShadow: p.key === "big" ? `0 0 34px rgba(${LIME_RGB},0.45)` : undefined }}>
                {p.t}
                {cut > 0 ? <span style={{ position: "absolute", left: "-4%", top: "50%", width: `${108 * cut}%`, height: "0.09em", borderRadius: 4, background: LIME }} /> : null}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/** a large line of type set around x `cx`: it comes in by `v` (0–1) */
export const Big: React.FC<{ text: string; y: number; size: number; v: number; cx?: number; colour?: string; opacity?: number; scale?: number; glow?: number; spacing?: number; weight?: number }> = ({ text, y, size, v, cx = 513, colour = WHITE, opacity = 1, scale = 1, glow = 0, spacing = -0.02, weight = 800 }) => {
  if (v <= 0.001 || opacity <= 0.003) return null;
  return (
    <div style={{ position: "absolute", left: 0, width: 2 * cx, top: y, height: size * 1.1, lineHeight: `${size * 1.1}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: weight, letterSpacing: `${spacing + (1 - v) * 0.12}em`, color: colour, opacity: Math.min(1, v * 1.6) * opacity, transform: `translateY(${(1 - v) * size * 0.22}px) scale(${scale})`, transformOrigin: "50% 55%", textShadow: glow > 0 ? `0 0 ${40 * glow}px rgba(${LIME_RGB},${0.6 * glow})` : undefined }}>{text}</div>
  );
};
