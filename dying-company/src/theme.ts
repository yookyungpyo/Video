import { Easing, interpolate, staticFile } from "remotion";

// Design system: black and dark grey, white type, neon lime for the one word and for the light that goes out.
export const W = 1080, H = 1920, FPS = 30;
export const LIME = "#CCFF00", BG = "#0A0B0D", WHITE = "#F4F5F3", GREY = "#4B4E52";
export const LIME_RGB = "204,255,0";
export const KR = "Pretendard, sans-serif";

// Instagram: nothing but background in the top 350 px and the bottom 330 px; no text right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 96, right: 930 };
export const CX = 540;
// The screen: the picture fills the upper part of the safe area (the window), the caption stands under it.
export const WIN: [number, number] = [356, 1256];
export const PY = 806;          // the middle of the window
export const CAP_C = 1436;      // the middle of the caption block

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
/** a small kick on every beat between two frames */
export const pulse = (g: number, from: number, to: number, beat = 15, len = 9) => (g < from || g >= to ? 0 : hit(g, from + Math.floor((g - from) / beat) * beat, len));
/** mix two colours given as [r, g, b] */
export const rgbMix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(",")})`;

const pre = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [pre(700, "Bold"), pre(800, "ExtraBold")].join("\n");
