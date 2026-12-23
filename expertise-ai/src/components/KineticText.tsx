import React from "react";
import { CAPTIONS, Line } from "../config/captions";
import { COLOR, EN, H, KR, SAFE, W } from "../config/designTokens";
import { EASE, hit, mix, pop, ramp, rnd } from "./motion";

type Piece = { t: string; em: boolean; w: number; first: boolean };
/** "{두 종류}의 사람이" → pieces; {…} = key word; w = number of the word a piece belongs to */
const parse = (text: string) => {
  const out: Piece[] = [];
  let em = false, w = 0, cur = "", first = true;
  const flush = () => { if (cur) { out.push({ t: cur, em, w, first }); first = false; cur = ""; } };
  for (const ch of [...text]) {
    if (ch === "{") { flush(); em = true; } else if (ch === "}") { flush(); em = false; } else if (ch === " " && !em) { flush(); w++; first = true; } else cur += ch;
  }
  flush();
  return out;
};

/** One line of kinetic type (see config/captions.ts for the animations). */
export const TypeLine: React.FC<{ l: Line; f: number }> = ({ l, f }) => {
  if (f < l.at - 3 || f >= l.out) return null;
  const anim = l.anim ?? "rise", align = l.align ?? "center", big = l.emSize ?? l.size, LH = Math.round(big * 1.2);
  const gone = l.cut ? 1 : 1 - ramp(f, l.out - 4, l.out);
  const v = anim === "slam" ? ramp(f, l.at, l.at + 7, EASE.expoOut) : 1;
  const stopX = anim === "stop" ? mix(260, 0, ramp(f, l.at, l.at + 5, EASE.expoOut)) + (f >= l.at + 5 && f < l.at + 11 ? (rnd(f) - 0.5) * 16 * (1 - (f - l.at - 5) / 6) : 0) : 0;
  const scale = anim === "slam" ? mix(1.55, 1, v) + 0.05 * hit(f, l.at + 7, 6) : 1;
  const opacity = gone * (anim === "slam" ? ramp(f, l.at, l.at + 2) : anim === "stop" ? ramp(f, l.at, l.at + 2) : anim === "fade" ? ramp(f, l.at, l.at + 3) : 1);
  const left = align === "center" ? SAFE.left : l.x ?? SAFE.left + 10, width = SAFE.right - left;
  const bar = l.bar ? ramp(f, l.at - 3, l.at + 3, EASE.expoOut) * gone : 0;
  let ci = 0;
  return (
    <>
      {l.bar && bar > 0.01 ? <div style={{ position: "absolute", left: 0, top: l.y - LH / 2 - 4, width: W, height: LH + 8, background: COLOR[l.bar], transformOrigin: "0 50%", transform: `scaleX(${bar})` }} /> : null}
      <div style={{ position: "absolute", left: left + stopX, top: l.y - LH / 2, width, height: LH, lineHeight: `${LH}px`, textAlign: align, whiteSpace: "nowrap", fontFamily: l.font === "en" ? EN : KR, fontSize: l.size, fontWeight: l.weight ?? 800,
        letterSpacing: "-0.025em", color: COLOR[l.tone], opacity, transformOrigin: align === "center" ? "50% 55%" : "0% 55%", transform: `scale(${scale})` }}>
        {parse(l.text).map((p, k) => {
          const t0 = l.at + p.w * (l.step ?? 3);
          const st: React.CSSProperties = { display: "inline-block", marginLeft: p.first && k > 0 ? "0.24em" : 0, fontSize: p.em && l.emSize ? l.emSize : undefined, color: p.em && l.emTone ? COLOR[l.emTone] : undefined, fontWeight: p.em ? 900 : undefined, fontFamily: p.em && l.emFont === "en" ? EN : undefined, letterSpacing: p.em && l.emFont === "en" ? "-0.01em" : undefined, whiteSpace: "pre" };
          if (anim === "rise") {
            const u = ramp(f, t0, t0 + 8, EASE.expoOut);
            return <span key={k} style={{ ...st, clipPath: "inset(-14% -6% -6% -6%)" }}><span style={{ display: "inline-block", transform: `translateY(${(1 - u) * 110}%)` }}>{p.t}</span></span>;
          }
          if (anim === "pop" || anim === "type") {
            return <span key={k} style={st}>{[...p.t].map((ch, j) => {
              const i = ci++, u = anim === "pop" ? pop(f, l.at + i * 1.2, 9, 260) : f >= l.at + i * 1.5 ? 1 : 0;
              return <span key={j} style={{ display: "inline-block", whiteSpace: "pre", transformOrigin: "50% 90%", transform: `translateY(${(1 - Math.min(1, u)) * 60}%) scale(${0.3 + 0.7 * u})`, opacity: Math.min(1, u * 3) }}>{ch}</span>;
            })}</span>;
          }
          return <span key={k} style={st}>{p.t}</span>;
        })}
      </div>
    </>
  );
};

/** All the captions of the film (config/captions.ts). The layer is clipped to the Instagram-safe box, so not even an
 *  entrance animation can put type under the app's interface. */
export const Captions: React.FC<{ f: number; bars?: boolean }> = ({ f, bars = true }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H }}>
    {bars ? CAPTIONS.filter((l) => l.bar).map((l, i) => <TypeLine key={`b${i}`} l={{ ...l, text: "" }} f={f} />) : null}
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, clipPath: `inset(${SAFE.top}px ${W - SAFE.right}px ${H - SAFE.bottom}px ${SAFE.left}px)` }}>
      {CAPTIONS.map((l, i) => <TypeLine key={i} l={{ ...l, bar: undefined }} f={f} />)}
    </div>
  </div>
);

/** A giant word as an object: every letter is its own piece, so the word can fall, crumple and collapse.
 *  `letter(i, n)` returns the transform of letter i (translate x/y in px, rotation in deg, scale x/y, opacity). */
export const BigWord: React.FC<{
  text: string; x: number; y: number; size: number; tone: keyof typeof COLOR; stroke?: keyof typeof COLOR; strokeW?: number; scaleY?: number; tracking?: number; opacity?: number;
  letter?: (i: number, n: number) => { x?: number; y?: number; r?: number; sx?: number; sy?: number; o?: number };
}> = ({ text, x, y, size, tone, stroke, strokeW = 0, scaleY = 1, tracking = -0.02, opacity = 1, letter }) => {
  if (opacity <= 0.003) return null;
  const chars = [...text];
  return (
    <div style={{ position: "absolute", left: x - 1000, top: y - size * 0.6, width: 2000, height: size * 1.2, lineHeight: `${size * 1.2}px`, textAlign: "center", whiteSpace: "nowrap", fontFamily: EN, fontWeight: 900, fontSize: size, letterSpacing: `${tracking}em`, color: COLOR[tone], opacity,
      transformOrigin: "50% 50%", transform: `scaleY(${scaleY})`, WebkitTextStroke: stroke ? `${strokeW}px ${COLOR[stroke]}` : undefined, paintOrder: "stroke fill" }}>
      {chars.map((ch, i) => {
        const t = letter?.(i, chars.length) ?? {};
        return <span key={i} style={{ display: "inline-block", whiteSpace: "pre", transformOrigin: "50% 80%", opacity: t.o ?? 1, transform: `translate(${t.x ?? 0}px, ${t.y ?? 0}px) rotate(${t.r ?? 0}deg) scale(${t.sx ?? 1}, ${t.sy ?? 1})` }}>{ch}</span>;
      })}
    </div>
  );
};
