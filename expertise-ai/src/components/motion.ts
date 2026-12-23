import { Easing, interpolate, spring as rspring } from "remotion";
import { FPS } from "../config/designTokens";

const clampOpt = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const EASE = {
  linear: (t: number) => t,
  in: Easing.in(Easing.cubic),
  out: Easing.out(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
  expoIn: Easing.in(Easing.exp),
  expoOut: Easing.out(Easing.exp),
  back: Easing.out(Easing.back(1.8)),
  backIn: Easing.in(Easing.back(1.6)),
};
/** 0 → 1 between frames a and b */
export const ramp = (f: number, a: number, b: number, ease: (t: number) => number = EASE.linear) => interpolate(f, [a, b], [0, 1], { ...clampOpt, easing: ease });
/** a pulse: 1 at frame `at`, gone `len` frames later */
export const hit = (f: number, at: number, len: number) => (f >= at ? 1 - ramp(f, at, at + len, EASE.out) : 0);
/** 0 → 1 with overshoot and settle (elastic): for everything that pops */
export const pop = (f: number, at: number, bounce = 12, stiff = 180) => (f < at ? 0 : rspring({ frame: f - at, fps: FPS, config: { damping: bounce, stiffness: stiff, mass: 0.7 } }));
/** 0 → 1, firm, no overshoot */
export const settle = (f: number, at: number) => (f < at ? 0 : rspring({ frame: f - at, fps: FPS, config: { damping: 200, stiffness: 240, mass: 0.6 } }));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** a repeatable random number 0–1 for an integer */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** controlled camera shake: [dx, dy] for an amplitude in px — two slow sines, so the frame swings and comes back
 *  instead of jumping to a new place on every frame */
export const shake = (f: number, amp: number, seed = 0): [number, number] => (amp < 0.2 ? [0, 0] : [Math.sin(f * 1.45 + seed * 1.7) * amp, Math.cos(f * 1.9 + seed * 2.3) * amp * 0.7]);
/** squash & stretch on landing: [sx, sy] — wide and low at the impact, then a springy return */
export const squash = (f: number, at: number, amount = 0.14): [number, number] => {
  if (f < at) return [1, 1];
  const k = Math.exp(-(f - at) / 3.2) * Math.cos((f - at) * 0.9) * amount;
  return [1 + k, 1 - k];
};
/** falling under gravity from height h (px above the floor), landing at frame `land`, with one small bounce: y offset (≤ 0) */
export const drop = (f: number, land: number, h: number, fall = 9) => {
  if (f <= land - fall) return -h;
  if (f < land) { const k = (f - (land - fall)) / fall; return -h * (1 - k * k); }
  const b = f - land;
  return -Math.abs(Math.sin(b * 0.55)) * h * 0.06 * Math.exp(-b / 4);
};
