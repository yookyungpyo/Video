import React from "react";
import { Block, lineOffset, spoken } from "../data";
import { KR, LIME, LIME_RGB, TX, WHITE, easeExpo, hit, ramp } from "../theme";

type Piece = { t: string; key: boolean; w: number; first: boolean };
/** "{AI}를 사용하면서" → pieces; {…} = a key word; w = the number of the word it belongs to */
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

const SHADOW = "0 3px 18px rgba(2,6,16,0.7), 0 1px 3px rgba(2,6,16,0.6)";

/** A line of type whose words come up at given frames (`at[word]`): each rises out of its own slot (a mask), key
 *  words in champagne gold, landing a little larger and with a short glow. */
export const Words: React.FC<{ text: string; at: number[]; g: number; y: number; size: number; cx?: number; opacity?: number; glow?: number; filter?: string; clip?: string; weight?: number }> = ({ text, at, g, y, size, cx = TX, opacity = 1, glow = 0, filter, clip, weight = 800 }) => {
  if (opacity <= 0.003) return null;
  const LH = Math.round(size * 1.3), col = LIME, rgb = LIME_RGB;
  return (
    <div style={{ position: "absolute", left: 0, width: 2 * cx, top: y - LH / 2, height: LH, lineHeight: `${LH}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: KR, fontSize: size, fontWeight: weight, letterSpacing: "-0.025em", color: WHITE, opacity, filter, clipPath: clip }}>
      {parse(text).map((p, k) => {
        const t0 = at[p.w] ?? at[at.length - 1], v = ramp(g, t0 - 1, t0 + 8, easeExpo), pop = p.key ? hit(g, t0 + 2, 14) : 0, gap = p.first && k > 0 ? "0.26em" : 0;
        const lit = p.key ? Math.max(pop, glow) : 0;
        return (
          <span key={k} style={{ display: "inline-block", verticalAlign: "top", height: LH, marginLeft: gap, overflow: v < 0.999 ? "hidden" : "visible" }}>
            <span style={{ display: "inline-block", color: p.key ? col : WHITE, opacity: Math.min(1, v * 3), transform: `translateY(${(1 - v) * 1.05}em) scale(${1 + 0.1 * pop})`, transformOrigin: "50% 60%", textShadow: lit > 0.01 ? `0 0 ${Math.round(size * 0.5)}px rgba(${rgb},${0.75 * lit}), ${SHADOW}` : SHADOW }}>{p.t}</span>
          </span>
        );
      })}
    </div>
  );
};

/** A caption block of scene n (its block number i): white Pretendard ExtraBold, key words in the block's colour.
 *  Every word comes up at the frame the narrator says it (the first `pre` lines stand from the block's first frame);
 *  a line may have its own size; the block leaves when its time is over. */
export const Cap: React.FC<{ n: number; i: number; b: Block; g: number; yc: number; opacity?: number; glow?: number; weight?: number; fx?: (line: number) => { opacity?: number; filter?: string; clip?: string } | undefined }> = ({ n, i, b, g, yc, opacity = 1, glow = 0, weight, fx }) => {
  const hold = !!b.hold;
  if (g < b.from - 1 || g >= b.to) return null;
  const said = spoken(n), off = lineOffset(n, i), sizes = b.lines.map((l) => l.size ?? b.size), LH = sizes.map((s) => Math.round(s * 1.27)), total = LH.reduce((a, v) => a + v, 0);
  const out = hold ? 0 : ramp(g, b.to - 5, b.to - 1), o = (1 - out) * opacity;
  let y = yc - total / 2;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translateY(${-out * 26}px)` }}>
      {b.lines.map((l, li) => { const yy = y + LH[li] / 2; y += LH[li]; return <Words key={li} text={l.text} at={said[off + li]} g={g} y={yy} size={sizes[li]} opacity={o * (fx?.(li)?.opacity ?? 1)} filter={fx?.(li)?.filter} clip={fx?.(li)?.clip} glow={glow} weight={weight} />; })}
    </div>
  );
};
