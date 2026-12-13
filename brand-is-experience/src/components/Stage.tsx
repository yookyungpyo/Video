import React from "react";
import { Img, staticFile } from "remotion";
import { nat, part } from "../data";
import { CX, H, LIME_RGB, PY, SAFE, W, mix, rnd } from "../theme";

/** the camera: the picture is `w` px wide on the screen and its point (cx, cy) sits on the middle of the picture zone */
export type Cam = { w: number; cx: number; cy: number };
export const cam = (w: number, cx = 0.5, cy = 0.5): Cam => ({ w, cx, cy });
export const camMix = (a: Cam, b: Cam, t: number): Cam => ({ w: mix(a.w, b.w, t), cx: mix(a.cx, b.cx, t), cy: mix(a.cy, b.cy, t) });
/** the same camera, magnified by z around the point (fx, fy) of the picture */
export const zoomAt = (c: Cam, z: number, fx: number, fy: number): Cam => ({ w: c.w * z, cx: fx - (fx - c.cx) / z, cy: fy - (fy - c.cy) / z });
/** where a point of picture n (fractions) lands on the screen */
export const onScreen = (n: number, c: Cam, fx: number, fy: number, y = PY) => {
  const { w, h } = nat(n), k = c.w / w;
  return { x: CX + (fx - c.cx) * w * k, y: y + (fy - c.cy) * h * k, k };
};
/** everything that is picture stays inside the safe area */
export const SAFE_MASK = `linear-gradient(to bottom, transparent 0px, transparent ${SAFE.top}px, #000 ${SAFE.top + 50}px, #000 ${SAFE.bottom - 50}px, transparent ${SAFE.bottom}px)`;

/** A picture of the storyboard on the dark screen. It is wide and the screen is tall, so it is never stretched: it
 *  sits as a band in the middle, its upper and lower edge fading into the charcoal, and the camera moves over it.
 *  Children are laid out in the picture's own pixels, so everything on the stage moves with the camera. */
export const Stage: React.FC<{
  n: number; c: Cam; y?: number; dx?: number; dy?: number; opacity?: number; filter?: string; plate?: string; tilt?: string; fade?: [number, number]; children?: React.ReactNode;
}> = ({ n, c, y = PY, dx = 0, dy = 0, opacity = 1, filter, plate, tilt, fade = [16, 16], children }) => {
  const { w, h } = nat(n), k = c.w / w;
  const left = CX - c.cx * w * k + dx, top = y - c.cy * h * k + dy;
  const edge = (dir: string, a: number, b: number) => `linear-gradient(${dir}, transparent 0%, #000 ${a}%, #000 ${100 - b}%, transparent 100%)`;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity, WebkitMaskImage: SAFE_MASK, maskImage: SAFE_MASK, perspective: tilt ? 1700 : undefined, perspectiveOrigin: `50% ${y}px` }}>
      <div style={{ position: "absolute", left, top, width: w, height: h, transformOrigin: "0 0", transform: `scale(${k})` }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 50%", transform: tilt, filter }}>
          <div style={{ position: "absolute", inset: 0, WebkitMaskImage: edge("to bottom", fade[0], fade[1]), maskImage: edge("to bottom", fade[0], fade[1]) }}>
            <div style={{ position: "absolute", inset: 0, WebkitMaskImage: edge("to right", 3, 3), maskImage: edge("to right", 3, 3) }}>
              <Img src={staticFile(plate ?? `scenes/scene_${String(n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: w, height: h }} />
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/** a part of picture n, exactly where it was cut out; `origin` (fractions of the picture) is the point it grows around */
export const Layer: React.FC<{ n: number; name: string; opacity?: number; transform?: string; origin?: [number, number]; mask?: string; filter?: string }> = ({ n, name, opacity = 1, transform, origin, mask, filter }) => {
  const p = part(n, name), { w, h } = nat(n);
  if (opacity <= 0.002) return null;
  const o = origin ? `${((origin[0] - p.x) / p.w) * 100}% ${((origin[1] - p.y) / p.h) * 100}%` : "50% 50%";
  return <Img src={staticFile(p.file)} style={{ position: "absolute", left: p.x * w, top: p.y * h, width: p.w * w, height: p.h * h, opacity, transform, transformOrigin: o, WebkitMaskImage: mask, maskImage: mask, filter }} />;
};

/** soft light, anywhere (stage pixels or screen pixels) */
export const Glow: React.FC<{ x: number; y: number; r: number; a: number; colour?: string; blend?: React.CSSProperties["mixBlendMode"] }> = ({ x, y, r, a, colour = LIME_RGB, blend = "screen" }) =>
  a <= 0.003 || r <= 1 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(${colour},${Math.min(1, a)}) 0%, rgba(${colour},${Math.min(1, a) * 0.4}) 36%, rgba(${colour},0) 70%)`, mixBlendMode: blend }} />;

/** a thin ring of light that widens and fades */
export const Ring: React.FC<{ x: number; y: number; r: number; a: number; width?: number; colour?: string }> = ({ x, y, r, a, width = 4, colour = `rgb(${LIME_RGB})` }) =>
  a <= 0.003 || r <= 1 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", border: `${width}px solid ${colour}`, opacity: Math.min(1, a), boxSizing: "border-box", boxShadow: `0 0 ${width * 5}px rgba(${LIME_RGB},0.5), inset 0 0 ${width * 5}px rgba(${LIME_RGB},0.35)` }} />;

/** large soft discs of light, out of focus, drifting: the warm background of scene 6 continued above and below the picture */
export const Bokeh: React.FC<{ g: number; amount: number; n?: number }> = ({ g, amount, n = 16 }) =>
  amount <= 0.01 ? null : (
    <>
      {Array.from({ length: n }, (_, i) => {
        const r = 70 + 120 * rnd(i * 3 + 1), top = i % 2 === 0;
        const x = 1080 * rnd(i * 7 + 2) + Math.sin(g * 0.012 + i) * 40;
        const y = (top ? mix(360, 640, rnd(i * 5 + 3)) : mix(1180, 1600, rnd(i * 5 + 3))) + Math.cos(g * 0.01 + i * 2) * 22;
        const col = i % 3 === 0 ? "255,214,140" : i % 3 === 1 ? "212,240,90" : "255,244,200";
        return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(${col},${0.2 * amount}) 0%, rgba(${col},${0.16 * amount}) 55%, rgba(${col},0) 72%)`, mixBlendMode: "screen" }} />;
      })}
    </>
  );
