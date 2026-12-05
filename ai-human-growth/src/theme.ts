import { Easing, interpolate, staticFile } from "remotion";

export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const PAPER = "#FFFFFF";
export const INK = "#171717";            // every word that is not a keyword, and the pen
export const ORANGE = "#FF7900";         // keywords and the orange accents of the drawings
export const SANS = "'Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

// Instagram covers the top ~330 px (post header) and the bottom ~330 px (caption, buttons); the right 150 px hold
// the action buttons. Every word lives between y 356 and y 1590 and left of x 930.
export const SAFE = { left: 72, right: W - 150, top: 356, bottom: H - 330 };

// The page is white paper. The drawing lives in STAGE (the whole picture is 1080 wide at zoom 1, never stretched);
// the paper around it is simply the page. The words are a separate layer underneath (WORDS) and never touch the
// drawing.
export const STAGE = { top: 392, bottom: 1140 };
export const STAGE_H = STAGE.bottom - STAGE.top;
export const WORDS = { cx: 501, top: 1190, bottom: 1588 };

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
`;
