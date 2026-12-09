import { Easing, interpolate, staticFile } from "remotion";

// Design system: cream white and lime. Lime text only ever sits on the dark tone (contrast).
export const W = 1080, H = 1920, FPS = 30;
export const BG = "#E5E0DF", CHAR = "#FAF8F3", LIME = "#D9E500", TEXT = "#252525", SUB = "#777777";
export const KR = "Pretendard, sans-serif";
export const CX = 497;                           // text is centred between x 64 and x 930

// Instagram: nothing but background in the top 350 px and the bottom 330 px, no text right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 64, right: 930 };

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

const pre = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [pre(500, "Medium"), pre(600, "SemiBold"), pre(700, "Bold"), pre(800, "ExtraBold")].join("\n");
