import React from "react";
import { Img, staticFile } from "remotion";
import { nat } from "../data";
import { BG_RGB, FOAM_RGB, CX, H, W, WIN_A, mix } from "../theme";

export type Win = [number, number];
/** the camera: the picture is `w` px wide on the screen and its point (cx, cy) sits on the middle of the window */
export type Cam = { w: number; cx: number; cy: number };
export const cam = (w: number, cx = 0.5, cy = 0.5): Cam => ({ w, cx, cy });
export const camMix = (a: Cam, b: Cam, t: number): Cam => ({ w: mix(a.w, b.w, t), cx: mix(a.cx, b.cx, t), cy: mix(a.cy, b.cy, t) });
export const mid = (win: Win) => (win[0] + win[1]) / 2;
/** Keeps the picture over the whole width of the screen (plus a margin for a shake or a tilt), and — where it is tall
 *  enough — over the whole height of the window: the camera cannot look past its edge. */
export const cover = (n: number, c: Cam, win: Win, m = 0): Cam => {
  const { w, h } = nat(n), ph = (c.w * h) / w, hx = Math.min(0.5, (CX + m) / c.w), hy = Math.min(0.5, ((win[1] - win[0]) / 2 + m) / ph);
  return { ...c, cx: Math.min(1 - hx, Math.max(hx, c.cx)), cy: Math.min(1 - hy, Math.max(hy, c.cy)) };
};
/** where a point of picture n (fractions) lands on the screen */
export const onScreen = (n: number, c: Cam, win: Win, fx: number, fy: number): [number, number] => { const { w, h } = nat(n), k = c.w / w; return [CX + (fx - c.cx) * w * k, mid(win) + (fy - c.cy) * h * k]; };
/** the window: its upper and lower edge are soft, so the picture runs out into the background */
export const winMask = (win: Win, soft: [number, number] = [64, 80]) =>
  `linear-gradient(to bottom, transparent 0px, transparent ${win[0]}px, #000 ${win[0] + soft[0]}px, #000 ${win[1] - soft[1]}px, transparent ${win[1]}px)`;

/** how a margin runs out: an eased fall, so the end of the gradient cannot be seen as a line */
const EASE = [1, 0.9, 0.72, 0.5, 0.3, 0.15, 0.06, 0.015, 0];

/** The background behind a picture: the colour of the picture's upper edge above it and of its lower edge below it,
 *  running out into charcoal — the margins continue the picture instead of framing it. */
export const Backing: React.FC<{ n: number; c: Cam; win?: Win; opacity?: number; strength?: number }> = ({ n, c, win = WIN_A, opacity = 1, strength = 0.8 }) => {
  const { w, h, top, bottom } = nat(n), k = c.w / w, y = mid(win), t = Math.max(win[0], y - c.cy * h * k), b = Math.min(win[1], y + (1 - c.cy) * h * k);
  const col = (v: number[], a: number) => `rgba(${v[0]},${v[1]},${v[2]},${a * strength})`;
  return opacity <= 0.003 ? null : (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity }}>
      <div style={{ position: "absolute", left: 0, top: t - 360, width: W, height: 500, background: `linear-gradient(to top, ${EASE.map((a, i) => `${col(top, a)} ${28 + i * 9}%`).join(", ")})` }} />
      <div style={{ position: "absolute", left: 0, top: b - 150, width: W, height: 470, background: `linear-gradient(to bottom, ${EASE.map((a, i) => `${col(bottom, a)} ${32 + i * 8.5}%`).join(", ")})` }} />
    </div>
  );
};

/** A picture of the storyboard, seen through the window. It is cropped around its subject and never stretched; the
 *  camera moves over it, and `tilt` turns the whole plane in space (degrees), so its near and far side move apart.
 *  Children are laid out in the picture's own pixels, so everything on the stage moves with the camera. */
