import { Easing, interpolate, staticFile } from "remotion";

// Design system: deep navy, ocean blue, white, gold. Shut in and dark at first; wide and bright after the bottle breaks.
export const W = 1080, H = 1920, FPS = 30;
export const BG = "#050B18", WHITE = "#FFFFFF", BLUE = "#45BEFF", GOLD = "#FFC64A", MUTE = "#8FA3BF";
export const BG_RGB = "5,11,24", BLUE_RGB = "69,190,255", GOLD_RGB = "255,198,74", FOAM_RGB = "214,240,255";
export const KR = "Pretendard, sans-serif";

// Instagram: nothing but background in the top 350 px and the bottom 330 px; no text right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 60, right: 930 };
export const CX = 540;          // pictures
export const TX = 495;          // type: centred between x 60 and x 930
// The window the picture is seen through. It is low and narrow while the sea is in the bottle (A), opens when the
// bottle breaks (B), and takes the whole safe height for the last question (C). Captions stand under it.
export const WIN_A: [number, number] = [380, 1140], WIN_B: [number, number] = [356, 1230], WIN_C: [number, number] = [356, 1590];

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
/** a repeatable random number 0–1 for an integer */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const pre = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [pre(700, "Bold"), pre(800, "ExtraBold")].join("\n");
