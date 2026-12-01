import React from "react";
import { Img, interpolate, staticFile } from "remotion";
import { IMAGES } from "../data";
import { MAX_H, PANEL_CY, W, clamp, easeSine } from "../theme";

// Camera inside the picture window: zoom (1 = the whole picture across the full width) and the point of the
// picture (0–1) at the window's centre.
export type Pose = { z: number; x: number; y: number };
export type Key = [number, Pose, ((t: number) => number)?];
export type Panel = { y: number; h: number };
/**
 * 2.5D: the main figures as a separate, soft-edged layer (scripts/make_plates.py) over a plate in which they are
 * filled in. The layer zooms a little more than the plate (k) and slides against a pan (kx), which reads as depth.
 */
export type Layers = { n: number; k?: number; kx?: number; filter?: string };
/** Everything that changes the picture besides the camera position. */
export type Look = {
  rot?: number;
  boost?: number; pivot?: [number, number];   // extra punch-in around a picture point
  blur?: number;                              // motion blur
  shiftX?: number; shiftY?: number;           // px
  light?: number;                             // brightness of the whole scene
  filter?: string;                            // grade of the whole picture
  bgFilter?: string;                          // grade of everything behind the figures
  layers?: Layers;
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

/** the window of a scene: as high as the whole picture at full width, but never higher than MAX_H */
export const panelOf = (n: number, h?: number): Panel => {
  const hh = Math.round(h ?? Math.min(MAX_H, W / IMAGES[n].aspect));
  return { y: Math.round(PANEL_CY - hh / 2), h: hh };
};

/** Picture placement inside the window (window-local px). The picture always covers the window. P: picture → px. */
export const place = (n: number, p: Pose, panel: Panel) => {
  const z = Math.max(1, (panel.h * IMAGES[n].aspect) / W, p.z);
  const [wi, hi] = [W * z, (W * z) / IMAGES[n].aspect];
  const ox = Math.min(0, Math.max(W - wi, W / 2 - p.x * wi));
  const oy = Math.min(0, Math.max(panel.h - hi, panel.h / 2 - p.y * hi));
  return { z, wi, hi, ox, oy, P: (x: number, y: number) => [ox + x * wi, oy + y * hi] as [number, number] };
};
export type Placement = ReturnType<typeof place>;

/**
 * One scene: the picture in its window, moved by a 2D camera. Nobody is redrawn or made to move; only the camera,
 * the light and (in three scenes) the separation of figures and background change.
 */
export const Stage: React.FC<{ n: number; pose: Pose; panel: Panel; alpha?: number; look?: Look }> = ({ n, pose, panel, alpha = 1, look = {} }) => {
  if (alpha <= 0.002) return null;
  const img = IMAGES[n];
  const p = place(n, pose, panel);
  const id = String(n).padStart(2, "0");
  const base = look.layers ? staticFile(`plates/scene_${id}_bg.jpg`) : staticFile(img.file);
  const [ex, ey] = p.P(look.pivot?.[0] ?? 0.5, look.pivot?.[1] ?? 0.5);
  let near: React.ReactNode = null;
  if (look.layers) {
    const c = look.layers;
    const q = c.k ? place(n, { ...pose, z: p.z * (1 + c.k * (p.z - 1)) }, panel) : p;
    const slide = c.kx ? -c.kx * (pose.x - 0.5) * p.wi : 0;
    near = <Img src={staticFile(`plates/scene_${id}_fg.png`)} style={{ position: "absolute", left: q.ox + slide, top: q.oy, width: q.wi, height: q.hi, maxWidth: "none", filter: c.filter }} />;
  }
  const outer = [look.filter, look.blur ? `blur(${look.blur.toFixed(2)}px)` : "", look.light !== undefined ? `brightness(${look.light.toFixed(3)})` : ""].filter(Boolean).join(" ") || undefined;
  const move = `translate(${(look.shiftX ?? 0).toFixed(2)}px, ${(look.shiftY ?? 0).toFixed(2)}px) rotate(${(look.rot ?? 0).toFixed(3)}deg) scale(${(look.boost ?? 1).toFixed(4)})`;
  // the window has no hard top or bottom edge: the picture melts into the background
  const edge = "linear-gradient(to bottom, transparent 0%, #000 7%, #000 90%, transparent 100%)";
  return (
    <div style={{ position: "absolute", left: 0, top: panel.y, width: W, height: panel.h, overflow: "hidden", opacity: alpha, WebkitMaskImage: edge, maskImage: edge }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: `${ex}px ${ey}px`, transform: move, filter: outer }}>
        <Img src={base} style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, maxWidth: "none", filter: look.bgFilter }} />
        {near}
        {look.overlay?.(p)}
      </div>
    </div>
  );
};
