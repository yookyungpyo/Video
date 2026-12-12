import React from "react";
import { Img, staticFile } from "remotion";
import { nat, part } from "../data";
import { H, PCX, PIC, W, WINDOW, mix, rnd } from "../theme";

export type Cam = { s: number; cx: number; cy: number };
export const cam = (s: number, cx = 0.5, cy = 0.5): Cam => ({ s, cx, cy });
export const camMix = (a: Cam, b: Cam, t: number): Cam => ({ s: mix(a.s, b.s, t), cx: mix(a.cx, b.cx, t), cy: mix(a.cy, b.cy, t) });
/** the middle of the picture box on the screen */
export const boxCy = (n: number) => PIC.y + (PIC.w * nat(n).h) / nat(n).w / 2;
/** where a point of picture n (fractions) lands on the screen under a camera */
export const onScreen = (n: number, c: Cam, fx: number, fy: number) => {
  const { w, h } = nat(n);
  const k = (PIC.w / w) * c.s;
  return { x: PCX + (fx - c.cx) * w * k, y: boxCy(n) + (fy - c.cy) * h * k, k };
};
/** the camera centre that puts point (fx, fy) of picture n on the screen point (x, y) */
export const aim = (n: number, s: number, fx: number, fy: number, x: number, y: number): Cam => {
  const { w, h } = nat(n);
  const k = (PIC.w / w) * s;
  return { s, cx: fx - (x - PCX) / (w * k), cy: fy - (y - boxCy(n)) / (h * k) };
};

/** A picture of the storyboard on the screen. The camera puts the point (cx, cy) of the picture in the middle of the
 *  picture box, magnified by s; s = 1 shows the whole picture. Children are laid out in the picture's own pixels, so
 *  everything on the stage moves with the camera. The picture is never stretched. */
export const Stage: React.FC<{
  n: number; c: Cam; dx?: number; dy?: number; opacity?: number; filter?: string; clip?: string; window?: string; plate?: string; soft?: boolean; children?: React.ReactNode;
}> = ({ n, c, dx = 0, dy = 0, opacity = 1, filter, clip, window, plate, soft = true, children }) => {
  const { w, h } = nat(n);
  const k = (PIC.w / w) * c.s;
  const left = PCX - c.cx * w * k + dx, top = boxCy(n) - c.cy * h * k + dy;
  const edge = (dir: string, a: number, b: number) => `linear-gradient(${dir}, transparent 0%, #000 ${a}%, #000 ${100 - b}%, transparent 100%)`;
  const sides = soft ? edge("to right", 9, 9) : undefined, ends = soft ? edge("to bottom", 7, 5) : undefined;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity, clipPath: window, WebkitMaskImage: WINDOW, maskImage: WINDOW }}>
      <div style={{ position: "absolute", left, top, width: w, height: h, transformOrigin: "0 0", transform: `scale(${k})`, filter, clipPath: clip }}>
        <div style={{ position: "absolute", inset: 0, WebkitMaskImage: sides, maskImage: sides }}>
          <div style={{ position: "absolute", inset: 0, WebkitMaskImage: ends, maskImage: ends }}>
            <Img src={staticFile(plate ?? `layers/plate_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} />
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

/** a part of picture n, exactly where it was cut out; `origin` (fractions of the picture) is the point it turns and grows around */
export const Layer: React.FC<{ n: number; name: string; opacity?: number; transform?: string; origin?: [number, number]; filter?: string; clip?: string }> = ({ n, name, opacity = 1, transform, origin, filter, clip }) => {
  const p = part(n, name), { w, h } = nat(n);
  if (opacity <= 0.002) return null;
  const o = origin ? `${((origin[0] - p.x) / p.w) * 100}% ${((origin[1] - p.y) / p.h) * 100}%` : "50% 50%";
  return <Img src={staticFile(p.file)} style={{ position: "absolute", left: p.x * w, top: p.y * h, width: p.w * w, height: p.h * h, opacity, transform, transformOrigin: o, filter, clipPath: clip }} />;
};

/** soft light, anywhere (stage pixels or screen pixels) */
export const Glow: React.FC<{ x: number; y: number; r: number; a: number; colour?: string; blend?: React.CSSProperties["mixBlendMode"] }> = ({ x, y, r, a, colour = "240,250,40", blend }) =>
  a <= 0.003 || r <= 1 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(${colour},${a}) 0%, rgba(${colour},${a * 0.45}) 38%, rgba(${colour},0) 70%)`, mixBlendMode: blend }} />;

