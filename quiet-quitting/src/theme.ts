import { Easing, interpolate, staticFile } from "remotion";

export const W = 1080, H = 1920, FPS = 30;
// Typography design system
export const WHITE = "#F5F5F5", BLACK = "#101010", RED = "#FF3030", GRAY = "#A0A0A0";
export const RED_RGB = "255,48,48";
export const KR = "Pretendard, sans-serif", EN = "Inter, Pretendard, sans-serif";
// Instagram: nothing to read in the top 350 px, the bottom 330 px and right of x 930 (project rule, CLAUDE.md)
export const SAFE = { top: 356, bottom: 1590, left: 60, right: 930 };
export const TX = (SAFE.left + SAFE.right) / 2;   // the middle of the type area

const clampOpt = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const EASE: Record<string, (t: number) => number> = {
  linear: (t) => t,
  in: Easing.in(Easing.cubic),
  out: Easing.out(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
  inOutQuart: Easing.inOut(Easing.poly(4)),
  inOutSine: Easing.inOut(Easing.sin),
  outSine: Easing.out(Easing.sin),
  expoIn: Easing.in(Easing.exp),
  expoOut: Easing.out(Easing.exp),
  expoInOut: Easing.inOut(Easing.exp),
  back: Easing.out(Easing.back(1.6)),
};
/** 0 → 1 between a and b */
export const ramp = (v: number, a: number, b: number, ease: (t: number) => number = EASE.linear) => interpolate(v, [a, b], [0, 1], { ...clampOpt, easing: ease });
/** a pulse: 1 at `at`, gone after `len` */
export const hit = (v: number, at: number, len: number) => (v >= at ? 1 - ramp(v, at, at + len, EASE.out) : 0);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** a repeatable random number 0–1 for an integer */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** hand-held unrest: smooth, repeatable, −1…1 */
export const wobble = (f: number, seed = 0) => (Math.sin(f * 1.31 + seed * 7.1) + Math.sin(f * 2.17 + seed * 3.3) * 0.6 + Math.sin(f * 3.73 + seed * 1.7) * 0.35) / 1.95;

const face = (family: string, weight: number, file: string) => `@font-face { font-family: '${family}'; font-weight: ${weight}; src: url('${staticFile(`fonts/${file}.woff2`)}') format('woff2'); }`;
export const fontCss = [face("Pretendard", 700, "Pretendard-Bold"), face("Pretendard", 800, "Pretendard-ExtraBold"), face("Pretendard", 900, "Pretendard-Black"), face("Inter", 900, "Inter-Black")].join("\n");
