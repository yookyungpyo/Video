import { Easing, interpolate, staticFile } from "remotion";

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// Vintage black and white with one orange.
export const BLACK = "#0D0C0B";
export const IVORY = "#F3EDE0";
export const WHITE = "#FFFFFF";
export const ORANGE = "#FF7900";
export const SANS = "'Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

// Instagram covers the top ~330 px (post header) and the bottom ~330 px (caption, buttons); the right 150 px hold
// the action buttons. Picture and words live between y 356 and y 1590, and no word reaches right of x 930.
export const SAFE = { left: 70, right: W - 150, top: 356, bottom: H - 330 };

// The scenes are wide (about 2.4 : 1). A scene is shown whole across the full width in the picture window — never
// stretched — with a strip of film perforations above and below it. The words have their own area underneath.
export const PANEL = { x: 0, y: 420, w: W, h: 436 };
export const STRIP = { top: 372, bottom: 868, h: 34 };
export const WORDS = { cx: 500, top: 960, bottom: 1570 };

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeSine = Easing.inOut(Easing.sin);
export const easeExpo = Easing.out(Easing.exp);
export const easeBack = Easing.out(Easing.back(1.8));
export const linear = (t: number) => t;
/** 0 → 1 between two frames */
export const ramp = (g: number, a: number, b: number, easing: (t: number) => number = linear) => interpolate(g, [a, b], [0, 1], { ...clamp, easing });
/** deterministic pseudo-random 0–1 */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** the frame a 12 fps cartoon would be showing: the picture moves "on twos" */
export const twos = (g: number) => g - (g % 2);

export const fontCss = `
@font-face { font-family: 'Pretendard'; font-weight: 700; src: url('${staticFile("fonts/Pretendard-Bold.woff2")}') format('woff2'); }
@font-face { font-family: 'Pretendard'; font-weight: 800; src: url('${staticFile("fonts/Pretendard-ExtraBold.woff2")}') format('woff2'); }
@font-face { font-family: 'Pretendard'; font-weight: 900; src: url('${staticFile("fonts/Pretendard-Black.woff2")}') format('woff2'); }
`;