export const Stage: React.FC<{
  n: number; c: Cam; win?: Win; dx?: number; dy?: number; opacity?: number; filter?: string; tilt?: [number, number, number]; scale?: number; origin?: [number, number]; soft?: number; children?: React.ReactNode;
}> = ({ n, c, win = WIN_A, dx = 0, dy = 0, opacity = 1, filter, tilt, scale = 1, origin, soft = 0, children }) => {
  if (opacity <= 0.003) return null;
  const { w, h } = nat(n), k = c.w / w, y = mid(win);
  const left = CX - c.cx * w * k + dx, top = y - c.cy * h * k + dy;
  const m = winMask([Math.max(win[0], top), Math.min(win[1], top + h * k)], [150, 150]);
  // soft (0–1): the picture is one scale of an endless zoom — it has no edge, it runs out into the scale around it.
  // 1 = a soft oval well inside the picture; towards 0 the oval opens until the whole picture is clear.
  const ring = soft > 0 ? `radial-gradient(ellipse ${50 + 25 * (1 - soft)}% ${41 + 20.5 * (1 - soft)}% at ${W / 2}px ${mid(win)}px, #000 ${45 + 55 * (1 - soft)}%, transparent 100%)` : undefined;
  const t3 = tilt ? `perspective(${1900 / k}px) rotateX(${tilt[0]}deg) rotateY(${tilt[1]}deg) rotateZ(${tilt[2]}deg)` : undefined;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity, WebkitMaskImage: m, maskImage: m }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: origin ? `${origin[0]}px ${origin[1]}px` : undefined, transform: scale !== 1 ? `scale(${scale})` : undefined, WebkitMaskImage: ring, maskImage: ring }}>
        <div style={{ position: "absolute", left, top, width: w, height: h, transformOrigin: "0 0", transform: `scale(${k})` }}>
          <div style={{ position: "absolute", inset: 0, transformOrigin: `${c.cx * 100}% ${c.cy * 100}%`, transform: t3, filter }}>
            <Img src={staticFile(`scenes/scene_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} />
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

/** picture n once more, on top of itself, let through by a mask (CSS, in % of the picture) — a part of it that pulses or lights up */
export const Patch: React.FC<{ n: number; mask?: string; filter?: string; opacity?: number; transform?: string; origin?: [number, number] }> = ({ n, mask, filter, opacity = 1, transform, origin = [0.5, 0.5] }) => {
  const { w, h } = nat(n);
  if (opacity <= 0.002) return null;
  return <Img src={staticFile(`scenes/scene_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, opacity, filter, transform, transformOrigin: `${origin[0] * 100}% ${origin[1] * 100}%`, WebkitMaskImage: mask, maskImage: mask }} />;
};

/** The water of picture n moves: the picture once more, pushed about by a slowly turning noise field (an SVG
 *  displacement), let through only where the water is. `mask` and `mask2` are intersected, so a region can be cut
 *  twice (a band of sea, minus the figure standing in it). amount = how far the water is pushed, in picture pixels. */
export const Water: React.FC<{ n: number; id: string; g: number; amount: number; mask: string; mask2?: string; freq?: [number, number]; speed?: number; filter?: string; opacity?: number }> = ({ n, id, g, amount, mask, mask2, freq = [0.006, 0.013], speed = 5, filter, opacity = 1 }) => {
  const { w, h } = nat(n);
  if (amount <= 0.2 || opacity <= 0.003) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, opacity, WebkitMaskImage: mask, maskImage: mask }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={id} x="-3%" y="-3%" width="106%" height="106%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency={`${freq[0]} ${freq[1]}`} numOctaves={2} seed={11} result="n" />
          <feColorMatrix in="n" type="hueRotate" values={String((g * speed) % 360)} result="m" />
          <feDisplacementMap in="SourceGraphic" in2="m" scale={amount} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <Img src={staticFile(`scenes/scene_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, filter: `url(#${id})${filter ? " " + filter : ""}`, WebkitMaskImage: mask2, maskImage: mask2 }} />
    </div>
  );
};

/** soft light, anywhere (stage pixels or screen pixels) */
export const Glow: React.FC<{ x: number; y: number; r: number; a: number; colour?: string; blend?: boolean }> = ({ x, y, r, a, colour = FOAM_RGB, blend = true }) =>
  a <= 0.003 || r <= 1 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", mixBlendMode: blend ? "screen" : undefined, background: `radial-gradient(circle, rgba(${colour},${Math.min(1, a)}) 0%, rgba(${colour},${Math.min(1, a) * 0.45}) 38%, rgba(${colour},0) 70%)` }} />;

/** the dark around what the picture is about: everything but a soft ellipse at (fx, fy) sinks into navy */
export const Shade: React.FC<{ fx: number; fy: number; rx?: number; ry?: number; a: number }> = ({ fx, fy, rx = 46, ry = 58, a }) =>
  a <= 0.003 ? null : <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse ${rx}% ${ry}% at ${fx * 100}% ${fy * 100}%, rgba(${BG_RGB},0) 0%, rgba(${BG_RGB},0) 42%, rgba(${BG_RGB},${0.86 * a}) 100%)` }} />;
