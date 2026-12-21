import { Key, S, SIZE, local } from "../config";
import { EASE, H, W, clamp, mix } from "../theme";

/** where the camera is: zoom, the point of the picture in the middle of the screen, and what it does to the layers */
export type Cam = { z: number; x: number; y: number; ox: number; oy: number; bg: number; fg: number; rx: number; sx: number; sy: number };

/** the camera at `t` seconds: between two keys it moves with the ease of the key it is arriving at; zoom is eased as a
 *  ratio (so a long zoom has an even speed). A key with `cut` is jumped to. */
export const camAt = (keys: Key[], t: number): Cam => {
  let i = 0;
  for (let k = 0; k < keys.length; k++) if (keys[k].t <= t) i = k;
  const a = keys[i], b = keys[Math.min(keys.length - 1, i + 1)];
  const hold = b === a || b.cut || t <= a.t || b.t <= a.t;
  const e = hold ? 0 : (EASE[b.ease ?? "inOut"] ?? EASE.inOut)(clamp((t - a.t) / (b.t - a.t), 0, 1));
  const v = (p: "x" | "y" | "ox" | "oy" | "bg" | "fg" | "rx") => mix(a[p] ?? 0, hold ? a[p] ?? 0 : b[p] ?? 0, e);
  return { z: hold ? a.z : Math.exp(mix(Math.log(a.z), Math.log(b.z), e)), x: v("x"), y: v("y"), ox: v("ox"), oy: v("oy"), bg: v("bg"), fg: v("fg"), rx: v("rx"), sx: 0, sy: 0 };
};
/** the camera of scene n at frame f (from src/config/timeline.json) */
export const camOf = (n: number, f: number) => camAt(S(n).camera, local(n, f));

/** how the picture of scene n sits on the screen for a camera: scale, and the clamped centre — the camera can never look
 *  past the edge of the picture (`margin` px are kept in reserve for shake and layer shifts) */
export const geom = (n: number, c: Cam, margin = 0) => {
  const { w, h } = SIZE[String(n)];
  const k = Math.max(W / w, H / h) * c.z;
  const hw = Math.min(0.5, (W / 2 + margin) / (w * k)), hh = Math.min(0.5, (H / 2 + margin) / (h * k));
  const x = clamp(c.x, hw, 1 - hw), y = clamp(c.y, hh, 1 - hh);
  return { w, h, k, x, y, left: W / 2 - x * w * k + c.sx, top: H / 2 - y * h * k + c.sy };
};
/** a point of the picture (fractions) → screen px */
export const toScreen = (n: number, c: Cam, fx: number, fy: number, margin = 0): [number, number] => {
  const g = geom(n, c, margin);
  return [g.left + fx * g.w * g.k, g.top + fy * g.h * g.k];
};
/** camera speed on screen between two frames: [px sideways, px up/down, zoom ratio] */
export const speed = (n: number, a: Cam, b: Cam, margin = 0): [number, number, number] => {
  const ga = geom(n, a, margin), gb = geom(n, b, margin);
  return [(gb.x - ga.x) * gb.w * gb.k, (gb.y - ga.y) * gb.h * gb.k, Math.log(gb.k / ga.k)];
};
