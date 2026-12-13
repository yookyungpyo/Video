import React from "react";
import { Img, staticFile } from "remotion";
import { nat, part } from "../data";
import { CX, H, LIME_RGB, W, WIN, mix, rnd } from "../theme";

/** the camera: the picture is `w` px wide on the screen and its point (cx, cy) sits in the middle of the window */
export type Cam = { w: number; cx: number; cy: number };
export const cam = (w: number, cx = 0.5, cy = 0.5): Cam => ({ w, cx, cy });
export const camMix = (a: Cam, b: Cam, t: number): Cam => ({ w: mix(a.w, b.w, t), cx: mix(a.cx, b.cx, t), cy: mix(a.cy, b.cy, t) });
/** the same camera, magnified by z around the point (fx, fy) of the picture */
export const zoomAt = (c: Cam, z: number, fx: number, fy: number): Cam => ({ w: c.w * z, cx: fx - (fx - c.cx) / z, cy: fy - (fy - c.cy) / z });
type Win = { top: number; bottom: number };
/** where a point of picture n (fractions) lands on the screen */
export const onScreen = (n: number, c: Cam, fx: number, fy: number, win: Win = WIN) => {
  const { w, h } = nat(n), k = c.w / w;
  return { x: CX + (fx - c.cx) * w * k, y: (win.top + win.bottom) / 2 + (fy - c.cy) * h * k, k };
};
export const windowMask = (win: Win) => `linear-gradient(to bottom, transparent 0px, transparent ${win.top}px, #000 ${win.top + 46}px, #000 ${win.bottom - 40}px, transparent ${win.bottom}px)`;

/** A picture of the storyboard, seen through a window of the screen (nothing of it shows above y 356 or below the
 *  window). Children are laid out in the picture's own pixels, so everything on the stage moves with the camera.
 *  The picture is never stretched. */
export const Stage: React.FC<{ n: number; c: Cam; win?: Win; dx?: number; dy?: number; opacity?: number; filter?: string; plate?: string; children?: React.ReactNode }> = ({ n, c, win = WIN, dx = 0, dy = 0, opacity = 1, filter, plate, children }) => {
  const { w, h } = nat(n), k = c.w / w;
  const left = CX - c.cx * w * k + dx, top = (win.top + win.bottom) / 2 - c.cy * h * k + dy;
  const edge = (dir: string, a: number, b: number) => `linear-gradient(${dir}, transparent 0%, #000 ${a}%, #000 ${100 - b}%, transparent 100%)`;
  const m = windowMask(win);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity, WebkitMaskImage: m, maskImage: m }}>
      <div style={{ position: "absolute", left, top, width: w, height: h, transformOrigin: "0 0", transform: `scale(${k})`, filter }}>
        <div style={{ position: "absolute", inset: 0, WebkitMaskImage: edge("to right", 10, 10), maskImage: edge("to right", 10, 10) }}>
          <div style={{ position: "absolute", inset: 0, WebkitMaskImage: edge("to bottom", 6, 5), maskImage: edge("to bottom", 6, 5) }}>
            <Img src={staticFile(plate ?? `layers/plate_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} />
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

/** a part of picture n, exactly where it was cut out; `origin` (fractions of the picture) is the point it grows around */
export const Layer: React.FC<{ n: number; name: string; opacity?: number; transform?: string; origin?: [number, number]; mask?: string }> = ({ n, name, opacity = 1, transform, origin, mask }) => {
  const p = part(n, name), { w, h } = nat(n);
  if (opacity <= 0.002) return null;
  const o = origin ? `${((origin[0] - p.x) / p.w) * 100}% ${((origin[1] - p.y) / p.h) * 100}%` : "50% 50%";
  return <Img src={staticFile(p.file)} style={{ position: "absolute", left: p.x * w, top: p.y * h, width: p.w * w, height: p.h * h, opacity, transform, transformOrigin: o, WebkitMaskImage: mask, maskImage: mask }} />;
};

/** a round piece of picture n, laid over itself and magnified a little: a bubble that swells without being redrawn */
export const Swell: React.FC<{ n: number; x: number; y: number; r: number; k: number }> = ({ n, x, y, r, k }) => {
  const { w, h } = nat(n);
  if (Math.abs(k - 1) < 0.003) return null;
  const R = r * w * 1.12;
  return (
    <div style={{ position: "absolute", left: x * w - R, top: y * h - R, width: 2 * R, height: 2 * R, borderRadius: "50%", overflow: "hidden", transform: `scale(${k})`, WebkitMaskImage: "radial-gradient(circle, #000 0%, #000 84%, transparent 100%)", maskImage: "radial-gradient(circle, #000 0%, #000 84%, transparent 100%)" }}>
      <Img src={staticFile(`scenes/scene_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: -(x * w - R), top: -(y * h - R), width: w, height: h }} />
    </div>
  );
};

