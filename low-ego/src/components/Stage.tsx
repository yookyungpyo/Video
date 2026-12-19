import React from "react";
import { Img, staticFile } from "remotion";
import { nat } from "../data";
import { BG_RGB, CX, H, LIME_RGB, PY, W, WIN, mix, rnd } from "../theme";

/** the camera: the picture is `w` px wide on the screen and its point (cx, cy) sits on the middle of the window */
export type Cam = { w: number; cx: number; cy: number };
export const cam = (w: number, cx = 0.5, cy = 0.5): Cam => ({ w, cx, cy });
export const camMix = (a: Cam, b: Cam, t: number): Cam => ({ w: mix(a.w, b.w, t), cx: mix(a.cx, b.cx, t), cy: mix(a.cy, b.cy, t) });
/** keeps the picture over the whole width of the screen (plus a margin for a shake or a tilt): the camera cannot look past its side */
export const cover = (c: Cam, m = 0): Cam => { const h = Math.min(0.5, (CX + m) / c.w); return { ...c, cx: Math.min(1 - h, Math.max(h, c.cx)) }; };
/** where a point of picture n (fractions) lands on the screen */
export const onScreen = (n: number, c: Cam, fx: number, fy: number, y = PY): [number, number] => { const { w, h } = nat(n), k = c.w / w; return [CX + (fx - c.cx) * w * k, y + (fy - c.cy) * h * k]; };
/** the window the picture is seen through: its upper and lower edge are soft, so the picture runs out into the background */
export const winMask = (win: [number, number] = WIN, soft: [number, number] = [70, 90]) =>
  `linear-gradient(to bottom, transparent 0px, transparent ${win[0]}px, #000 ${win[0] + soft[0]}px, #000 ${win[1] - soft[1]}px, transparent ${win[1]}px)`;

/** how a margin runs out: an eased fall, so the end of the gradient cannot be seen as a line */
const EASE = [1, 0.9, 0.72, 0.5, 0.3, 0.15, 0.06, 0.015, 0];

/** The background behind a picture: the colour of the picture's upper edge above it and of its lower edge below it,
 *  running out into warm white — the margins continue the picture instead of framing it. */
export const Backing: React.FC<{ n: number; c: Cam; y?: number; opacity?: number }> = ({ n, c, y = PY, opacity = 1 }) => {
  const { w, h, top, bottom } = nat(n), k = c.w / w, t = Math.max(WIN[0], y - c.cy * h * k), b = Math.min(WIN[1], y + (1 - c.cy) * h * k);
  // a dark edge (rock, grass) is not carried into the margin: only light colours continue the picture
  const light = (v: number[]) => Math.min(1, Math.max(0, ((v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11) - 150) / 50));
  const col = (v: number[], a: number) => `rgba(${v[0]},${v[1]},${v[2]},${a * light(v)})`;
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
  n: number; c: Cam; y?: number; dx?: number; dy?: number; opacity?: number; filter?: string; plate?: string; tilt?: [number, number, number]; win?: [number, number]; children?: React.ReactNode;
}> = ({ n, c, y = PY, dx = 0, dy = 0, opacity = 1, filter, plate, tilt, win = WIN, children }) => {
  if (opacity <= 0.003) return null;
  const { w, h } = nat(n), k = c.w / w;
  const left = CX - c.cx * w * k + dx, top = y - c.cy * h * k + dy;
  const m = winMask([Math.max(win[0], top), Math.min(win[1], top + h * k)]);   // the soft edges sit on the picture's own edges when it is smaller than the window
  const t3 = tilt ? `perspective(${1900 / k}px) rotateX(${tilt[0]}deg) rotateY(${tilt[1]}deg) rotateZ(${tilt[2]}deg)` : undefined;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity, WebkitMaskImage: m, maskImage: m }}>
      <div style={{ position: "absolute", left, top, width: w, height: h, transformOrigin: "0 0", transform: `scale(${k})` }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${c.cx * 100}% ${c.cy * 100}%`, transform: t3, filter }}>
          <Img src={staticFile(plate ?? `scenes/scene_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} />
          {children}
        </div>
      </div>
    </div>
  );
};

/** picture n once more, on top of itself, let through by a mask (CSS, in % of the picture) — a part of it that pulses or lights up */
export const Patch: React.FC<{ n: number; src?: string; mask?: string; filter?: string; opacity?: number; transform?: string; origin?: [number, number] }> = ({ n, src, mask, filter, opacity = 1, transform, origin = [0.5, 0.5] }) => {
  const { w, h } = nat(n);
  if (opacity <= 0.002) return null;
  return <Img src={staticFile(src ?? `scenes/scene_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, opacity, filter, transform, transformOrigin: `${origin[0] * 100}% ${origin[1] * 100}%`, WebkitMaskImage: mask, maskImage: mask }} />;
};

/** soft light, anywhere (stage pixels or screen pixels) */
export const Glow: React.FC<{ x: number; y: number; r: number; a: number; colour?: string }> = ({ x, y, r, a, colour = LIME_RGB }) =>
  a <= 0.003 || r <= 1 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(${colour},${Math.min(1, a)}) 0%, rgba(${colour},${Math.min(1, a) * 0.45}) 38%, rgba(${colour},0) 70%)` }} />;

/** Soft round shapes drifting in the margins, in front of the background: the room has air, and the picture moves behind them. */
export const Air: React.FC<{ t: number; amount?: number; n?: number }> = ({ t, amount = 1, n = 14 }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H }}>
    {Array.from({ length: n }, (_, i) => {
      const near = rnd(i * 3 + 1), r = 10 + 46 * near * near, band = [1170, 1480];
      const x = (((rnd(i * 7 + 2) * (W + 200) + t * (0.25 + 0.9 * near) * (i % 3 ? 1 : -0.7)) % (W + 200)) + W + 200) % (W + 200) - 100;
      const y = band[0] + rnd(i * 5 + 3) * (band[1] - band[0]) + Math.sin(t * 0.021 + i * 1.7) * 26;
      const a = (0.1 + 0.22 * rnd(i * 11 + 4)) * amount;
      return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: i % 3 === 0 ? `radial-gradient(circle at 35% 30%, rgba(255,255,255,${a * 2.4}) 0%, rgba(${LIME_RGB},${a * 1.5}) 45%, rgba(${LIME_RGB},${a * 0.5}) 100%)` : `radial-gradient(circle at 35% 30%, rgba(255,255,255,${a * 3}) 0%, rgba(225,225,220,${a * 1.6}) 60%, rgba(215,215,210,${a}) 100%)` }} />;
    })}
  </div>
);
