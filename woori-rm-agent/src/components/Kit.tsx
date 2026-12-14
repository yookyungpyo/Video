import React from "react";
import { BLUE, LINE, MUTE, NAVY, NAVY_RGB, SHADOW, SHADOW_SOFT, SOFT, T, VIOLET, VIOLET_RGB, WHITE, easeExpo, hit, mix, ramp, spring } from "../theme";
import { Bars, Concept } from "./Space";
import type { Frame } from "./Ui";

export type CutProps = { f: number; g: number; d: number };

/** a member of staff who is not the RM (new graphic in the style of the supplied figures) */
export const Avatar: React.FC<{ x: number; y: number; size: number; label?: string; sub?: string; tone?: string; opacity?: number; scale?: number }> = ({ x, y, size, label, sub, tone = BLUE, opacity = 1, scale = 1 }) =>
  opacity <= 0.003 ? null : (
    <div style={{ position: "absolute", left: 0, top: 0, opacity }}>
      <div style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: "50%", background: WHITE, boxShadow: SHADOW, transform: `scale(${scale})`, overflow: "hidden", border: `3px solid ${WHITE}` }}>
        <svg viewBox="0 0 100 100" width={size} height={size}>
          <rect width="100" height="100" fill={SOFT} />
          <rect x="20" y="62" width="60" height="60" rx="24" fill={tone} />
          <circle cx="50" cy="42" r="19" fill="#F1DDCF" />
          <path d="M31 40 C31 24 69 24 69 40 C62 33 40 33 31 40Z" fill={NAVY} />
        </svg>
      </div>
      {label ? <div style={{ position: "absolute", left: x - 170, top: y + size / 2 + 14, width: 340, textAlign: "center", ...T(25, 700) }}>{label}{sub ? <div style={{ ...T(19, 500, MUTE), marginTop: 2 }}>{sub}</div> : null}</div> : null}
    </div>
  );

/** A concept screen: a card with a small header. It always carries the "개념 이미지" mark so it is not taken for a real screen of the bank. */
export const Panel: React.FC<{ x: number; y: number; w: number; h: number; title: string; opacity?: number; transform?: string; mark?: string | false; origin?: string; children?: React.ReactNode }> = ({ x, y, w, h, title, opacity = 1, transform, mark = "개념 이미지", origin, children }) =>
  opacity <= 0.003 ? null : (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 26, background: WHITE, border: "1.5px solid #DDEAF4", boxShadow: SHADOW, opacity, transform, transformOrigin: origin, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, right: 0, height: 64, background: SOFT, borderBottom: `1.5px solid ${LINE}` }} />
      <div style={{ position: "absolute", left: 28, top: 15, ...T(25, 700) }}>{title}</div>
      {mark ? <Concept x={w - 28 - mark.length * 17 - 30} y={15} text={mark} /> : null}
      {children}
    </div>
  );

/** a button of the new graphics; `press` 0–1 */
export const Btn: React.FC<{ x: number; y: number; w: number; h?: number; text: string; press?: number; tone?: "violet" | "navy" | "ghost"; opacity?: number; size?: number }> = ({ x, y, w, h = 60, text, press = 0, tone = "violet", opacity = 1, size = 25 }) =>
  opacity <= 0.003 ? null : <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: h / 2, background: tone === "violet" ? VIOLET : tone === "navy" ? NAVY : WHITE, border: tone === "ghost" ? `2px solid ${LINE}` : undefined, boxShadow: tone === "ghost" ? undefined : `0 10px 22px rgba(${tone === "violet" ? VIOLET_RGB : NAVY_RGB},${0.3 - 0.15 * press})`, display: "flex", alignItems: "center", justifyContent: "center", opacity, transform: `scale(${1 - 0.06 * press})`, ...T(size, 700, tone === "ghost" ? NAVY : WHITE) }}>{text}</div>;

