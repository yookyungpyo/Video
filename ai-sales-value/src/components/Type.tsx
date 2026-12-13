import React from "react";
import { S, spoken } from "../data";
import { CAP_Y, CX, INK, KR, LIME, easeExpo, ramp, spring } from "../theme";

type Piece = { t: string; key: boolean; w: number; first: boolean };
/** "{연결하는 능력}이 중요해진다." → pieces; {…} = key words, w = the number of the word a piece belongs to */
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

/** The caption of scene n: centred under the picture. Every word pops in on the frame the narrator starts it;
 *  key words stand on a lime marker that sweeps in under them. */
export const Caption: React.FC<{ n: number; g: number; hold?: boolean; lh?: number; y?: number }> = ({ n, g, hold, lh, y = CAP_Y }) => {
  const s = S(n);
  if (!s.caption.length || g < s.from - 1 || g >= s.to) return null;
  const size = s.size, LH = lh ?? Math.round(size * 1.34);
  const out = hold ? 1 : 1 - ramp(g, s.to - 4, s.to - 1);
  return (
    <div style={{ position: "absolute", left: 0, width: 2 * CX, top: y, opacity: out, transform: `translateY(${(1 - out) * 16}px)` }}>
      {s.caption.map((l, li) => {
        const groups: { key: boolean; pieces: Piece[] }[] = [];
        for (const p of parse(l.text)) {
          const last = groups[groups.length - 1];
          if (p.key && last && last.key) last.pieces.push(p); else groups.push({ key: p.key, pieces: [p] });
        }
        const fr = spoken(n)?.[li];
        const at = (w: number) => (fr ? fr[Math.min(w, fr.length - 1)] : l.at + w * l.step);   // the frame the narrator starts the word
        const word = (p: Piece, i: number, gap: boolean) => {
          const v = spring(g, at(p.w), 0.25, 1.2);
          return <span key={i} style={{ display: "inline-block", marginLeft: gap ? "0.26em" : 0, opacity: Math.min(1, v * 2.5), transform: `translateY(${(1 - Math.min(1, v)) * 0.35}em) scale(${0.7 + 0.3 * v})`, transformOrigin: "50% 80%" }}>{p.t}</span>;
        };
        return (
          <div key={li} style={{ height: LH, lineHeight: `${LH}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: 800, letterSpacing: "-0.02em", color: INK }}>
            {groups.map((gr, gi) => {
              const p0 = gr.pieces[0], gap = p0.first && gi > 0;
              if (!gr.key) return <React.Fragment key={gi}>{gr.pieces.map((p, i) => word(p, i, i === 0 && gap))}</React.Fragment>;
              const m = ramp(g, at(p0.w) - 1, at(p0.w) + 7, easeExpo);
              return (
                <span key={gi} style={{ position: "relative", display: "inline-block", marginLeft: gap ? "0.26em" : 0 }}>
                  <span style={{ position: "absolute", left: "-0.12em", right: "-0.12em", top: "0.1em", bottom: "0.06em", borderRadius: "0.16em", background: LIME, transformOrigin: "0 50%", transform: `scaleX(${m})` }} />
                  <span style={{ position: "relative" }}>{gr.pieces.map((p, i) => word(p, i, i > 0 && p.first))}</span>
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

/** A big word that lands with a bounce: grows from small, overshoots, settles (it never gets larger than 1 + over). */
export const Slam: React.FC<{ text: string; g: number; at: number; y: number; size: number; over?: number; kick?: number; colour?: string; dy?: number; opacity?: number }> = ({ text, g, at, y, size, over = 0.16, kick = 0, colour = INK, dy = 0, opacity = 1 }) => {
  if (g < at) return null;
  const k = g - at;
  const v = Math.min(1, 0.3 + k / 3) * (1 + over * Math.exp(-k / 3.6) * Math.cos(k * 0.95));
  return (
    <div style={{ position: "absolute", left: 0, width: 2 * CX, top: y + dy, height: size * 1.04, lineHeight: `${size * 1.04}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: 800, letterSpacing: "-0.02em", color: colour, opacity, transformOrigin: "50% 78%", transform: `scale(${v * (1 + kick)})` }}>{text}</div>
  );
};
