import React from "react";
import { Line, S, VOICE, local } from "../config";
import { EASE, EN, FPS, GRAY, H, KR, RED, SAFE, TX, W, WHITE, mix, ramp } from "../theme";

const COLOR = { white: WHITE, red: RED, gray: GRAY } as const;
const LEAD = 0.05;
type Piece = { t: string; em: boolean; w: number; first: boolean };
/** "{분리}한 것이다." → pieces; {…} = emphasised; w = number of the word a piece belongs to */
const parse = (text: string) => {
  const out: Piece[] = [];
  let em = false, w = 0, cur = "", first = true;
  const flush = () => { if (cur) { out.push({ t: cur, em, w, first }); first = false; cur = ""; } };
  for (const ch of [...text]) {
    if (ch === "{") { flush(); em = true; } else if (ch === "}") { flush(); em = false; } else if (ch === " ") { flush(); w++; first = true; } else cur += ch;
  }
  flush();
  return out;
};

/** One line of kinetic type.
 *  rise  — word by word, each word slides up out of a mask
 *  slam  — the line lands: large and soft to exact and sharp (scale impact)
 *  track — the letters close in from wide spacing (tracking)
 *  fade  — word by word, opacity only */
const TypeLine: React.FC<{ l: Line; t: number; align: "left" | "center"; x0: number; out: number; times?: number[] | null }> = ({ l: line, t, align: sceneAlign, x0, out, times }) => {
  // with a narration the line comes when its first word is spoken (a moment before: the eye is ahead of the ear)
  const l = times ? { ...line, at: times[0] - LEAD } : line;
  if (t < l.at - 0.04) return null;
  const align = l.align ?? sceneAlign, anim = l.anim ?? "rise", size = l.size, LH = Math.round((l.emSize ?? size) * 1.22);
  const en = l.font === "en";
  const gone = 1 - ramp(t, out - 0.13, out);
  const d = l.drift ? ramp(t, l.drift.t0, l.drift.t1, EASE.inOutSine) : 0;
  const th = l.then ? ramp(t, l.then.at, l.then.at + 0.22, EASE.expoOut) : 0;
  const v = anim === "slam" ? ramp(t, l.at, l.at + 0.3, EASE.expoOut) : anim === "track" ? ramp(t, l.at, l.at + 0.7, EASE.expoOut) : 1;
  const y = (l.then ? mix(l.y, l.then.y, th) : l.y) + (l.drift ? l.drift.dy * d : 0);
  const scale = (anim === "slam" ? mix(1.32, 1, v) : anim === "track" ? mix(0.94, 1, v) : 1) * (l.then ? mix(1, l.then.scale, th) : 1);
  const colour = l.then?.color && th > 0.5 ? COLOR[l.then.color] : COLOR[l.color ?? "white"];
  const base = l.track ?? (en ? 0.1 : -0.025);
  const spacing = anim === "track" ? mix(base + 0.32, base, v) : base;
  const left = align === "center" ? SAFE.left : l.x ?? x0, width = align === "center" ? SAFE.right - SAFE.left : SAFE.right - (l.x ?? x0);
  const opacity = gone * (anim === "slam" ? ramp(t, l.at, l.at + 0.1) : anim === "track" ? ramp(t, l.at, l.at + 0.3) : 1);
  return (
    <div style={{ position: "absolute", left: left + (l.drift ? l.drift.dx * d : 0), top: y - LH / 2, width, height: LH, lineHeight: `${LH}px`, textAlign: align, whiteSpace: "nowrap",
      fontFamily: en ? EN : KR, fontSize: size, fontWeight: l.weight ?? (en ? 900 : 800), letterSpacing: `${spacing}em`, paddingLeft: align === "center" ? `${spacing}em` : 0, boxSizing: "border-box", color: colour, opacity,
      transformOrigin: align === "center" ? "50% 50%" : "0% 50%", transform: `scale(${scale})`, filter: anim === "slam" && v < 0.98 ? `blur(${(1 - v) * 14}px)` : undefined,
      textShadow: "0 6px 34px rgba(0,0,0,0.6), 0 2px 6px rgba(0,0,0,0.55)" }}>
      {parse(l.text).map((p, k) => {
        const t0 = times ? (times[p.w] ?? times[times.length - 1]) - LEAD : l.at + p.w * (l.step ?? 0.14);
        const u = anim === "rise" ? ramp(t, t0, t0 + 0.32, EASE.expoOut) : anim === "fade" ? ramp(t, t0, t0 + 0.3) : 1;
        const style: React.CSSProperties = { display: "inline-block", marginLeft: p.first && k > 0 ? "0.26em" : 0, fontSize: p.em && l.emSize ? l.emSize : undefined, color: p.em && l.emColor ? COLOR[l.emColor] : undefined, fontWeight: p.em && l.emSize ? 900 : undefined, verticalAlign: "baseline" };
        return anim === "rise" ? (
          <span key={k} style={{ ...style, clipPath: "inset(-12% -6% -4% -6%)" }}><span style={{ display: "inline-block", transform: `translateY(${(1 - u) * 108}%)`, opacity: Math.min(1, u * 3) }}>{p.t}</span></span>
        ) : <span key={k} style={{ ...style, opacity: u }}>{p.t}</span>;
      })}
    </div>
  );
};

/** The captions of scene n, straight from src/config/timeline.json. Everything stays inside the Instagram-safe
 *  area: the layer is clipped to it, so not even an entrance animation can reach into the margins. */
export const Captions: React.FC<{ n: number; f: number; scrim?: boolean }> = ({ n, f, scrim = true }) => {
  const sc = S(n), c = sc.captions, t = local(n, f);
  if (t < 0 || t >= c.out + 0.02 || f >= Math.round(sc.to * FPS) + 3) return null;
  const s = c.scrim;
  const said = VOICE.scenes[String(n)];
  const first = s?.at ?? Math.min(...c.lines.map((l, i) => said?.[i]?.[0] ?? l.at));
  const so = s ? ramp(t, first - 0.1, first + 0.35) * (1 - ramp(t, c.out - 0.2, c.out)) * s.a : 0;
  return (
    <>
      {s && scrim && so > 0.003 ? <div style={{ position: "absolute", left: 0, top: s.y0, width: W, height: s.y1 - s.y0, opacity: so, background: "linear-gradient(to bottom, rgba(8,8,10,0) 0%, rgba(8,8,10,0.75) 22%, rgba(8,8,10,1) 50%, rgba(8,8,10,0.75) 78%, rgba(8,8,10,0) 100%)" }} /> : null}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, clipPath: `inset(${SAFE.top}px ${W - SAFE.right}px ${H - SAFE.bottom}px ${SAFE.left}px)` }}>
        {c.lines.map((l, i) => <TypeLine key={i} l={l} t={t} align={c.align} x0={c.x ?? SAFE.left} out={c.out} times={said?.[i]} />)}
      </div>
    </>
  );
};
export const TYPE_CENTRE = TX;
