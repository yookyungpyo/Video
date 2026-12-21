import { Easing, interpolate, staticFile } from "remotion";

// Design system: deep black, neon lime, metallic silver; signal red for the bottleneck and for warnings.
export const W = 1080, H = 1920, FPS = 60;
export const BG = "#050506", WHITE = "#FFFFFF", LIME = "#C8FF00", RED = "#FF3030", SILVER = "#B9BDC4", MUTE = "#8C9098";
export const BG_RGB = "5,5,6", LIME_RGB = "200,255,0", RED_RGB = "255,48,48", WHITE_RGB = "255,255,255";
export const KR = "Pretendard, sans-serif";

// Instagram: no type and no graphics in the top 350 px and the bottom 330 px, no type right of x 930.
export const SAFE = { top: 356, bottom: 1590, left: 60, right: 930 };
export const CX = 540;          // pictures
export const TX = 495;          // type: centred between x 60 and x 930

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const linear = (t: number) => t;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeExpo = Easing.out(Easing.exp);
export const easeBack = Easing.out(Easing.back(1.6));
/** 0 → 1 between a and b (time in thirtieths of a second; the film runs at 60 fps, so time moves in halves) */
export const ramp = (g: number, a: number, b: number, ease: (t: number) => number = linear) => interpolate(g, [a, b], [0, 1], { ...clamp, easing: ease });
/** a pulse that jumps to 1 at `at` and dies away over `len` */
export const hit = (g: number, at: number, len = 12) => (g >= at ? 1 - ramp(g, at, at + len, easeOut) : 0);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: number[], b: number[], t: number): [number, number, number] => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** soft, springy arrival: 0 before `at`, overshoots a little, settles on 1 */
export const spring = (g: number, at: number, amount = 0.22, speed = 1) => { const k = (g - at) * speed; return k < 0 ? 0 : Math.min(1, 0.35 + k / 3.5) * (1 + amount * Math.exp(-k / 4.2) * Math.cos(k * 0.85)); };
/** a repeatable random number 0–1 for an integer */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const pre = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [pre(700, "Bold"), pre(800, "ExtraBold"), pre(900, "Black")].join("\n");
