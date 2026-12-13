import { Easing, interpolate, staticFile } from "remotion";

// Design system: round minimal 3D on a warm white, lime as the only colour. Text is near-black; lime carries it.
export const W = 1080, H = 1920, FPS = 30;
export const LIME = "#D4F000", INK = "#1F1F1F";
export const LIME_RGB = "212,240,0";
export const KR = "Pretendard, sans-serif";
/** the warm white of the five pictures, continued over the whole screen (measured at their edges) */
export const CANVAS = "linear-gradient(180deg, #E9DDD8 0%, #EADED9 30%, #ECE0DA 60%, #F0E5DF 100%)";

// Instagram: nothing but background in the top 350 px and the bottom 330 px; no important text right of x 930.
export const SAFE = { top: 356, bottom: 1590, right: 930 };
export const CX = 540;
// The screen: the picture in a window from y 356 down, the caption under it (y 1400–1580).
export const WIN = { top: 356, bottom: 1396 };
export const CAP_Y = 1410;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const linear = (t: number) => t;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeExpo = Easing.out(Easing.exp);
/** 0 → 1 between frames a and b */
export const ramp = (g: number, a: number, b: number, ease: (t: number) => number = linear) => interpolate(g, [a, b], [0, 1], { ...clamp, easing: ease });
/** a pulse that jumps to 1 on frame `at` and dies away over `len` frames */
export const hit = (g: number, at: number, len = 12) => (g >= at ? 1 - ramp(g, at, at + len, easeOut) : 0);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** soft, springy arrival: 0 before `at`, overshoots a little, settles on 1 */
export const spring = (g: number, at: number, amount = 0.22, speed = 1) => { const k = (g - at) * speed; return k < 0 ? 0 : Math.min(1, 0.35 + k / 3.5) * (1 + amount * Math.exp(-k / 4.2) * Math.cos(k * 0.85)); };
/** the wobble alone: swings and dies away (for things that are already there) */
export const wobble = (g: number, at: number, speed = 1) => { const k = (g - at) * speed; return k < 0 ? 0 : Math.exp(-k / 4.5) * Math.cos(k * 0.9); };
/** a repeatable random number 0–1 for an integer */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** a small kick on every beat between two frames (the picture breathes with the music) */
export const pulse = (g: number, from: number, to: number, beat = 15, len = 9) => (g < from || g >= to ? 0 : hit(g, from + Math.floor((g - from) / beat) * beat, len));

const pre = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [pre(700, "Bold"), pre(800, "ExtraBold")].join("\n");
