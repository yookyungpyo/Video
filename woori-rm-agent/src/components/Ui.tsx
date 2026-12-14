import React from "react";
import { Img, staticFile } from "remotion";
import sizes from "../data/assets.json";
import { KR, MUTE, NAVY, NAVY_RGB, SHADOW, T, VIOLET, VIOLET_RGB, WHITE, hit, mix, ramp, spring } from "../theme";

/** where a screen of the bank stands on the canvas */
export type Frame = { x: number; y: number; w: number; h: number };
/** the screen on the left, room for labels on the right */
export const FL: Frame = { x: 72, y: 112, w: 1344, h: 756 };
/** the screen in the middle */
export const FC: Frame = { x: 288, y: 112, w: 1344, h: 756 };
/** the camera on a screen: the image point (x, y) in its own pixels sits in the middle of the frame; z = 1 shows the full width */
export type Cam = number[];
const SIZE = sizes as unknown as Record<string, number[]>;
export const size = (name: string) => SIZE[name];

const place = (fr: Frame, name: string, cam: Cam) => {
  const [iw, ih] = SIZE[name], s = (cam[2] * fr.w) / iw;
  const tx = Math.min(0, Math.max(fr.w - iw * s, fr.w / 2 - cam[0] * s));
  const ty = ih * s <= fr.h ? (fr.h - ih * s) / 2 : Math.min(0, Math.max(fr.h - ih * s, fr.h / 2 - cam[1] * s));
  return { s, tx, ty };
};
/** where an image point of a screen lands on the canvas */
export const onCanvas = (fr: Frame, name: string, cam: Cam) => { const p = place(fr, name, cam); return (x: number, y: number): [number, number] => [fr.x + p.tx + x * p.s, fr.y + p.ty + y * p.s]; };

const Ctx = React.createContext(1);

/** An original screen of the bank, shown as it is: flat, in its own proportions, never redrawn. Only the camera moves
 *  (pan = scroll, z = zoom); `children` are laid out in the image's own pixels (highlights, masks, a second capture). */
export const Ui: React.FC<{ name: string; frame: Frame; cam: Cam; opacity?: number; transform?: string; radius?: number; children?: React.ReactNode; lift?: number }> = ({ name, frame, cam, opacity = 1, transform, radius = 22, children, lift = 1 }) => {
  if (opacity <= 0.003) return null;
  const [iw, ih] = SIZE[name], p = place(frame, name, cam);
  return (
    <div style={{ position: "absolute", left: frame.x, top: frame.y, width: frame.w, height: frame.h, opacity, transform, transformOrigin: "50% 50%" }}>
      <div style={{ position: "absolute", left: 18, top: 26, right: -18, bottom: -26, borderRadius: radius + 6, background: "rgba(255,255,255,0.45)", border: "1.5px solid rgba(255,255,255,0.9)", opacity: lift }} />
      <div style={{ position: "absolute", inset: 0, borderRadius: radius, boxShadow: SHADOW }} />
      <div style={{ position: "absolute", inset: 0, borderRadius: radius, overflow: "hidden", background: WHITE }}>
        <div style={{ position: "absolute", left: p.tx, top: p.ty, width: iw, height: ih, transformOrigin: "0 0", transform: `scale(${p.s})` }}>
          <Img src={staticFile(`ui/${name}.png`)} style={{ position: "absolute", left: 0, top: 0, width: iw, height: ih }} />
          <Ctx.Provider value={p.s}>{children}</Ctx.Provider>
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, borderRadius: radius, border: "1.5px solid rgba(255,255,255,0.9)", boxShadow: `inset 0 0 0 1px rgba(${NAVY_RGB},0.07)` }} />
    </div>
  );
};

/** another capture laid exactly over the first (same pixels): a later state of the same screen */
export const Shot: React.FC<{ name: string; opacity?: number; y?: number; clipTop?: number }> = ({ name, opacity = 1, y = 0, clipTop }) => {
  const [iw, ih] = SIZE[name];
  return opacity <= 0.003 ? null : <Img src={staticFile(`ui/${name}.png`)} style={{ position: "absolute", left: 0, top: y, width: iw, height: ih, opacity, clipPath: clipTop !== undefined ? `inset(${clipTop}px 0 0 0)` : undefined }} />;
};