/** a ring of energy that widens and thins out */
export const Ring: React.FC<{ x: number; y: number; r: number; a: number; width?: number; colour?: string }> = ({ x, y, r, a, width = 10, colour = "#E4EE00" }) =>
  a <= 0.003 || r <= 1 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", border: `${width}px solid ${colour}`, opacity: a, boxSizing: "border-box" }} />;

/** one spark: a small lime drop */
export const Drop: React.FC<{ x: number; y: number; size: number; a: number; rot?: number; colour?: string }> = ({ x, y, size, a, rot = 0, colour = "#E9F21A" }) =>
  a <= 0.01 ? null : <div style={{ position: "absolute", left: x - size / 2, top: y - size, width: size, height: size * 1.9, borderRadius: "50% 50% 50% 50% / 68% 68% 32% 32%", background: colour, opacity: a, transform: `rotate(${rot}deg)` }} />;

/** sparks that rise from a point and fade — amount 0–1 decides how many and how high */
export const Sparks: React.FC<{ x: number; y: number; f: number; amount: number; spread: number; rise: number; size?: number; seed?: number; n?: number; colour?: string }> = ({ x, y, f, amount, spread, rise, size = 16, seed = 0, n = 9, colour }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      if (i / n >= amount) return null;
      const per = 24 + rnd(i * 7 + seed) * 20, u = (((f + rnd(i * 3 + seed + 5) * per) % per) + per) % per / per;
      const px = x + (rnd(i * 11 + seed + 1) - 0.5) * spread + Math.sin(u * 5 + i) * spread * 0.08;
      return <Drop key={i} x={px} y={y - rise * (0.2 + 0.8 * u) * (0.6 + 0.4 * rnd(i + seed + 9))} size={size * (0.6 + 0.7 * rnd(i * 5 + seed + 2)) * (1 - 0.45 * u)} a={Math.pow(Math.sin(Math.PI * u), 0.7) * Math.min(1, amount * 1.4)} rot={(rnd(i + seed) - 0.5) * 30} colour={colour} />;
    })}
  </>
);

/** particles thrown out from a point at frame `at` */
export const Burst: React.FC<{ x: number; y: number; f: number; at: number; reach: number; n?: number; size?: number; len?: number; seed?: number; colour?: string; up?: number }> = ({ x, y, f, at, reach, n = 14, size = 16, len = 18, seed = 0, colour = "#E9F21A", up = 0.3 }) => {
  const u = (f - at) / len;
  if (u < 0 || u > 1) return null;
  const e = 1 - Math.pow(1 - u, 3);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const ang = (i / n) * Math.PI * 2 + rnd(i + seed) * 0.6, d = reach * (0.45 + 0.55 * rnd(i * 3 + seed + 1)) * e;
        const s = size * (0.6 + 0.8 * rnd(i * 5 + seed + 2)) * (1 - 0.6 * u);
        return <div key={i} style={{ position: "absolute", left: x + Math.cos(ang) * d - s / 2, top: y + Math.sin(ang) * d - up * reach * e - s / 2, width: s, height: s, borderRadius: "50%", background: colour, opacity: 1 - u * u }} />;
      })}
    </>
  );
};

