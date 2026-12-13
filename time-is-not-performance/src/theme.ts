import { Easing, interpolate, staticFile } from "remotion";

// Design system: warm white, black type, lime for the one thing that matters. The end turns it over: lime on black.
export const W = 1080, H = 1920, FPS = 30;
export const LIME = "#D4E900", BG = "#F5F3EF", INK = "#171717", WHITE = "#FFFFFF", MUTE = "#A9A7A1";
export const LIME_RGB = "212,233,0", INK_RGB = "23,23,23";
export const KR = "Pretendard, sans-serif";

// Instagram: nothing but background in the top 350 px and the bottom 330 px; no text right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 96, right: 930 };
export const CX = 540;          // cards and captions
export const TX = 513;          // large type: centred between x 96 and x 930

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const linear = (t: number) => t;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeExpo = Easing.out(Easing.exp);
export const easeBack = Easing.out(Easing.back(1.6));
/** 0 → 1 between frames a and b */
export const ramp = (g: number, a: number, b: number, ease: (t: number) => number = linear) => interpolate(g, [a, b], [0, 1], { ...clamp, easing: ease });
/** a pulse that jumps to 1 on frame `at` and dies away over `len` frames */
export const hit = (g: number, at: number, len = 12) => (g >= at ? 1 - ramp(g, at, at + len, easeOut) : 0);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** soft, springy arrival: 0 before `at`, overshoots a little, settles on 1 */
export const spring = (g: number, at: number, amount = 0.22, speed = 1) => { const k = (g - at) * speed; return k < 0 ? 0 : Math.min(1, 0.35 + k / 3.5) * (1 + amount * Math.exp(-k / 4.2) * Math.cos(k * 0.85)); };
/** the wobble alone: swings and dies away */
export const wobble = (g: number, at: number, speed = 1) => { const k = (g - at) * speed; return k < 0 ? 0 : Math.exp(-k / 4.5) * Math.cos(k * 0.9); };
/** a repeatable random number 0–1 for an integer */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** a small kick on every beat between two frames */
export const pulse = (g: number, from: number, to: number, beat = 15, len = 9) => (g < from || g >= to ? 0 : hit(g, from + Math.floor((g - from) / beat) * beat, len));
/** mix two colours given as [r, g, b] */
export const rgbMix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], t))).join(",")})`;

const pre = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [pre(700, "Bold"), pre(800, "ExtraBold")].join("\n");
