import React from "react";
import { Img, interpolate, staticFile } from "remotion";
import { IMAGES } from "../data";
import { MAX_H, PANEL_CY, W, clamp, easeSine } from "../theme";

// Camera inside the picture window: zoom (1 = the whole picture across the full width) and the point of the
// picture (0–1) at the window's centre.
export type Pose = { z: number; x: number; y: number };
export type Key = [number, Pose, ((t: number) => number)?];
export type Panel = { y: number; h: number };
/** Everything that changes the picture besides the camera position. */
export type Look = {
  boost?: number; pivot?: [number, number];   // extra punch-in around a picture point
  blur?: number;                              // motion blur
  shiftX?: number; shiftY?: number;           // px
  light?: number;                             // brightness of the whole scene
  filter?: string;                            // grade of the whole picture (also applied to the dark continuation)
  clip?: string;                              // clip-path of the window — mask transitions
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

/** zoom at which the picture of scene n exactly fills a window MAX_H high */
export const fill = (n: number) => (MAX_H * IMAGES[n].aspect) / W;
/**
 * The window of a scene for a camera pose: MAX_H high while the picture fills it; when the camera pulls back
 * further, the window closes with it — down to the height of the whole picture at full width.
 */
export const panelOf = (n: number, pose: Pose): Panel => {
  const h = Math.round(Math.min(MAX_H, (Math.max(1, pose.z) * W) / IMAGES[n].aspect));
  return { y: Math.round(PANEL_CY - h / 2), h };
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

// the window has no hard top or bottom edge: the picture melts into its dark continuation
const EDGE = "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.5) 5%, #000 11%, #000 84%, rgba(0,0,0,0.55) 93%, transparent 100%)";
const grade = (look: Look) => [look.filter, look.light !== undefined ? `brightness(${look.light.toFixed(3)})` : ""].filter(Boolean).join(" ");

/**
 * One scene: the picture in its window, moved by a 2D camera. Nobody is redrawn or made to move; only the camera
 * and the light change.
 */
export const Stage: React.FC<{ n: number; pose: Pose; panel: Panel; alpha?: number; look?: Look }> = ({ n, pose, panel, alpha = 1, look = {} }) => {
  if (alpha <= 0.002) return null;
  const p = place(n, pose, panel);
  const [ex, ey] = p.P(look.pivot?.[0] ?? 0.5, look.pivot?.[1] ?? 0.5);
  const outer = [grade(look), look.blur ? `blur(${look.blur.toFixed(2)}px)` : ""].filter(Boolean).join(" ") || undefined;
  const move = `translate(${(look.shiftX ?? 0).toFixed(2)}px, ${(look.shiftY ?? 0).toFixed(2)}px) scale(${(look.boost ?? 1).toFixed(4)})`;
  return (
    <div style={{ position: "absolute", left: 0, top: panel.y, width: W, height: panel.h, opacity: alpha, clipPath: look.clip }}>
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", WebkitMaskImage: EDGE, maskImage: EDGE }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${ex}px ${ey}px`, transform: move, filter: outer }}>
          <Img src={staticFile(IMAGES[n].file)} style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, maxWidth: "none" }} />
          {look.overlay?.(p)}
        </div>
      </div>
    </div>
  );
};

const dark = (hex: string, k: number) => {
  const v = [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k));
  return `rgb(${v[0]},${v[1]},${v[2]})`;
};
/**
 * The dark continuation above and below the window: the colours along the picture's own top and bottom edge
 * (16 columns, measured by scripts/split-storyboard.mjs), darkened and faded into the black of the room. It follows
 * the camera, so a light at the edge of the picture goes on above it and a dark corner stays dark.
 * A gradient of colours — not a blurred or stretched copy of the picture.
 */
export const Backdrop: React.FC<{ n: number; pose: Pose; panel: Panel; alpha?: number; look?: Look }> = ({ n, pose, panel, alpha = 1, look = {} }) => {
  if (alpha <= 0.002) return null;
  const img = IMAGES[n];
  const p = place(n, pose, panel);
  const UP = 330, DOWN = 430;
  const lapT = Math.round(panel.h * 0.12), lapB = Math.round(panel.h * 0.17);
  const row = (c: string[], k: number) => `linear-gradient(to right, ${c.map((x, i) => `${dark(x, k)} ${(((i + 0.5) / c.length) * 100).toFixed(2)}%`).join(", ")})`;
  const pT = (UP / (UP + lapT)) * 100, pB = (lapB / (lapB + DOWN)) * 100;
  const maskT = `linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.06) 30%, rgba(0,0,0,0.3) 62%, rgba(0,0,0,0.72) ${(pT * 0.9).toFixed(1)}%, #000 ${pT.toFixed(1)}%, #000 100%)`;
  const maskB = `linear-gradient(to bottom, #000 0%, #000 ${pB.toFixed(1)}%, rgba(0,0,0,0.5) ${(pB + (100 - pB) * 0.3).toFixed(1)}%, rgba(0,0,0,0.16) ${(pB + (100 - pB) * 0.62).toFixed(1)}%, transparent 100%)`;
  // away from the edge the columns run into each other (blur), so no stripes
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", opacity: alpha, filter: grade(look) || undefined, clipPath: look.clip }}>
      <div style={{ position: "absolute", left: 0, top: panel.y - UP, width: W, height: UP + lapT, overflow: "hidden", WebkitMaskImage: maskT, maskImage: maskT }}>
        <div style={{ position: "absolute", left: p.ox, top: 0, width: p.wi, height: "100%", background: row(img.topEdge, 0.48), filter: "blur(30px)" }} />
      </div>
      <div style={{ position: "absolute", left: 0, top: panel.y + panel.h - lapB, width: W, height: lapB + DOWN, overflow: "hidden", WebkitMaskImage: maskB, maskImage: maskB }}>
        <div style={{ position: "absolute", left: p.ox, top: 0, width: p.wi, height: "100%", background: row(img.bottomEdge, 0.42), filter: "blur(24px)" }} />
      </div>
    </div>
  );
};
