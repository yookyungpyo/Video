import { Easing, interpolate, staticFile } from "remotion";

export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const BLACK = "#0B0908";          // warm black
export const IVORY = "#F4EBDD";          // warm ivory — every word that is not a keyword
export const AMBER = "#FFB347";          // amber orange — keywords and light
export const SOFT = "#B9AC9A";           // ivory, held back
export const SANS = "'Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

// Instagram covers the top ~330 px (post header) and the bottom ~330 px (caption, buttons); the right 150 px hold
// the action buttons. Every word lives between y 356 and y 1590 and left of x 930.
export const SAFE = { left: 72, right: W - 150, top: 356, bottom: H - 330 };

// The scenes are wide (about 2.35 : 1). Each one is shown in a window MAX_H high: the picture fills it at about
// 1.5× (never stretched), the camera chooses which part is seen, and above and below the window the picture melts
// into a dark continuation of its own edge colours. When the camera pulls back further than that (scenes 8 and 9),
// the window closes to the height of the whole picture. The subtitles are a separate layer underneath (WORDS).
export const PANEL_CY = 742;
export const MAX_H = 700;
export const WORDS = { x: SAFE.left, top: 1150, bottom: 1588, cx: 501, gap: 58 };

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
