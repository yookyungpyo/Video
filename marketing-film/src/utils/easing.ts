export { clamp, mix, seg, outCubic, outExpo, inCubic, inOut, smooth, step, swell, ring, rnd } from "../components/motion";
export const inExpo = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, 10 * t - 10));
export const outQuart = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 4);
/** fast in, a small overshoot, settle (0 → 1): for things that land */
export const land = (t: number, over = 0.035) => { t = Math.min(1, Math.max(0, t)); const e = 1 - Math.pow(1 - t, 4); return e + over * Math.sin(Math.PI * t) * (1 - t) * 4 * t; };
