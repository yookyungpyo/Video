import { Easing, interpolate, staticFile } from "remotion";

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// Palette: the storyboard's navy office at night, red for blame, mint for cause.
export const BG = "#0B0A1C";
export const NAVY = "#15132E";     // UI panels
export const INK = "#07061A";      // outlines
export const WHITE = "#FFFFFF";
export const DIM = "#8E8AB5";
export const RED = "#FF4D5E";
export const MINT = "#4BE3B0";
export const GOLD = "#FFC94A";
export const GOLD_LIGHT = "#FFE9A8";
export const SANS = "'Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";
export const PIXEL = "'Press Start 2P', 'Courier New', monospace";

// Instagram covers the top ~330 px (post header) and the bottom ~330 px (caption, buttons); the right 150 px hold
// the action buttons. Everything — picture, HUD, captions — lives between y 356 and y 1590, and no text reaches
// into the right 150 px. Outside that there is only the dark, blurred background.
export const SAFE = { left: 60, right: W - 150, top: 356, bottom: H - 330 };

// The screen is laid out like a 1990s simulation game: status bar, picture window, gauges, message area, system line.
// The scenes are wide (about 2.4 : 1); a scene is shown whole, full width, in the picture window — never stretched.
export const PANEL = { x: 0, y: 452, w: W, h: 448 };
export const HUD = { y: 366, h: 70 };
export const GAUGE = { y: 920, h: 68 };
export const CAPTION = { cx: (SAFE.left + SAFE.right) / 2, cy: 1236, maxW: SAFE.right - SAFE.left };
export const TICKER = { x: 60, y: 1484, w: 870, h: 92 };

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeSine = Easing.inOut(Easing.sin);
export const easeBack = Easing.out(Easing.back(1.7));
export const linear = (t: number) => t;
/** 0 → 1 between two frames */
export const ramp = (g: number, a: number, b: number, easing: (t: number) => number = linear) => interpolate(g, [a, b], [0, 1], { ...clamp, easing });
/** deterministic pseudo-random 0–1 */
export const rand = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** dark outline + soft shadow for text that stands on the background */
export const outline = (px: number) => {
  const o: string[] = [];
  for (let a = 0; a < 12; a++) o.push(`${(Math.cos((a * Math.PI) / 6) * px).toFixed(1)}px ${(Math.sin((a * Math.PI) / 6) * px).toFixed(1)}px 0 ${INK}`);
  return [...o, `0 ${px + 3}px 0 rgba(7,6,26,0.6)`, "0 0 24px rgba(7,6,26,0.7)"].join(", ");
};

export const fontCss = `
@font-face { font-family: 'Pretendard'; font-weight: 800; src: url('${staticFile("fonts/Pretendard-ExtraBold.woff2")}') format('woff2'); }
@font-face { font-family: 'Pretendard'; font-weight: 900; src: url('${staticFile("fonts/Pretendard-Black.woff2")}') format('woff2'); }
@font-face { font-family: 'Press Start 2P'; font-weight: 400; src: url('${staticFile("fonts/PressStart2P.woff2")}') format('woff2'); }
`;
