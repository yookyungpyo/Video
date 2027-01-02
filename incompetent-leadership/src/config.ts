/** One place for the numbers everything agrees on. */
export const W = 1080, H = 1920, FPS = 30, TOTAL = 960, DURATION = 32;
export const COL = { bg: "#050506", charcoal: "#151517", floor: "#303035", white: "#F4F1EB", red: "#E31B23", silver: "#BFC1C5", lime: "#B7F34B" } as const;
/** where type may stand (px): Instagram covers the rest. The top figure is this repository's own, stricter than the brief's 200. */
export const SAFE = { left: 85, right: 150, top: 356, bottom: 380 } as const;
/** vertical field of view for a full-frame lens held upright (the 36 mm side is the tall one) */
export const lens = (mm: number) => (2 * Math.atan(18 / mm) * 180) / Math.PI;
/** a fixed stream of numbers: every "random" thing in the film comes from here, so a frame is always the same frame */
export const rng = (seed: number) => () => { let t = (seed += 0x6d2b79f5); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const hash = (i: number, salt = 0) => { const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453; return v - Math.floor(v); };
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0 before a, 1 after b */
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (t: number) => { t = clamp(t); return t * t * (3 - 2 * t); };
/** a damped ring: what is left in a heavy thing after it has been hit */
export const ring = (t: number, freq: number, decay: number) => (t <= 0 ? 0 : Math.sin(t * freq * 6.2832) * Math.exp(-t / decay));
