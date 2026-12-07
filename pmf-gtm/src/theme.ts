import { Easing, interpolate, staticFile } from "remotion";

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// 1960s pop-art comic: four inks on cream paper
export const INK = "#17130F";
export const CREAM = "#F6ECD2";
export const PAPER = "#FFF8E6";          // caption boxes
export const ORANGE = "#FF7A1A";         // GTM — selling
export const TEAL = "#0E6E6C";           // PMF — planning
export const TEAL_LIGHT = "#35BDB4";     // teal on black (the ending)
export const SANS = "'Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

// Instagram covers the top ~330 px (post header) and the bottom ~330 px (caption, buttons); the right 150 px hold
// the action buttons. Every word lives between y 356 and y 1590 and left of x 930.
export const SAFE = { left: 56, right: W - 150, top: 356, bottom: H - 330 };

// The page: one comic panel (PANEL), under it the keywords (KEYS) and the caption box with the narration (CAPTION).
export const PANEL = { x: 44, y: 372, w: 992, h: 732 };
export const KEYS = { top: 1128, bottom: 1388 };
export const CAPTION = { x: 56, y: 1408, maxW: 874 };

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeSine = Easing.inOut(Easing.sin);
export const easeExpo = Easing.out(Easing.exp);
export const easeBack = Easing.out(Easing.back(1.7));
export const linear = (t: number) => t;
/** 0 → 1 between two frames */
export const ramp = (g: number, a: number, b: number, easing: (t: number) => number = linear) => interpolate(g, [a, b], [0, 1], { ...clamp, easing });
/** springs from 0 to 1 with a bounce, starting on frame `at` */
export const pop = (g: number, at: number, speed = 1) => { const t = ((g - at) / 30) * speed; return t < 0 ? 0 : 1 - Math.exp(-9 * t) * Math.cos(15 * t); };
/** a pulse that jumps to 1 on frame `at` and dies away over `len` frames */
export const hit = (g: number, at: number, len = 12) => (g >= at ? 1 - ramp(g, at, at + len, easeOut) : 0);
/** deterministic pseudo-random 0–1 */
export const rand = (seed: number) => { const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export const fontCss = `
@font-face { font-family: 'Pretendard'; font-weight: 700; src: url('${staticFile("fonts/Pretendard-Bold.woff2")}') format('woff2'); }
@font-face { font-family: 'Pretendard'; font-weight: 800; src: url('${staticFile("fonts/Pretendard-ExtraBold.woff2")}') format('woff2'); }
`;
