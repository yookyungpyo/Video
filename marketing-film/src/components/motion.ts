/** Motion helpers. Everything is a pure function of the frame, nothing starts at full speed and nothing stops dead. */
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** linear 0 → 1 between two frames */
export const seg = (f: number, a: number, b: number) => clamp((f - a) / Math.max(1e-6, b - a));
export const outCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const outExpo = (t: number) => (t >= 1 ? 1 : t <= 0 ? 0 : 1 - Math.pow(2, -10 * t));
export const inCubic = (t: number) => Math.pow(clamp(t), 3);
export const inOut = (t: number) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
/** 0 → 1 from frame `at`: starts with zero speed, lands softly. z < 1 overshoots (a spring), z = 1 does not. `hl` ≈ half-life in frames */
export const step = (f: number, at: number, hl = 5, z = 1) => {
  const t = f - at;
  if (t <= 0) return 0;
  const k = 1.68 / hl;
  if (z >= 1) return 1 - (1 + k * t) * Math.exp(-k * t);
  const wd = k * Math.sqrt(1 - z * z) / z;
  return 1 - Math.exp(-k * t) * (Math.cos(wd * t) + (k / wd) * Math.sin(wd * t));
};
/** a hit that swells and dies: 0 → 1 (after `up` frames) → 0 */
export const swell = (f: number, at: number, up = 3) => { const t = (f - at) / up; return t <= 0 ? 0 : t * t * Math.exp(2 * (1 - t)); };
/** a damped wobble after frame `at` (starts at 0, peaks, rings out): for things that got hit */
export const ring = (f: number, at: number, period = 9, decay = 7) => { const t = f - at; return t <= 0 ? 0 : Math.sin((t / period) * Math.PI * 2) * Math.exp(-t / decay) * Math.min(1, t / 2); };
export const frac = (v: number) => v - Math.floor(v);
/** deterministic noise per index */
export const rnd = (i: number, salt = 0) => frac(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453);