/** grey smoke that rises from a point and thins out — amount 0–1 */
export const Puffs: React.FC<{ x: number; y: number; f: number; amount: number; size: number; rise: number; drift?: number; n?: number; seed?: number; tone?: string }> = ({ x, y, f, amount, size, rise, drift = 0, n = 8, seed = 0, tone = "150,145,150" }) =>
  amount <= 0.01 ? null : (
    <>
      {Array.from({ length: n }, (_, i) => {
        const per = 46 + rnd(i * 7 + seed) * 34, u = (((f + rnd(i * 3 + seed + 4) * per) % per) + per) % per / per;
        const r = size * (0.45 + 0.9 * u) * (0.7 + 0.6 * rnd(i + seed + 2));
        const px = x + (rnd(i * 13 + seed) - 0.5) * size * 0.9 + drift * u + Math.sin(u * 4 + i * 2) * size * 0.25;
        const a = amount * 0.5 * Math.pow(Math.sin(Math.PI * u), 0.8);
        return <div key={i} style={{ position: "absolute", left: px - r, top: y - rise * u - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(${tone},${a}) 0%, rgba(${tone},${a * 0.6}) 40%, rgba(${tone},0) 70%)` }} />;
      })}
    </>
  );

/** The flame of picture n, alive. power 0 = out, 1 = as drawn, more = bigger. It grows from its foot, sways and
 *  flickers; its light on the stones follows; sparks rise from it. Nothing is redrawn — the cut-out flame is scaled. */
export const Fire: React.FC<{ n: number; f: number; power: number; light?: number; seed?: number; sparks?: number; grey?: number }> = ({ n, f, power, light, seed = 0, sparks, grey = 0 }) => {
  const p = part(n, "flame"), { w, h } = nat(n);
  const base = p.base as number[], fh = (base[1] - (p.top as number)) * h, fw = p.w * w * 0.6;
  const wob = Math.sin(f * 0.83 + seed) * 0.04 + Math.sin(f * 0.37 + seed * 1.7) * 0.035 + Math.sin(f * 1.9 + seed) * 0.015;
  const pw = Math.max(0, power);
  const sy = pw * (1 + wob * 1.3), sx = Math.pow(pw, 0.8) * (1 - wob * 0.7), skew = Math.sin(f * 0.47 + seed) * 2.4 + Math.sin(f * 1.13) * 1.1;
  const lg = Math.min(1, light ?? Math.pow(pw, 0.7));
  const bx = base[0] * w, by = base[1] * h;
  return (
    <>
      <Layer n={n} name="glow" opacity={lg * (0.94 + 0.06 * Math.sin(f * 0.9 + seed))} />
      <Glow x={bx} y={by - fh * 0.35 * pw} r={fh * (0.7 + 0.9 * pw)} a={Math.min(0.5, 0.26 * pw) * (0.9 + 0.1 * Math.sin(f * 0.7))} />
      <Layer n={n} name="flame" opacity={Math.min(1, pw * 6)} origin={[base[0], base[1]]} transform={`skewX(${skew}deg) scale(${sx}, ${sy})`} filter={grey > 0.01 ? `grayscale(${grey}) brightness(${1 - 0.25 * grey})` : undefined} />
      <Sparks x={bx} y={by - fh * 0.5 * pw} f={f} amount={Math.min(1, sparks ?? pw * 0.8)} spread={fw * (0.5 + 0.6 * pw)} rise={fh * (0.5 + 0.9 * pw)} size={h * 0.016} seed={seed + n} colour={grey > 0.5 ? "#B9B6B8" : undefined} />
    </>
  );
};

/** A flame on its own, anywhere on the screen (no picture under it): the foot stands on (x, y), `size` is its height in px at power 1. */
export const FreeFlame: React.FC<{ n: number; x: number; y: number; size: number; power: number; f: number; seed?: number; sparks?: number; shadow?: number }> = ({ n, x, y, size, power, f, seed = 0, sparks, shadow = 1 }) => {
  const p = part(n, "flame"), { w, h } = nat(n);
  const base = p.base as number[], fh = (base[1] - (p.top as number)) * h, k = size / fh;
  const pw = Math.max(0, power);
  if (pw <= 0.004) return null;
  const wob = Math.sin(f * 0.83 + seed) * 0.04 + Math.sin(f * 0.37 + seed * 1.7) * 0.035 + Math.sin(f * 1.9 + seed) * 0.015;
  const sy = pw * (1 + wob * 1.3), sx = Math.pow(pw, 0.85) * (1 - wob * 0.7), skew = Math.sin(f * 0.47 + seed) * 2.4 + Math.sin(f * 1.13) * 1.1;
  const pw_ = p.w * w * k, ph = p.h * h * k, ox = (base[0] - p.x) * w * k, oy = (base[1] - p.y) * h * k;
  return (
    <>
      <div style={{ position: "absolute", left: x - size * 0.42 * pw, top: y - size * 0.05 * pw, width: size * 0.84 * pw, height: size * 0.13 * pw, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(120,112,116,0.26) 0%, rgba(120,112,116,0) 70%)", opacity: shadow }} />
      <Glow x={x} y={y - size * 0.4 * pw} r={size * (0.35 + 1.05 * pw)} a={Math.min(0.62, 0.2 + 0.38 * pw) * (0.92 + 0.08 * Math.sin(f * 0.7 + seed))} />
      <Glow x={x} y={y - size * 0.1 * pw} r={size * 0.5 * pw} a={0.55} colour="255,255,225" />
      <Img src={staticFile(p.file)} style={{ position: "absolute", left: x - ox, top: y - oy, width: pw_, height: ph, transformOrigin: `${ox}px ${oy}px`, transform: `skewX(${skew}deg) scale(${sx}, ${sy})`, opacity: Math.min(1, pw * 8) }} />
      <Sparks x={x} y={y - size * 0.5 * pw} f={f} amount={Math.min(1, sparks ?? pw * 0.8)} spread={size * (0.3 + 0.5 * pw)} rise={size * (0.5 + 0.9 * pw)} size={Math.max(9, size * 0.05)} seed={seed + 3} />
    </>
  );
};
