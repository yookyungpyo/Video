import { staticFile } from "remotion";

export const W = 1080, H = 1920, FPS = 60, TOTAL = 1800;
export const WHITE = "#FFFFFF", INK = "#111111";
/** line width of the storyboard, in panel pixels (a panel is about 330 × 465; on screen it is 2.75 times that) */
export const LINE = 3.9;
/** where a storyboard panel sits in the 9:16 frame: its bottom edge is the bottom of the frame, the captions stand above it */
export const PS = 2.75, PX = 86, PY = 641;
export const place = `translate(${PX} ${PY}) scale(${PS})`;
/** panel → screen */
export const scr = (x: number, y: number): [number, number] => [PX + x * PS, PY + y * PS];
/** Reels safe area: no type above y = 356, below y = 1590 or right of x = 930 */
export const SAFE = { left: 70, right: 930, top: 372, bottom: 1590 };
export const KR = "Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
export const fontCss = `
@font-face { font-family: Pretendard; font-weight: 700; src: url(${staticFile("assets/fonts/Pretendard-Bold.woff2")}) format("woff2"); }
@font-face { font-family: Pretendard; font-weight: 800; src: url(${staticFile("assets/fonts/Pretendard-ExtraBold.woff2")}) format("woff2"); }
`;