/** The top of a page stays where it is while the rest scrolls under it: the first `h` pixels of the capture, held at the top of the frame (`top` = the image line at the frame's upper edge). */
export const Sticky: React.FC<{ name: string; h: number; top: number }> = ({ name, h, top }) => {
  const s = React.useContext(Ctx);
  if (top <= 0.5) return null;
  const [iw, ih] = SIZE[name];
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: top + h, width: iw, height: 26 / s, background: `linear-gradient(180deg, rgba(${NAVY_RGB},${0.14 * Math.min(1, top / 60)}) 0%, rgba(${NAVY_RGB},0) 100%)` }} />
      <Img src={staticFile(`ui/${name}.png`)} style={{ position: "absolute", left: 0, top, width: iw, height: ih, clipPath: `inset(0 0 ${ih - h}px 0)` }} />
    </>
  );
};
/** the image line at the upper edge of the frame */
export const topOf = (fr: Frame, name: string, cam: Cam) => { const p = place(fr, name, cam); return -p.ty / p.s; };

/** A capture with a window open in it, over a capture without: the dimmed page fades in and the window itself grows out of its middle. r = the window in image pixels. */
export const Modal: React.FC<{ name: string; r: number[]; v: number; y?: number }> = ({ name, r, v, y = 0 }) => {
  if (v <= 0.003) return null;
  const [iw, ih] = SIZE[name], k = Math.min(1, v);
  return (
    <>
      <Img src={staticFile(`ui/${name}.png`)} style={{ position: "absolute", left: 0, top: y, width: iw, height: ih, opacity: ramp(v, 0, 0.6) }} />
      <Img src={staticFile(`ui/${name}.png`)} style={{ position: "absolute", left: 0, top: y, width: iw, height: ih, opacity: ramp(v, 0.1, 0.7), clipPath: `inset(${r[1]}px ${iw - r[2]}px ${ih - r[3]}px ${r[0]}px round 28px)`, transformOrigin: `${(r[0] + r[2]) / 2}px ${(r[1] + r[3]) / 2}px`, transform: `scale(${mix(0.9, 1, k)})` }} />
    </>
  );
};

/** a frame around something on the screen (image pixels); its line keeps the same weight at every zoom */
export const Hl: React.FC<{ r: number[]; v: number; pad?: number; pulse?: number; fill?: boolean }> = ({ r, v, pad = 14, pulse = 0, fill = true }) => {
  const s = React.useContext(Ctx);
  if (v <= 0.003) return null;
  const k = Math.min(1, v), lw = 3.5 / s;
  return <div style={{ position: "absolute", left: r[0] - pad, top: r[1] - pad, width: r[2] - r[0] + 2 * pad, height: r[3] - r[1] + 2 * pad, borderRadius: 16 / s, border: `${lw}px solid ${VIOLET}`, background: fill ? `rgba(${VIOLET_RGB},${0.05 + 0.05 * pulse})` : undefined, boxShadow: `0 0 0 ${(6 + 8 * pulse) / s}px rgba(${VIOLET_RGB},${0.16 * k}), 0 ${10 / s}px ${30 / s}px rgba(${VIOLET_RGB},0.22)`, opacity: k, transform: `scale(${mix(1.05, 1, k)})`, boxSizing: "border-box" }} />;
};

/** a veil over part of the screen (image pixels): what is under it is not shown yet */
export const Veil: React.FC<{ r: number[]; opacity: number; colour?: string; soft?: number }> = ({ r, opacity, colour = "#FFFFFF", soft = 0 }) =>
  opacity <= 0.003 ? null : <div style={{ position: "absolute", left: r[0], top: r[1], width: r[2] - r[0], height: r[3] - r[1], background: colour, opacity, filter: soft ? `blur(${soft}px)` : undefined }} />;

/** Text that is already in the capture appears as if typed: a cover in the colour of the field is pulled away to the right (p 0–1). */
export const Typing: React.FC<{ r: number[]; p: number; colour?: string; caret?: boolean; lines?: number }> = ({ r, p, colour = "#FFFFFF", caret = true, lines = 1 }) => {
  const s = React.useContext(Ctx);
  if (p >= 1) return null;
  const lh = (r[3] - r[1]) / lines, line = Math.min(lines - 1, Math.floor(p * lines)), q = p * lines - line, x = mix(r[0], r[2], q);
  return (
    <>
      {Array.from({ length: lines }, (_, i) => i < line ? null : <div key={i} style={{ position: "absolute", left: i === line ? x : r[0], top: r[1] + i * lh, width: i === line ? r[2] - x : r[2] - r[0], height: lh + 1, background: colour }} />)}
      {caret ? <div style={{ position: "absolute", left: x + 2 / s, top: r[1] + line * lh + lh * 0.16, width: 3 / s, height: lh * 0.68, background: NAVY }} /> : null}
    </>
  );
};

