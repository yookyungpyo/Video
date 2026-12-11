import { Easing, interpolate, staticFile } from "remotion";

// Design system: round minimal 3D in warm grey, white and lime. Lime text only ever sits on the dark tone.
export const W = 1080, H = 1920, FPS = 30;
export const LIME = "#D9E600", WHITE = "#F8F7F2", BG = "#D4CFCC", DARK = "#252525", SUB = "#888480";
export const KR = "Pretendard, sans-serif";
export const CX = 497;                           // text is centred between x 64 and x 930

// Instagram: nothing but background in the top 350 px and the bottom 330 px, no text right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 64, right: 930 };
// The screen: headline zone (y 356–600), the picture band, and the dark sheet that carries the narration.
export const BAND = { y: 624, h: 596 };
export const SHEET_Y = 1215;
export const CAP_Y = 1266;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const linear = (t: number) => t;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeExpo = Easing.out(Easing.exp);
export const easeSine = Easing.inOut(Easing.sin);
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
/** time that moves in steps (the broken, segmented motion of the first half) */
export const stepped = (g: number, n = 3) => Math.floor(g / n) * n;

const pre = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [pre(500, "Medium"), pre(600, "SemiBold"), pre(700, "Bold"), pre(800, "ExtraBold")].join("\n");
