import { Easing, interpolate, staticFile } from "remotion";

// Design system: 70 % black, 20 % white / grey, 10 % blue. No other accent colour anywhere.
export const W = 1080, H = 1920, FPS = 30;
export const BLACK = "#08090B", CHARCOAL = "#191D23", WHITE = "#F1F2F4", BLUE = "#009DFF", DEEP = "#0057D9", GRAY = "#8C96A3";
export const KR = "Pretendard, sans-serif";
export const EN = "'Inter Display', Pretendard, sans-serif";       // a neo-grotesque in the Helvetica line

// Instagram: nothing but background in the top 350 px and the bottom 330 px, no text right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 64, right: 930 };
export const PLATE = { y: 356, h: 804 };                            // where the picture lives (full width)
export const KEYS = { top: 1180, bottom: 1440 };                    // the key typography under the picture
export const CAPTION = { x: 64, y: 1486, maxW: 866 };               // the narration subtitle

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
const inter = (w: number, f: string) => `@font-face { font-family: 'Inter Display'; font-weight: ${w}; src: url('${staticFile(`fonts/InterDisplay-${f}.otf`)}') format('opentype'); }`;
export const fontCss = [pre(500, "Medium"), pre(600, "SemiBold"), pre(700, "Bold"), pre(800, "ExtraBold"), pre(900, "Black"),
  inter(500, "Medium"), inter(700, "Bold"), inter(800, "ExtraBold"), inter(900, "Black")].join("\n");
