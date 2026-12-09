// The picture side of the film. A picture sits in a full-width band ("plate") and melts, at its top and bottom, into
// the page — and the page has exactly the colours of the picture's own backdrop, so the scene simply continues.
// Inside the plate: a 2D camera, cut-out objects that can move (Sprite), and light.
import React from "react";
import { Img, interpolate, staticFile } from "remotion";
import { Cut, IMAGES } from "../data";
import { W, YELLOW, easeSine } from "../theme";

export type Pose = { z: number; x: number; y: number };        // zoom (1 = the picture just covers the plate), centre in 0–1 of the picture
export const P = (z: number, x: number, y: number): Pose => ({ z, x, y });
export type Key = [number, Pose, ((t: number) => number)?];
export type Box = { y: number; h: number };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** camera path: [frame, pose, easing into this key] */
export const track = (g: number, keys: Key[]): Pose => {
  if (g <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, a] = keys[i];
    const [f1, b, ease] = keys[i + 1];
    if (g <= f1) {
      const t = interpolate(g, [f0, f1], [0, 1], { ...clamp, easing: ease ?? easeSine });
      return { z: a.z + (b.z - a.z) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
  }
  return keys[keys.length - 1][1];
};
/** Picture placement inside a plate of w × h. The picture always covers the plate and is never stretched. */
export const place = (n: number, p: Pose, w: number, h: number) => {
  const a = IMAGES[n].aspect;
  const cover = Math.max(w, h * a);
  const wi = cover * Math.max(1, p.z), hi = wi / a;
  const ox = Math.min(0, Math.max(w - wi, w / 2 - p.x * wi));
  const oy = Math.min(0, Math.max(h - hi, h / 2 - p.y * hi));
  return { n, wi, hi, ox, oy, w, h, P: (x: number, y: number) => [ox + x * wi, oy + y * hi] as [number, number] };
};
export type Placement = ReturnType<typeof place>;

const fade = (top: number, bottom: number) => `linear-gradient(to bottom, transparent 0px, #000 ${top}px, #000 calc(100% - ${bottom}px), transparent 100%)`;

/** The plate. src = another file than the scene's picture (a plate without some objects). children get the placement. */
export const Plate: React.FC<{ n: number; box: Box; pose: Pose; src?: string; fadeTop?: number; fadeBottom?: number; dy?: number; children?: (p: Placement) => React.ReactNode }> =
  ({ n, box, pose, src, fadeTop = 56, fadeBottom = 110, dy = 0, children }) => {
    const p = place(n, pose, W, box.h);
    const m = fade(fadeTop, fadeBottom);
    return (
      <div style={{ position: "absolute", left: 0, top: box.y + dy, width: W, height: box.h, overflow: "hidden", WebkitMaskImage: m, maskImage: m }}>
        <Img src={staticFile(src ?? IMAGES[n].file)} style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, maxWidth: "none" }} />
        {children?.(p)}
      </div>
    );
  };

/** The scene's picture (or another file of the same size) again, on top — to show a part of it through a mask. */
export const Layer: React.FC<{ p: Placement; src?: string; mask?: string; alpha?: number }> = ({ p, src, mask, alpha = 1 }) =>
  alpha <= 0.004 ? null : <Img src={staticFile(src ?? IMAGES[p.n].file)} style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, maxWidth: "none", opacity: alpha, WebkitMaskImage: mask, maskImage: mask }} />;

/** A cut-out object at its place in the picture. dx, dy in 0–1 of the picture; origin in 0–1 of the object. */
export const Sprite: React.FC<{ p: Placement; cut: Cut; dx?: number; dy?: number; scale?: number; rot?: number; alpha?: number; origin?: [number, number] }> = ({ p, cut, dx = 0, dy = 0, scale = 1, rot = 0, alpha = 1, origin = [0.5, 0.5] }) => {
  if (alpha <= 0.004 || scale <= 0.004) return null;
  const [x, y] = p.P(cut.x + dx, cut.y + dy);
  return <Img src={staticFile(cut.file)} style={{ position: "absolute", left: x, top: y, width: cut.w * p.wi, height: cut.h * p.hi, maxWidth: "none", opacity: alpha, transformOrigin: `${origin[0] * 100}% ${origin[1] * 100}%`, transform: `rotate(${rot.toFixed(3)}deg) scale(${scale.toFixed(4)})` }} />;
};

/** a soft light at x, y (plate px). blend "screen" adds light, "soft-light" tints what is there. */
export const Glow: React.FC<{ x: number; y: number; r: number; color?: string; alpha?: number; squash?: number; blend?: React.CSSProperties["mixBlendMode"] }> = ({ x, y, r, color = YELLOW, alpha = 1, squash = 1, blend = "screen" }) =>
  alpha <= 0.004 ? null : <div style={{ position: "absolute", left: x - r, top: y - r * squash, width: 2 * r, height: 2 * r * squash, borderRadius: "50%", background: `radial-gradient(closest-side, ${color}, transparent)`, opacity: Math.min(1, alpha), mixBlendMode: blend }} />;
/** a thin ring */
export const Ring: React.FC<{ x: number; y: number; r: number; w?: number; color?: string; alpha?: number }> = ({ x, y, r, w = 4, color = "#000", alpha = 1 }) =>
  alpha <= 0.004 || r <= 0.5 ? null : <div style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", boxSizing: "border-box", border: `${w}px solid ${color}`, opacity: alpha }} />;