/** A label outside the screen that explains something on it: a dot on the spot (p, canvas px), a line, a card at (x, y). */
export const Callout: React.FC<{ p: number[]; x: number; y: number; text: string; sub?: string; v: number; w?: number; tone?: "violet" | "navy" }> = ({ p, x, y, text, sub, v, w = 380, tone = "violet" }) => {
  if (v <= 0.003) return null;
  const k = Math.min(1, v), col = tone === "violet" ? VIOLET : NAVY, cy = y + (sub ? 50 : 36), left = x > p[0];
  const ax = left ? x : x + w, mx = mix(p[0], ax, 0.5), line = ramp(v, 0, 0.7);
  return (
    <>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        <path d={`M${p[0]} ${p[1]} C${mx} ${p[1]} ${mx} ${cy} ${ax} ${cy}`} fill="none" stroke={col} strokeWidth={2.5} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - line} opacity={0.75} />
        <circle cx={p[0]} cy={p[1]} r={7 + 9 * (1 - k)} fill={col} opacity={0.2} />
        <circle cx={p[0]} cy={p[1]} r={5.5} fill={col} stroke={WHITE} strokeWidth={2.5} />
      </svg>
      <div style={{ position: "absolute", left: x, top: y, width: w, boxSizing: "border-box", padding: sub ? "16px 22px 16px 26px" : "18px 22px 18px 26px", borderRadius: 18, background: WHITE, boxShadow: SHADOW, opacity: ramp(v, 0.35, 1), transform: `translateX(${(1 - ramp(v, 0.35, 1)) * (left ? 24 : -24)}px)`, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 7, background: col }} />
        <div style={{ ...T(27, 700), whiteSpace: "normal", lineHeight: 1.3 }}>{text}</div>
        {sub ? <div style={{ ...T(20, 500, MUTE), whiteSpace: "normal", marginTop: 4, lineHeight: 1.35 }}>{sub}</div> : null}
      </div>
    </>
  );
};

/** the cursor: an arrow outside the screens, on top of everything; `clicks` = the frames it presses */
export const Cursor: React.FC<{ p: number[]; f: number; clicks?: number[]; opacity?: number }> = ({ p, f, clicks = [], opacity = 1 }) => {
  if (opacity <= 0.003) return null;
  const press = clicks.reduce((a, c) => a + hit(f, c - 2, 7), 0);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity }}>
      {clicks.map((c, i) => { const k = ramp(f, c, c + 16); return k <= 0 || k >= 1 ? null : <div key={i} style={{ position: "absolute", left: p[0] - 40 * k - 6, top: p[1] - 40 * k - 6, width: 80 * k + 12, height: 80 * k + 12, borderRadius: "50%", border: `3px solid ${VIOLET}`, opacity: 1 - k, boxSizing: "border-box" }} />; })}
      <svg width={44} height={52} viewBox="0 0 22 26" style={{ position: "absolute", left: p[0] - 4, top: p[1] - 3, transform: `scale(${1 - 0.14 * Math.min(1, press)})`, transformOrigin: "4px 3px", filter: `drop-shadow(0 4px 6px rgba(${NAVY_RGB},0.35))` }}>
        <path d="M2 1.5 L2 20.5 L7.2 15.8 L10.6 23.6 L13.8 22.2 L10.4 14.6 L17.6 14.6 Z" fill={NAVY} stroke={WHITE} strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </div>
  );
};

/** the way of the cursor: [[frame, x, y], …] in canvas px → its place at frame f */
export const path = (f: number, keys: number[][]): number[] => {
  if (f <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i][0]) { const t = (f - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]), e = t * t * (3 - 2 * t); return [mix(keys[i - 1][1], keys[i][1], e), mix(keys[i - 1][2], keys[i][2], e) - Math.sin(Math.PI * e) * 18]; }
  }
  return keys[keys.length - 1].slice(1);
};
export { spring, KR };
