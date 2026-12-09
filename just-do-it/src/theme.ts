import { Easing, interpolate, staticFile } from "remotion";

// Colour system: white, black and one accent — acid yellow. The grey of the page is taken from the pictures themselves
// (src/data/scenes.json), so that the backdrop continues above and below them without a seam.
export const W = 1080, H = 1920, FPS = 30;
export const WHITE = "#FEFEFE", BLACK = "#000000", YELLOW = "#D9FB4E", GRAY = "#EDEDED";
export const KR = "Pretendard, sans-serif";
export const BEAT = 16;                          // frames — 112.5 bpm; every "해." lands on a beat

// Instagram: nothing but background in the top 350 px and the bottom 330 px, no text right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 64, right: 930 };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const linear = (t: number) => t;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeExpo = Easing.out(Easing.exp);
export const easeSine = Easing.inOut(Easing.sin);
export const easeBack = Easing.out(Easing.back(1.8));
/** 0 → 1 between frames a and b */
export const ramp = (g: number, a: number, b: number, ease: (t: number) => number = linear) => interpolate(g, [a, b], [0, 1], { ...clamp, easing: ease });
/** a pulse that jumps to 1 on frame `at` and dies away over `len` frames */
export const hit = (g: number, at: number, len = 12) => (g >= at ? 1 - ramp(g, at, at + len, easeOut) : 0);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** soft, springy arrival: 0 before `at`, overshoots, settles on 1 (the "말랑" of the film) */
export const spring = (g: number, at: number, amount = 0.28, speed = 1) => { const k = (g - at) * speed; return k < 0 ? 0 : Math.min(1, 0.35 + k / 3.5) * (1 + amount * Math.exp(-k / 4.2) * Math.cos(k * 0.85)); };
/** the wobble alone: 0 → swings → 0 (for things that are already there) */
export const wobble = (g: number, at: number, speed = 1) => { const k = (g - at) * speed; return k < 0 ? 0 : Math.exp(-k / 4.5) * Math.cos(k * 0.9); };

const pre = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [pre(700, "Bold"), pre(800, "ExtraBold"), pre(900, "Black")].join("\n");
