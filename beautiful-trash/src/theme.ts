import { Easing, interpolate, staticFile } from "remotion";

// Design system: black & gold, white as the second colour. Nothing else is added to the pictures.
export const W = 1080, H = 1920, FPS = 30;
export const BLACK = "#070605", WHITE = "#F4F1EA", ASH = "#B9B6AE", DIM = "#7E7A72";
export const GOLD = "#D9B45A", GOLD_LIGHT = "#F7E6B0", GOLD_DEEP = "#A87B27";
export const GOLD_FILL = "linear-gradient(180deg, #F9EBBB 0%, #E6C36C 46%, #B98A2E 100%)";
export const KR = "Pretendard, sans-serif";

// Instagram: nothing but background in the top 350 px and the bottom 330 px, no text right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 64, right: 930 };
export const PLATE = { y: 356, h: 720 };        // the picture: full width, whole picture at zoom 1 (1080 × ~718)
export const CX = 497;                          // text is centred between x 64 and x 930
export const TY = 1124;                         // top of the text zone under the picture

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

const pre = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [pre(700, "Bold"), pre(800, "ExtraBold")].join("\n");
