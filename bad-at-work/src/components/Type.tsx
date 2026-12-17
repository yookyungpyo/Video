import React from "react";
import { Block, Scene } from "../data";
import { KR, LX, MUTE, RED, TX, WHITE, easeExpo, hit, mix, ramp } from "../theme";

type Piece = { t: string; key: boolean; w: number; first: boolean };
/** "{안 되는 이유}를" → pieces; {…} = a key word; w = the number of the word it belongs to */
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

/** A line of type. Its words land one after the other (from frame `at`, `step` frames apart): each drops in large and
 *  snaps to size. Key words land white and turn red. `out` = the frame the line is gone: it is pushed up and off. */
export const Row: React.FC<{ text: string; g: number; at: number; step?: number; out?: number; x?: number; y: number; size: number; weight?: number; colour?: string; centre?: boolean; scale?: number; calm?: boolean; opacity?: number }> = ({ text, g, at, step = 4, out = 1e9, x = LX, y, size, weight = 800, colour = WHITE, centre, scale = 1, calm, opacity = 1 }) => {
  if (g < at - 1 || g >= out || opacity <= 0.003) return null;
  const LH = Math.round(size * 1.3), o = ramp(g, out - 6, out - 1, easeExpo);
  return (
    <div style={{ position: "absolute", left: centre ? 0 : x, width: centre ? 2 * TX : undefined, top: y - LH / 2, height: LH, lineHeight: `${LH}px`, textAlign: centre ? "center" : "left", whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: weight, letterSpacing: "-0.03em", color: colour, opacity: (1 - o) * opacity, transform: `translateY(${-o * size * 0.5}px) scale(${scale})`, transformOrigin: centre ? "50% 50%" : "0 50%" }}>
      {parse(text).map((p, k) => {
        const t0 = at + p.w * step, v = calm ? ramp(g, t0, t0 + 16) : ramp(g, t0, t0 + 5, easeExpo), red = ramp(g, t0 + 4, t0 + 10);
        const col = p.key ? `rgb(255,${Math.round(mix(255, 32, red))},${Math.round(mix(255, 45, red))})` : undefined;
        return <span key={k} style={{ display: "inline-block", marginLeft: p.first && k > 0 ? "0.24em" : 0, opacity: v, color: col, transform: calm ? `translateY(${(1 - v) * 0.25}em)` : `translateY(${(1 - v) * 0.3}em) scale(${mix(1.35, 1, v) + (p.key ? 0.08 * hit(g, t0 + 4, 8) : 0)})`, transformOrigin: "50% 70%" }}>{p.t}</span>;
      })}
    </div>
  );
};

/** the y of every line of a block that starts at y0 */
export const rows = (b: Block, y0: number) => { let y = y0; return b.lines.map((l) => { const sz = l.size ?? b.size, here = y + sz * 0.65; y += Math.round(sz * 1.34); return here; }); };

/** The type of a numbered scene: the number lands huge with the headline under it; then the number steps back to a
 *  small mark and the explanation takes the headline's place, block after block. */
export const Copy: React.FC<{ s: Scene; g: number; head?: boolean }> = ({ s, g, head = true }) => {
  const h = s.caps[0], num = s.cues.num, small = ramp(g, h.to - 6, h.to + 4, easeExpo), v = ramp(g, num, num + 6, easeExpo), sz = mix(172, 74, small), three = h.lines.length > 2;
  const hy = rows(h, three ? 1240 : 1298);
  return (
    <>
      <div style={{ position: "absolute", left: LX - 4, top: mix(three ? 1164 : 1206, 1278, small) - sz * 0.55, height: sz * 1.1, lineHeight: `${sz * 1.1}px`, fontFamily: KR, fontSize: sz, fontWeight: 900, letterSpacing: "-0.04em", color: RED, opacity: v, transform: `scale(${mix(2.4, 1, v)})`, transformOrigin: "0 60%" }}>{s.num}</div>
      <div style={{ position: "absolute", left: LX + 118, top: 1272, width: 716 * small, height: 5, borderRadius: 3, background: RED, opacity: 0.9 * small }} />
      {head ? h.lines.map((l, i) => <Row key={i} text={l.text} g={g} at={l.at} out={h.to} y={hy[i]} size={l.size ?? h.size} />) : null}
      {s.caps.slice(1).map((b, k) => { const ys = rows(b, 1338); return b.lines.map((l, i) => <Row key={`${k}-${i}`} text={l.text} g={g} at={l.at} step={3} out={b.to >= s.to ? 1e9 : b.to} y={ys[i]} size={l.size ?? b.size} colour={l.dim ? MUTE : WHITE} />); })}
    </>
  );
};
