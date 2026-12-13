import React from "react";
import { Block } from "../data";
import { CX, INK, KR, LIME, WHITE, easeExpo, ramp } from "../theme";

type Piece = { t: string; key: boolean; big: boolean; w: number; first: boolean; cont: boolean };
/** "내가 {+이만큼 시간}을 썼으니" → pieces; {…} = key word, {+…} = key word set larger; w = the number of the word */
const parse = (text: string) => {
  const out: Piece[] = [];
  let key = false, big = false, w = 0, cur = "", first = true, cont = false;
  const flush = () => { if (cur) { out.push({ t: cur, key, big, w, first, cont: key && cont }); first = false; cur = ""; if (key) cont = true; } };
  const chars = [...text];
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === "{") { flush(); key = true; cont = false; if (chars[i + 1] === "+") { big = true; i++; } } else if (ch === "}") { flush(); key = false; big = false; } else if (ch === " ") { flush(); w++; first = true; } else cur += ch;
  }
  flush();
  return out;
};

/** A caption block: Pretendard ExtraBold, black on the warm white (white on the dark end). The words come up one
 *  after the other; a key word gets a lime marker drawn under it (on dark: it is set in lime). `keyStyle` = what the
 *  key word does on top of that. The block fades when its time is over. */
export const Cap: React.FC<{ b: Block; g: number; yc?: number; cx?: number; align?: "center" | "left"; left?: number; keyStyle?: React.CSSProperties; hold?: boolean; opacity?: number; colour?: string }> = ({ b, g, yc, cx, align = "center", left = 0, keyStyle, hold, opacity = 1, colour }) => {
  if (g < b.from - 1 || g >= b.to) return null;
  const size = b.size, LH = b.lh ?? Math.round(size * 1.3), mid = cx ?? b.cx ?? CX;
  const o = (hold ? 1 : 1 - ramp(g, b.to - 5, b.to - 1)) * opacity;
  if (o <= 0.002) return null;
  const ink = colour ?? (b.dark ? WHITE : INK);
  return (
    <div style={{ position: "absolute", left: align === "center" ? 0 : left, width: align === "center" ? 2 * mid : undefined, top: (yc ?? b.yc) - (b.lines.length * LH) / 2, opacity: o }}>
      {b.lines.map((l, li) => (
        <div key={li} style={{ height: LH, lineHeight: `${LH}px`, textAlign: align, whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: 800, letterSpacing: "-0.02em", color: ink }}>
          {parse(l.text).map((p, i) => {
            const at = l.at + p.w * l.step, v = ramp(g, at, at + 8, easeExpo), m = ramp(g, at + 2, at + 12, easeExpo);
            return (
              <span key={i} style={{ position: "relative", display: "inline-block", marginLeft: p.first && i > 0 ? "0.26em" : 0, opacity: v, transform: `translateY(${(1 - v) * 0.4}em)`, fontSize: p.big ? "1.3em" : undefined, color: p.key && b.dark ? LIME : undefined, ...(p.key ? keyStyle : null) }}>
                {p.key && !b.dark ? <span style={{ position: "absolute", left: p.cont && p.first ? "-0.38em" : "-0.1em", right: "-0.1em", top: "0.16em", bottom: "0.1em", background: LIME, borderRadius: "0.14em", transformOrigin: "0 50%", transform: `scaleX(${m})` }} /> : null}
                <span style={{ position: "relative" }}>{p.t}</span>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/** a large word in the type zone, set around x `cx`: it comes in by `v` (0–1) */
export const Big: React.FC<{ text: string; y: number; size: number; v: number; cx?: number; colour?: string; block?: string; opacity?: number; scale?: number; dx?: number; strike?: number; weight?: number; spacing?: number }> = ({ text, y, size, v, cx = 513, colour = INK, block, opacity = 1, scale = 1, dx = 0, strike = 0, weight = 800, spacing = -0.02 }) => {
  if (v <= 0.001 || opacity <= 0.003) return null;
  return (
    <div style={{ position: "absolute", left: 0, width: 2 * cx, top: y, height: size * 1.06, textAlign: "center", opacity: Math.min(1, v * 1.5) * opacity, transform: `translateX(${dx}px) translateY(${(1 - v) * size * 0.25}px) scale(${scale})`, transformOrigin: `50% 55%` }}>
      <span style={{ position: "relative", display: "inline-block", fontFamily: KR, fontSize: size, lineHeight: `${size * 1.06}px`, fontWeight: weight, letterSpacing: `${spacing}em`, color: colour, whiteSpace: "nowrap", padding: block ? `0 ${size * 0.16}px` : 0 }}>
        {block ? <span style={{ position: "absolute", left: 0, right: 0, top: "6%", bottom: "4%", background: block, borderRadius: size * 0.14, transformOrigin: "0 50%", transform: `scaleX(${Math.min(1, v * 1.25)})` }} /> : null}
        <span style={{ position: "relative" }}>{text}</span>
        {strike > 0 ? <span style={{ position: "absolute", left: "-4%", top: "50%", width: `${108 * strike}%`, height: Math.max(4, size * 0.07), background: colour, borderRadius: 4 }} /> : null}
      </span>
    </div>
  );
};
