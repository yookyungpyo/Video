import React from "react";
import { CAPTIONS, Cap, Line } from "../config/captions";
import { BLUE, INK, KR, SAFE, W, WHITE } from "../config/tokens";
import { inCubic, outExpo, seg, step } from "./motion";

/** Captions in Pretendard ExtraBold. Words rise out of their own mask; the four names of the matrix are tags that slam in
 *  outlined and fill with their field's colour the moment that field lights up. */
const ASC = 0.855;      // baseline of a line-height-1 box, in em

const Row: React.FC<{ c: Cap; l: Line; f: number; out: number; ink: string; key2: string }> = ({ c, l, f, out, ink, key2 }) => {
  const words = l.text.split(" ");
  const box: React.CSSProperties = c.align === "left"
    ? { position: "absolute", left: SAFE.left, top: l.y - l.size * ASC, display: "flex", alignItems: "baseline" }
    : { position: "absolute", left: 0, width: W, top: l.y - l.size * ASC, display: "flex", alignItems: "baseline", justifyContent: "center" };
  if (l.tag) {
    const slam = step(f, l.at, 2.6, 0.62), wipe = outExpo(seg(f, l.tag.on, l.tag.on + 7));
    if (f < l.at) return null;
    return (
      <div style={{ ...box, top: l.y - l.size * (ASC + 0.1), fontSize: l.size, lineHeight: 1, whiteSpace: "nowrap", letterSpacing: "-0.01em" }}>
        <div style={{ position: "relative", padding: "0.1em 0.3em 0.13em", marginLeft: 20, transform: `skewX(-9deg) scale(${1 + (c.align === "left" ? 0.18 : 0.1) * (1 - slam)})`, transformOrigin: c.align === "left" ? "0% 0%" : "50% 0%", opacity: seg(f, l.at, l.at + 2) * (1 - out) }}>
          <div style={{ position: "absolute", inset: 0, border: `5px solid ${wipe > 0.98 ? l.tag.color : l.tag.line ?? ink}`, boxSizing: "border-box" }} />
          <div style={{ position: "absolute", inset: 0, background: l.tag.color, clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }} />
          <span style={{ position: "relative", color: wipe > 0.45 ? l.tag.ink : ink }}>{l.text}</span>
        </div>
      </div>
    );
  }
  return (
    <div style={{ ...box, fontSize: l.size, lineHeight: 1, whiteSpace: "nowrap", letterSpacing: "-0.02em", color: ink }}>
      {words.map((word, wi) => {
        const at = l.late && wi >= l.late.from ? l.late.at + (wi - l.late.from) * 2.2 : l.at + wi * 2.2;
        const up = outExpo(seg(f, at, at + 10));
        const parts = word.split(/(\[[^\]]+\])/).filter(Boolean).map((t) => (t.startsWith("[") ? { t: t.slice(1, -1), k: true } : { t, k: false }));
        return (
          <span key={wi} style={{ display: "inline-block", overflow: "hidden", paddingTop: "0.16em", paddingBottom: "0.26em", paddingLeft: "0.04em", paddingRight: "0.04em", marginTop: "-0.16em", marginBottom: "-0.26em", marginLeft: "-0.04em", marginRight: wi < words.length - 1 ? "0.19em" : "-0.04em" }}>
            <span style={{ display: "inline-block", transform: `translateY(${(1 - up) * 130 + out * 130}%)`, opacity: up <= 0 || out >= 1 ? 0 : 1 }}>
              {parts.map((p, pi) => <span key={pi} style={{ color: p.k ? key2 : undefined }}>{p.t}</span>)}
            </span>
          </span>
        );
      })}
    </div>
  );
};

export const Captions: React.FC<{ frame: number; invert?: boolean }> = ({ frame: f, invert }) => (
  <div style={{ position: "absolute", inset: 0, fontFamily: KR, fontWeight: 800, fontKerning: "normal" }}>
    {CAPTIONS.map((c, ci) => {
      if (f < c.from || f >= c.to) return null;
      const out = c.keep ? 0 : inCubic(seg(f, c.to - 6, c.to));
      const ink = invert || c.white ? WHITE : INK, key2 = invert || c.white ? WHITE : BLUE;
      const u = c.underline, ud = u ? outExpo(seg(f, u.at, u.at + 10)) : 0;
      return (
        <React.Fragment key={ci}>
          {c.lines.map((l, li) => <Row key={li} c={c} l={l} f={f} out={out} ink={ink} key2={key2} />)}
          {u && ud > 0 ? (
            <svg width={W} height={60} viewBox={`0 0 ${W} 60`} style={{ position: "absolute", left: 0, top: u.y - 30, opacity: 1 - out }}>
              <path d={`M ${540 - u.w / 2} 36 Q ${540 - u.w / 6} 14 ${540 + u.w / 8} 24 T ${540 + u.w / 2} 20`} fill="none" stroke={invert ? WHITE : BLUE} strokeWidth={11} strokeLinecap="round" pathLength={1} strokeDasharray={`${ud} 2`} />
            </svg>
          ) : null}
        </React.Fragment>
      );
    })}
  </div>
);
