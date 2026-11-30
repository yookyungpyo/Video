import React from "react";
import { Img, interpolate, staticFile } from "remotion";
import { IMAGES } from "../data";
import { ORANGE, PANEL, clamp, easeSine, rand } from "../theme";

// Camera inside the picture window: zoom (1 = the whole picture across the full width) and the point of the
// picture (0–1) at the window's centre.
export type Pose = { z: number; x: number; y: number };
export type Key = [number, Pose, ((t: number) => number)?];
/**
 * A soft-edged part of the picture drawn again over it (ellipse in picture coords). It zooms a little more than
 * the rest (k), slides against a pan (kx), or rocks by a fraction of a degree about `origin` (rot) / hops (dy, px).
 */
export type Patch = { cx: number; cy: number; rx: number; ry: number; k?: number; kx?: number; filter?: string; cutout?: string; rot?: number; origin?: [number, number]; dy?: number };
/** Everything that changes the picture besides the camera position. */
export type Look = {
  rot?: number;                           // camera roll, degrees
  boost?: number; pivot?: [number, number];   // extra punch-in around a picture point
  blur?: number;                          // motion blur of a whip
  shiftX?: number; shiftY?: number;       // px
  shake?: [number, number];
  light?: number;                         // brightness of the whole scene
  filter?: string;                        // grade of the whole picture
  bgFilter?: string;                      // grade of everything except the patch
  patch?: Patch; patches?: Patch[];
  plate?: string;
  clip?: string;                          // CSS clip-path of the whole window (iris, wipe)
  squash?: [number, number];              // rubbery scale of the window (x, y)
  glitch?: number;                        // > 0: torn frame (the number seeds the tear)
  overlay?: (p: Placement) => React.ReactNode;   // light drawn over the picture, moves with the camera
};

/** Eases between camera keys (the easing of a segment is given on the key that ends it), holds outside them. */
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

/** Picture placement inside the window (window-local px). The picture always covers the window. P: picture → px. */
export const place = (n: number, p: Pose) => {
  const z = Math.max(1, (PANEL.h * IMAGES[n].aspect) / PANEL.w, p.z);
  const [wi, hi] = [PANEL.w * z, (PANEL.w * z) / IMAGES[n].aspect];
  const ox = Math.min(0, Math.max(PANEL.w - wi, PANEL.w / 2 - p.x * wi));
  const oy = Math.min(0, Math.max(PANEL.h - hi, PANEL.h / 2 - p.y * hi));
  return { z, wi, hi, ox, oy, P: (x: number, y: number) => [ox + x * wi, oy + y * hi] as [number, number] };
};
export type Placement = ReturnType<typeof place>;

/**
 * One scene: the drawing in its window, moved by a 2D camera. The drawing is one flat image — nobody is cut out,
 * redrawn or made to move; only the camera, the light and a soft-edged copy of the foreground change.
 */
export const Stage: React.FC<{ n: number; pose: Pose; alpha?: number; look?: Look }> = ({ n, pose, alpha = 1, look = {} }) => {
  if (alpha <= 0.002) return null;
  const img = IMAGES[n];
  const p = place(n, pose);
  const src = staticFile(img.file);
  const [ex, ey] = p.P(look.pivot?.[0] ?? 0.5, look.pivot?.[1] ?? 0.5);
  const near = [...(look.patch ? [look.patch] : []), ...(look.patches ?? [])].map((c, i) => {
    const q = c.k ? place(n, { ...pose, z: p.z * (1 + c.k * (p.z - 1)) }) : p;
    const m = `radial-gradient(ellipse ${c.rx * 100}% ${c.ry * 100}% at ${c.cx * 100}% ${c.cy * 100}%, #000 62%, transparent 100%)`;
    const slide = c.kx ? -c.kx * (pose.x - 0.5) * p.wi : 0;
    const o = c.origin ?? [c.cx, c.cy];
    return <Img key={i} src={src} style={{ position: "absolute", left: q.ox + slide, top: q.oy + (c.dy ?? 0), width: q.wi, height: q.hi, maxWidth: "none", WebkitMaskImage: m, maskImage: m, filter: c.filter,
      transformOrigin: `${o[0] * 100}% ${o[1] * 100}%`, transform: c.rot ? `rotate(${c.rot.toFixed(3)}deg)` : undefined }} />;
  });
  const outer = [look.filter, look.blur ? `blur(${look.blur.toFixed(2)}px)` : "", look.light !== undefined ? `brightness(${look.light.toFixed(3)})` : ""].filter(Boolean).join(" ") || undefined;
  const move = `translate(${((look.shiftX ?? 0) + (look.shake?.[0] ?? 0)).toFixed(2)}px, ${((look.shiftY ?? 0) + (look.shake?.[1] ?? 0)).toFixed(2)}px) rotate(${(look.rot ?? 0).toFixed(3)}deg) scale(${(look.boost ?? 1).toFixed(4)})`;
  const picture = (
    <>
      <Img src={look.plate ? staticFile(look.plate) : src} style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, maxWidth: "none", filter: look.bgFilter }} />
      {near}
      {look.overlay?.(p)}
    </>
  );
  // torn frame: the same picture in horizontal strips pushed sideways, plus an orange ghost
  let tear: React.ReactNode = null;
  if (look.glitch) {
    const s = look.glitch;
    const strips: React.ReactNode[] = [];
    let y = 0;
    for (let i = 0; y < 100; i++) {
      const h = 3 + rand(s * 3.3 + i) * 13;
      const dx = rand(s * 5.1 + i * 1.7) > 0.45 ? (rand(s * 9.7 + i) - 0.5) * 190 : 0;
      if (dx) strips.push(<div key={i} style={{ position: "absolute", inset: 0, clipPath: `inset(${y}% 0 ${Math.max(0, 100 - y - h)}% 0)`, transform: `translateX(${dx.toFixed(1)}px)` }}>{picture}</div>);
      y += h;
    }
    tear = (
      <>
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${((rand(s) - 0.5) * 60).toFixed(1)}px)`, mixBlendMode: "screen", opacity: 0.55 }}>
          {picture}
          <div style={{ position: "absolute", inset: 0, background: ORANGE, mixBlendMode: "multiply" }} />
        </div>
        {strips}
      </>
    );
  }
  return (
    <div style={{ position: "absolute", left: PANEL.x, top: PANEL.y, width: PANEL.w, height: PANEL.h, overflow: "hidden", opacity: alpha, clipPath: look.clip,
      transform: look.squash ? `scale(${look.squash[0].toFixed(4)}, ${look.squash[1].toFixed(4)})` : undefined }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: `${ex}px ${ey}px`, transform: move, filter: outer }}>
        {picture}
        {tear}
      </div>
    </div>
  );
};
