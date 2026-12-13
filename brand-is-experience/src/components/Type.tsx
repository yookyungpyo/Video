import React from "react";
import { S } from "../data";
import { CAP_Y, CX, KR, LIME, TX, WHITE, easeExpo, ramp, spring } from "../theme";

type Piece = { t: string; key: boolean; w: number; first: boolean };
/** "{경험}했는지를 기억한다." → pieces; {…} = key words (lime), w = the number of the word a piece belongs to */
const parse = (text: string) => {
  const out: Piece[] = [];
  let key = false, w = 0, cur = "", first = true;
  const flush = () => { if (cur) { out.push({ t: cur, key, w, first }); first = false; cur = ""; } };
  for (const ch of text) {
    if (ch === "{") { flush(); key = true; } else if (ch === "}") { flush(); key = false; } else if (ch === " ") { flush(); w++; first = true; } else cur += ch;
  }
  flush();
  return out;
};

/** The caption of scene n, centred under the picture: white, key words in lime; the words come up one after the other. */
export const Caption: React.FC<{ n: number; g: number; y?: number; lh?: number; weight?: number; cx?: number; hold?: boolean }> = ({ n, g, y = CAP_Y, lh, weight = 700, cx = CX, hold }) => {
  const s = S(n);
  if (!s.caption.length || g < s.from - 1 || g >= s.to) return null;
  const size = s.size, LH = lh ?? Math.round(size * 1.34);
  const out = hold ? 1 : 1 - ramp(g, s.to - 4, s.to - 1);
  return (
    <div style={{ position: "absolute", left: 0, width: 2 * cx, top: y, opacity: out }}>
      {s.caption.map((l, li) => (
        <div key={li} style={{ height: LH, lineHeight: `${LH}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: weight, letterSpacing: "-0.02em", color: WHITE }}>
          {parse(l.text).map((p, i) => {
            const v = ramp(g, l.at + p.w * l.step, l.at + p.w * l.step + 8, easeExpo);
            return <span key={i} style={{ display: "inline-block", marginLeft: p.first && i > 0 ? "0.26em" : 0, opacity: v, transform: `translateY(${(1 - v) * 0.4}em)`, color: p.key ? LIME : undefined, fontWeight: p.key ? 800 : undefined }}>{p.t}</span>;
          })}
        </div>
      ))}
    </div>
  );
};

/** The large English word of a scene, in outline (the answers that are not the answer). Each scene moves it differently. */
export const Word: React.FC<{ text: string; y: number; size: number; g: number; at: number; mode: "track" | "wipe" | "flip"; opacity?: number; dx?: number; solid?: boolean }> = ({ text, y, size, g, at, mode, opacity = 1, dx = 0, solid }) => {
  if (g < at - 1 || opacity <= 0.003) return null;
  const base: React.CSSProperties = { position: "absolute", left: 0, width: 2 * TX, top: y, height: size * 1.04, lineHeight: `${size * 1.04}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: 800, color: solid ? WHITE : "transparent", WebkitTextStroke: solid ? undefined : `3px ${WHITE}`, opacity };
  if (mode === "track") {                                    // the letters come together from far apart
    const v = ramp(g, at, at + 12, easeExpo);
    return <div style={{ ...base, letterSpacing: `${(1 - v) * 0.5 - 0.02}em`, opacity: opacity * Math.min(1, v * 1.6), transform: `translateX(${dx + (1 - v) * 0.25 * size}px)` }}>{text}</div>;
  }
  if (mode === "wipe") {                                     // uncovered from the left
    const v = ramp(g, at, at + 14, easeExpo);
    return <div style={{ ...base, letterSpacing: "-0.02em", transform: `translateX(${dx}px)`, clipPath: `inset(0 ${(1 - v) * 100}% 0 0)` }}>{text}</div>;
  }
  return (                                                   // every letter tips up, one after the other
    <div style={{ ...base, letterSpacing: "-0.02em", transform: `translateX(${dx}px)`, perspective: 900 }}>
      {[...text].map((ch, i) => { const v = spring(g, at + i * 2, 0.3, 1.1); return <span key={i} style={{ display: "inline-block", transformOrigin: "50% 100%", transform: `rotateX(${(1 - Math.min(1, v)) * -88}deg) scale(${0.9 + 0.1 * v})`, opacity: Math.min(1, v * 3) }}>{ch}</span>; })}
    </div>
  );
};
