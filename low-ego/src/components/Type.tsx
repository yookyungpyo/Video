import React from "react";
import { Block, lineOffset, spoken } from "../data";
import { CAP_C, INK, KR, LIME, TX, WHITE, easeExpo, ramp, spring, mix } from "../theme";

type Piece = { t: string; key: boolean; w: number; first: boolean };
/** "{좌뇌}와 {우뇌}가 있다." → pieces; {…} = a key word; w = the number of the word it belongs to */
export const parse = (text: string) => {
  const out: Piece[] = [];
  let key = false, w = 0, cur = "", first = true;
  const flush = () => { if (cur) { out.push({ t: cur, key, w, first }); first = false; cur = ""; } };
  for (const ch of [...text]) {
    if (ch === "{") { flush(); key = true; } else if (ch === "}") { flush(); key = false; } else if (ch === " ") { flush(); w++; first = true; } else cur += ch;
  }
  flush();
  return out;
};

/** A line of type whose words come up at given frames (`at[word]`); key words stand on a lime marker that is swept in. */
export const Words: React.FC<{ text: string; at: number[]; g: number; y: number; size: number; cx?: number; colour?: string; weight?: number; opacity?: number; mark?: number; scale?: number; markColour?: string }> = ({ text, at, g, y, size, cx = TX, colour = INK, weight = 800, opacity = 1, mark, scale = 1, markColour = LIME }) => {
  if (opacity <= 0.003) return null;
  const LH = Math.round(size * 1.34);
  return (
    <div style={{ position: "absolute", left: 0, width: 2 * cx, top: y - LH / 2, height: LH, lineHeight: `${LH}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: weight, letterSpacing: "-0.025em", color: colour, opacity, transform: `scale(${scale})`, transformOrigin: "50% 50%" }}>
      {parse(text).map((p, k, all) => {
        const t0 = at[p.w] ?? at[at.length - 1], v = ramp(g, t0 - 1, t0 + 7, easeExpo), m = ramp(g, (mark ?? t0) + 1, (mark ?? t0) + 11, easeExpo);
        const next = all[k + 1], gap = p.first && k > 0 ? "0.26em" : 0;
        return (
          <span key={k} style={{ position: "relative", display: "inline-block", marginLeft: gap, opacity: v, transform: `translateY(${(1 - v) * 0.38}em)` }}>
            {p.key ? <span style={{ position: "absolute", left: "-0.12em", right: "-0.12em", top: "0.1em", bottom: "0.06em", borderRadius: "0.24em", background: markColour, transformOrigin: "0 50%", transform: `scaleX(${m})` }} /> : null}
            <span style={{ position: "relative", marginRight: p.key && next && !next.first ? "0.13em" : 0 }}>{p.t}</span>
          </span>
        );
      })}
    </div>
  );
};

/** A caption block of scene n (its block number i): charcoal Pretendard ExtraBold, key words on lime. Every word
 *  comes up at the frame the narrator says it; the block leaves when its time is over. */
export const Cap: React.FC<{ n: number; i: number; b: Block; g: number; yc?: number; size?: number; opacity?: number }> = ({ n, i, b, g, yc = CAP_C, size, opacity = 1 }) => {
  if (g < b.from - 1 || g >= b.to) return null;
  const sz = size ?? b.size, LH = b.lh ?? Math.round(sz * 1.36), said = spoken(n), off = lineOffset(n, i);
  const o = (1 - ramp(g, b.to - 5, b.to - 1)) * opacity;
  return <>{b.lines.map((l, li) => <Words key={li} text={l.text} at={said[off + li]} g={g} y={yc - ((b.lines.length - 1) * LH) / 2 + li * LH} size={sz} opacity={o} />)}</>;
};

/** A round label: a word on a pill. v = how far it has arrived (0–1, may overshoot). */
export const Pill: React.FC<{ x: number; y: number; text: string; v: number; size?: number; tone?: "lime" | "ink" | "gray" | "white"; opacity?: number; scale?: number; rotate?: number }> = ({ x, y, text, v, size = 54, tone = "lime", opacity = 1, scale = 1, rotate = 0 }) => {
  if (v <= 0.01 || opacity <= 0.003) return null;
  const bg = tone === "lime" ? LIME : tone === "ink" ? INK : tone === "gray" ? "#E5E5E5" : WHITE, fg = tone === "ink" ? WHITE : INK;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${rotate}deg) scale(${mix(0.5, 1, Math.min(1.12, v)) * scale})`, opacity: Math.min(1, v * 1.6) * opacity, padding: `${size * 0.2}px ${size * 0.52}px`, borderRadius: size, background: bg, color: fg, fontFamily: KR, fontSize: size, fontWeight: 800, letterSpacing: "-0.02em", lineHeight: 1.15, whiteSpace: "nowrap", boxShadow: "0 10px 26px rgba(23,23,23,0.13), 0 2px 6px rgba(23,23,23,0.08)" }}>{text}</div>
  );
};

/** Latin display type, letter by letter. mode: "rise" (letters come up one after the other), "track" (the word closes
 *  in from wide letter-spacing), "slam" (it lands, large to exact). */
export const Latin: React.FC<{ text: string; g: number; at: number; y: number; size: number; mode: "rise" | "track" | "slam"; cx?: number; colour?: string; opacity?: number }> = ({ text, g, at, y, size, mode, cx = TX, colour = INK, opacity = 1 }) => {
  if (g < at - 1 || opacity <= 0.003) return null;
  const v = ramp(g, at, at + 12, easeExpo), sp = spring(g, at, 0.3, 0.9);
  const base: React.CSSProperties = { position: "absolute", left: 0, width: 2 * cx, top: y - size * 0.6, height: size * 1.2, lineHeight: `${size * 1.2}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: 800, color: colour, opacity };
  if (mode === "track") return <div style={{ ...base, letterSpacing: `${mix(0.13, 0.02, v)}em`, paddingLeft: `${mix(0.13, 0.02, v)}em`, boxSizing: "border-box", opacity: opacity * ramp(g, at, at + 7), transform: `scale(${mix(0.9, 1, v)})` }}>{text}</div>;
  if (mode === "slam") return <div style={{ ...base, letterSpacing: "0.04em", transform: `scale(${mix(1.9, 1, Math.min(1, sp))})`, opacity: opacity * ramp(g, at, at + 4) }}>{text}</div>;
  return (
    <div style={{ ...base, letterSpacing: "0.03em" }}>
      {[...text].map((ch, i) => { const k = ramp(g, at + i * 1.6, at + i * 1.6 + 9, easeExpo); return <span key={i} style={{ display: "inline-block", opacity: k, transform: `translateY(${(1 - k) * 0.6}em) rotate(${(1 - k) * 12}deg)` }}>{ch}</span>; })}
    </div>
  );
};
