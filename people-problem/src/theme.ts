import { Easing, interpolate, staticFile } from "remotion";

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// Palette of the storyboard: black, charcoal, one orange, ivory for the words.
export const BLACK = "#101010";
export const CHAR = "#292929";
export const ORANGE = "#FF6B00";
export const IVORY = "#F5F3EF";
export const SANS = "'Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

// Instagram covers the top ~330 px (post header) and the bottom ~330 px (caption, buttons); the right 150 px hold
// the action buttons. Every word lives between y 356 and y 1590 and left of x 930.
export const SAFE = { left: 70, right: W - 150, top: 356, bottom: H - 330 };

// The scenes are 3 : 4 drawings. A scene fills the full width of a letterboxed window (never stretched); the camera
// only ever zooms in from there. Above and below the window there is nothing but black and film grain.
export const PANEL = { x: 0, y: 234, w: W, h: 1452 };

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeSine = Easing.inOut(Easing.sin);
export const easeExpo = Easing.out(Easing.exp);
export const easeBack = Easing.out(Easing.back(1.6));
export const linear = (t: number) => t;
/** 0 → 1 between two frames */
export const ramp = (g: number, a: number, b: number, easing: (t: number) => number = linear) => interpolate(g, [a, b], [0, 1], { ...clamp, easing });
/** deterministic pseudo-random 0–1 */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const fontCss = `
@font-face { font-family: 'Pretendard'; font-weight: 700; src: url('${staticFile("fonts/Pretendard-Bold.woff2")}') format('woff2'); }
@font-face { font-family: 'Pretendard'; font-weight: 800; src: url('${staticFile("fonts/Pretendard-ExtraBold.woff2")}') format('woff2'); }
@font-face { font-family: 'Pretendard'; font-weight: 900; src: url('${staticFile("fonts/Pretendard-Black.woff2")}') format('woff2'); }
`;
