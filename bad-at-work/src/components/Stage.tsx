import React from "react";
import { Img, staticFile } from "remotion";
import { Part, nat } from "../data";
import { CX, H, RED_RGB, PY, W, WIN, mix, rnd } from "../theme";

/** the camera: the picture is `w` px wide on the screen and its point (cx, cy) sits on the middle of the window */
export type Cam = { w: number; cx: number; cy: number };
export const cam = (w: number, cx = 0.5, cy = 0.5): Cam => ({ w, cx, cy });
export const camMix = (a: Cam, b: Cam, t: number): Cam => ({ w: mix(a.w, b.w, t), cx: mix(a.cx, b.cx, t), cy: mix(a.cy, b.cy, t) });
/** the same camera, magnified by z around the point (fx, fy) of the picture */
export const zoomAt = (c: Cam, z: number, fx: number, fy: number): Cam => ({ w: c.w * z, cx: fx - (fx - c.cx) / z, cy: fy - (fy - c.cy) / z });
/** where a point of picture n (fractions) lands on the screen */
export const onScreen = (n: number, c: Cam, fx: number, fy: number, y = PY) => { const { w, h } = nat(n), k = c.w / w; return { x: CX + (fx - c.cx) * w * k, y: y + (fy - c.cy) * h * k, k }; };
/** the window the picture is seen through: it never reaches into the top 350 px or the caption */
export const winMask = (win: [number, number] = WIN, soft: [number, number] = [44, 90]) =>
  `linear-gradient(to bottom, transparent 0px, transparent ${win[0]}px, #000 ${win[0] + soft[0]}px, #000 ${win[1] - soft[1]}px, transparent ${win[1]}px)`;

/** A picture of the storyboard, seen through the window. It is cropped around its subject and never stretched; the
 *  camera moves over it, and `tilt` turns the whole plane in space (degrees), so its near and far side move apart.
 *  Children are laid out in the picture's own pixels, so everything on the stage moves with the camera. */
export const Stage: React.FC<{
  n: number; c: Cam; y?: number; dx?: number; dy?: number; opacity?: number; filter?: string; plate?: string; tilt?: [number, number, number]; win?: [number, number]; blur?: number; imgMask?: string; children?: React.ReactNode;
}> = ({ n, c, y = PY, dx = 0, dy = 0, opacity = 1, filter, plate, tilt, win = WIN, blur = 0, imgMask, children }) => {
  const { w, h } = nat(n), k = c.w / w;
  const left = CX - c.cx * w * k + dx, top = y - c.cy * h * k + dy;
  const m = winMask(win);
  const t3 = tilt ? `perspective(${1900 / k}px) rotateX(${tilt[0]}deg) rotateY(${tilt[1]}deg) rotateZ(${tilt[2]}deg)` : undefined;
  const f = [filter, blur > 0.2 ? `blur(${blur / k}px)` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity, WebkitMaskImage: m, maskImage: m }}>
      <div style={{ position: "absolute", left, top, width: w, height: h, transformOrigin: "0 0", transform: `scale(${k})` }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${c.cx * 100}% ${c.cy * 100}%`, transform: t3, filter: f }}>
          <Img src={staticFile(plate ?? `scenes/scene_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, WebkitMaskImage: imgMask, maskImage: imgMask }} />
          {children}
        </div>
      </div>
    </div>
  );
};

/** a part of picture n, exactly where it was cut out; `origin` (fractions of the picture) is the point it grows around */
export const Layer: React.FC<{ n: number; p: Part; opacity?: number; transform?: string; origin?: [number, number]; mask?: string; filter?: string }> = ({ n, p, opacity = 1, transform, origin, mask, filter }) => {
  const { w, h } = nat(n);
  if (opacity <= 0.002) return null;
  const o = origin ? `${((origin[0] - p.x) / p.w) * 100}% ${((origin[1] - p.y) / p.h) * 100}%` : "50% 50%";
  return <Img src={staticFile(p.file)} style={{ position: "absolute", left: p.x * w, top: p.y * h, width: p.w * w, height: p.h * h, opacity, transform, transformOrigin: o, WebkitMaskImage: mask, maskImage: mask, filter }} />;
};

/** picture n once more, on top of itself, changed by a filter and let through by a mask (CSS, in % of the picture) */
export const Patch: React.FC<{ n: number; src?: string; mask?: string; filter?: string; opacity?: number; transform?: string; origin?: [number, number] }> = ({ n, src, mask, filter, opacity = 1, transform, origin = [0.5, 0.5] }) => {
  const { w, h } = nat(n);
  if (opacity <= 0.002) return null;
  return <Img src={staticFile(src ?? `scenes/scene_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, opacity, filter, transform, transformOrigin: `${origin[0] * 100}% ${origin[1] * 100}%`, WebkitMaskImage: mask, maskImage: mask }} />;
};

/** soft light, anywhere (stage pixels or screen pixels) */
export const Glow: React.FC<{ x: number; y: number; r: number; a: number; colour?: string; blend?: React.CSSProperties["mixBlendMode"] }> = ({ x, y, r, a, colour = RED_RGB, blend = "screen" }) =>
  a <= 0.003 || r <= 1 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(${colour},${Math.min(1, a)}) 0%, rgba(${colour},${Math.min(1, a) * 0.4}) 36%, rgba(${colour},0) 70%)`, mixBlendMode: blend }} />;

/** a darkness laid over the picture (stage pixels): `css` is any CSS background */
export const Shade: React.FC<{ css: string; opacity?: number; blend?: React.CSSProperties["mixBlendMode"] }> = ({ css, opacity = 1, blend }) =>
  opacity <= 0.003 ? null : <div style={{ position: "absolute", inset: 0, background: css, opacity, mixBlendMode: blend }} />;

/** Dust in the air in front of the picture: it drifts on its own, so the picture moves behind it (depth).
 *  t = the time it runs on . */
export const Dust: React.FC<{ t: number; amount: number; win?: [number, number]; n?: number }> = ({ t, amount, win = WIN, n = 26 }) => {
  if (amount <= 0.01) return null;
  const m = winMask(win), hh = win[1] - win[0];
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, WebkitMaskImage: m, maskImage: m }}>
      {Array.from({ length: n }, (_, i) => {
        const near = rnd(i * 3 + 1), r = 2 + 7 * near * near;
        const x = (((rnd(i * 7 + 2) * W + t * (0.5 + 1.6 * near) * (i % 2 ? 1 : -0.6)) % W) + W) % W;
        const y = win[0] + ((((rnd(i * 5 + 3) * hh - t * (0.25 + 0.9 * near)) % hh) + hh) % hh) + Math.sin(t * 0.03 + i) * 10;
        const a = (0.1 + 0.3 * rnd(i * 11 + 4)) * amount * (0.6 + 0.4 * Math.sin(t * 0.05 + i * 2.1));
        const col = i % 4 === 0 ? RED_RGB : "200,200,200";
        return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `rgba(${col},${a})`, filter: `blur(${1 + 3 * near}px)` }} />;
      })}
    </div>
  );
};
