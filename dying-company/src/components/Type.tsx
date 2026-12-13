import React from "react";
import { S, spoken } from "../data";
import { CAP_C, CX, KR, LIME, WHITE, easeExpo, ramp } from "../theme";

type Piece = { t: string; key: boolean; w: number; first: boolean };
/** "떠난 사람을 {험담한다}." → pieces; {…} = the key word (lime), w = the number of the word a piece belongs to */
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

/** The caption of scene n: white Pretendard ExtraBold, the key word in lime; every word comes up when the narrator says it, and
 *  the lines stay until the scene ends. `yc` = the middle of the block, `cx` = the middle of the lines, `keyStyle` = what
 *  the key word does on top of that (the slam of S01, the cooling of S05), `out` = the frames of the fade-out. */
export const Caption: React.FC<{ n: number; g: number; yc?: number; cx?: number; lh?: number; keyStyle?: React.CSSProperties; out?: [number, number] }> = ({ n, g, yc = CAP_C, cx = CX, lh, keyStyle, out }) => {
  const s = S(n);
  if (g < s.from - 1 || g >= s.to) return null;
  const size = s.size, LH = lh ?? Math.round(size * 1.28), said = spoken(n);
  const o = out ? 1 - ramp(g, out[0], out[1]) : 1 - ramp(g, s.to - 4, s.to - 1);
  if (o <= 0.002) return null;
  return (
    <div style={{ position: "absolute", left: 0, width: 2 * cx, top: yc - (s.caption.length * LH) / 2, opacity: o }}>
      {s.caption.map((l, li) => (
        <div key={li} style={{ height: LH, lineHeight: `${LH}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: 800, letterSpacing: "-0.02em", color: WHITE, textShadow: "0 3px 18px rgba(0,0,0,0.85), 0 0 3px rgba(0,0,0,0.9)" }}>
          {parse(l.text).map((p, i) => {
            const at = said?.[li]?.[p.w] ?? l.at + p.w * l.step, v = ramp(g, at - 1, at + 7, easeExpo);          // a word appears as it is said
            return <span key={i} style={{ display: "inline-block", marginLeft: p.first && i > 0 ? "0.26em" : 0, opacity: v, transform: `translateY(${(1 - v) * 0.4}em)`, color: p.key ? LIME : undefined, ...(p.key ? keyStyle : null) }}>{p.t}</span>;
          })}
        </div>
      ))}
    </div>
  );
};