/** a sheet of paper (new graphic) */
export const Paper: React.FC<{ x: number; y: number; w: number; h: number; title?: string; rot?: number; opacity?: number; scale?: number; lines?: number; f?: number; at?: number; accent?: string }> = ({ x, y, w, h, title, rot = 0, opacity = 1, scale = 1, lines = 5, f = 1e6, at = 0, accent = BLUE }) =>
  opacity <= 0.003 ? null : (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: 14, background: WHITE, border: "1.5px solid #DDEAF4", boxShadow: SHADOW_SOFT, opacity, transform: `rotate(${rot}deg) scale(${scale})` }}>
      <div style={{ position: "absolute", left: w * 0.1, top: h * 0.09, width: w * 0.36, height: Math.max(8, h * 0.045), borderRadius: 6, background: accent }} />
      {title ? <div style={{ position: "absolute", left: w * 0.1, top: h * 0.16, ...T(Math.max(15, w * 0.085), 700) }}>{title}</div> : null}
      <Bars x={w * 0.1} y={h * (title ? 0.36 : 0.24)} w={w * 0.8} n={lines} gap={(h * (title ? 0.52 : 0.64)) / lines} h={Math.max(6, h * 0.028)} f={f} at={at} />
    </div>
  );

/** beside a screen: how far down the page the camera is */
export const ScrollBar: React.FC<{ frame: Frame; p: number; span: number; opacity?: number }> = ({ frame, p, span, opacity = 1 }) =>
  opacity <= 0.003 ? null : (
    <div style={{ position: "absolute", left: frame.x + frame.w + 16, top: frame.y + 18, width: 7, height: frame.h - 36, borderRadius: 4, background: `rgba(${NAVY_RGB},0.10)`, opacity }}>
      <div style={{ position: "absolute", left: 0, top: (frame.h - 36) * (1 - span) * p, width: 7, height: (frame.h - 36) * span, borderRadius: 4, background: VIOLET }} />
    </div>
  );

/** a row with a label and a value that is not a figure: bars standing for text, a tick when it arrives */
export const Row: React.FC<{ x: number; y: number; w: number; label: string; f: number; at: number; value?: string; done?: boolean; tone?: string }> = ({ x, y, w, label, f, at, value, done = true, tone = VIOLET }) => {
  const v = ramp(f, at, at + 10, easeExpo);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: 58, borderRadius: 14, background: v > 0 ? `rgba(${VIOLET_RGB},${0.07 * v + 0.1 * hit(f, at, 14)})` : SOFT, border: `1.5px solid ${v > 0.5 ? `rgba(${VIOLET_RGB},0.35)` : LINE}` }}>
      <div style={{ position: "absolute", left: 18, top: 14, ...T(21, 600, MUTE) }}>{label}</div>
      {value ? <div style={{ position: "absolute", right: done ? 54 : 18, top: 12, opacity: v, transform: `translateX(${(1 - v) * -14}px)`, ...T(23, 700) }}>{value}</div> : <div style={{ position: "absolute", left: w * 0.42, top: 24, width: (w * 0.58 - (done ? 62 : 24)) * v, height: 10, borderRadius: 5, background: tone, opacity: 0.55 }} />}
      {done ? <svg width={26} height={26} viewBox="0 0 26 26" style={{ position: "absolute", right: 16, top: 16, opacity: v, transform: `scale(${mix(0.4, 1, Math.min(1.1, spring(f, at + 4)))})` }}><circle cx="13" cy="13" r="13" fill={tone} /><path d="M7 13.5 L11.3 17.5 L19 9.5" fill="none" stroke={WHITE} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}
    </div>
  );
};

/** a tick box that gets ticked at a frame */
export const Tick: React.FC<{ x: number; y: number; f: number; at: number; size?: number }> = ({ x, y, f, at, size = 34 }) => {
  const v = spring(f, at, 0.3, 1.2);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: 9, border: `2.5px solid ${v > 0 ? VIOLET : LINE}`, background: v > 0 ? VIOLET : WHITE, boxSizing: "border-box", transform: `scale(${1 + 0.18 * hit(f, at, 10)})` }}>
      <svg width={size - 5} height={size - 5} viewBox="0 0 26 26" style={{ opacity: Math.min(1, v * 2) }}><path d="M6 13.5 L11 18 L20 8.5" fill="none" stroke={WHITE} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, v)} /></svg>
    </div>
  );
};
