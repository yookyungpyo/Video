/** 1080 × 1920, 30 fps, 900 frames. Type stays inside SAFE (the brief's margins; at the top this repository's stricter
 *  Reels rule — nothing in the top 350 px — is applied to everything, not only to type). */
export const W = 1080, H = 1920, FPS = 30, TOTAL = 900;
export const SAFE = { left: 80, right: 930, top: 356, bottom: 1580 };
/** line weights on screen (px) */
export const INK_W = 4.2, BLUE_W = 11;
/** where each storyboard panel sits: panel pixel (x, y) → screen (ox + x·s, oy + y·s) */
export type Place = { s: number; ox: number; oy: number };
export const P: Record<string, Place> = {
  p01: { s: 3.0, ox: 15, oy: -50 }, p02: { s: 2.1, ox: 174, oy: 286 }, p03: { s: 2.9, ox: 41, oy: 15 }, p04: { s: 1.95, ox: 199, oy: 268 },
  p05: { s: 2.7, ox: 67, oy: 92 }, p06: { s: 1.95, ox: 193, oy: 362 }, p08: { s: 3.095, ox: 0, oy: 96 }, p09: { s: 3.0, ox: 14, oy: 28 },
};
export const at = (p: Place, x: number, y: number): [number, number] => [p.ox + x * p.s, p.oy + y * p.s];
export const tr = (p: Place) => `translate(${p.ox} ${p.oy}) scale(${p.s})`;