/** soft light, anywhere (stage pixels or screen pixels) */
export const Glow: React.FC<{ x: number; y: number; r: number; a: number; colour?: string; blend?: React.CSSProperties["mixBlendMode"] }> = ({ x, y, r, a, colour = "236,252,80", blend }) =>
  a <= 0.003 || r <= 1 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(${colour},${Math.min(1, a)}) 0%, rgba(${colour},${Math.min(1, a) * 0.45}) 38%, rgba(${colour},0) 70%)`, mixBlendMode: blend }} />;

/** a ring that widens and thins out */
export const Ring: React.FC<{ x: number; y: number; r: number; a: number; width?: number; colour?: string }> = ({ x, y, r, a, width = 10, colour = `rgb(${LIME_RGB})` }) =>
  a <= 0.003 || r <= 1 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", border: `${width}px solid ${colour}`, opacity: Math.min(1, a), boxSizing: "border-box" }} />;

/** particles thrown out from a point at frame `at` */
export const Burst: React.FC<{ x: number; y: number; g: number; at: number; reach: number; n?: number; size?: number; len?: number; seed?: number; colour?: string; up?: number }> = ({ x, y, g, at, reach, n = 14, size = 16, len = 18, seed = 0, colour = `rgb(${LIME_RGB})`, up = 0.2 }) => {
  const u = (g - at) / len;
  if (u < 0 || u > 1) return null;
  const e = 1 - Math.pow(1 - u, 3);
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const ang = (i / n) * Math.PI * 2 + rnd(i + seed) * 0.6, d = reach * (0.4 + 0.6 * rnd(i * 3 + seed + 1)) * e;
        const s = size * (0.5 + 0.9 * rnd(i * 5 + seed + 2)) * (1 - 0.6 * u);
        return <div key={i} style={{ position: "absolute", left: x + Math.cos(ang) * d - s / 2, top: y + Math.sin(ang) * d - up * reach * e - s / 2, width: s, height: s, borderRadius: "50%", background: colour, opacity: 1 - u * u }} />;
      })}
    </>
  );
};

/** small lights that drift upwards and fade — amount 0–1 */
export const Motes: React.FC<{ g: number; amount: number; x0: number; x1: number; y0: number; y1: number; n?: number; size?: number; seed?: number }> = ({ g, amount, x0, x1, y0, y1, n = 26, size = 12, seed = 0 }) =>
  amount <= 0.01 ? null : (
    <>
      {Array.from({ length: n }, (_, i) => {
        const per = 50 + rnd(i * 7 + seed) * 50, u = (((g + rnd(i * 3 + seed + 4) * per) % per) + per) % per / per;
        const s = size * (0.5 + rnd(i + seed + 2));
        return <div key={i} style={{ position: "absolute", left: mix(x0, x1, rnd(i * 13 + seed)) + Math.sin(u * 5 + i) * 18 - s / 2, top: mix(y1, y0, u) - s / 2, width: s, height: s, borderRadius: "50%", background: `rgba(${LIME_RGB},1)`, boxShadow: `0 0 ${s}px rgba(236,252,80,0.9)`, opacity: amount * Math.sin(Math.PI * u) * (0.5 + 0.5 * rnd(i + seed + 8)) }} />;
      })}
    </>
  );
