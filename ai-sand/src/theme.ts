import { Easing, interpolate, staticFile } from "remotion";

// Design system: deep navy and sand gold; type in white, what matters in gold.
export const W = 1080, H = 1920, FPS = 30;
export const BG = "#060A14", WHITE = "#FFFFFF", GOLD = "#F4CB7C", MUTE = "#8FA3BF";
export const BG_RGB = "6,10,20", GOLD_RGB = "244,203,124", FOAM_RGB = "255,240,214", BLUE_RGB = "140,190,230";
export const KR = "Pretendard, sans-serif";

// Instagram: no type and no graphics in the top 350 px and the bottom 330 px, no type right of x 930. The pictures
// themselves are the background and may reach into those zones.
export const SAFE = { top: 356, bottom: 1590, left: 60, right: 930 };
export const CX = 540;          // pictures
export const TX = 495;          // type: centred between x 60 and x 930
// The pictures are upright (3:4): they are seen nearly whole, through a tall window whose upper and lower edge are soft.
export const WIN: [number, number] = [170, 1750];
export const WIN_A = WIN;
export const CY = (WIN[0] + WIN[1]) / 2;
export const CAP_Y = 1374;      // the middle of a caption block, on the lower part of the picture (over a scrim)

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
