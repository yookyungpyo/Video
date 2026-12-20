import { Easing, interpolate, staticFile } from "remotion";

// Design system: charcoal black and deep navy, crystal white, a quiet champagne gold. Macro, slow, expensive.
export const W = 1080, H = 1920, FPS = 30;
export const BG = "#04060B", WHITE = "#FFFFFF", GOLD = "#E9CC96", MUTE = "#8FA3BF";
export const BG_RGB = "4,6,11", GOLD_RGB = "233,204,150", FOAM_RGB = "220,236,248", BLUE_RGB = "140,190,230";
export const KR = "Pretendard, sans-serif";

// Instagram: nothing but background in the top 350 px and the bottom 330 px; no text right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 60, right: 930 };
export const CX = 540;          // pictures
export const TX = 495;          // type: centred between x 60 and x 930
// The window the picture is seen through (its upper and lower edge are soft); the captions stand under it.
export const WIN: [number, number] = [356, 1180];
export const WIN_A = WIN;
export const CAP_Y = (WIN[1] + SAFE.bottom) / 2 - 2;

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
