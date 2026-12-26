import { staticFile } from "remotion";

export const W = 1920, H = 1080, FPS = 60, TOTAL = 3900;
export const WHITE = "#FFFFFF", INK = "#111111";
/** line width of the storyboard, in panel pixels (the panels are 358 px; on screen they are about three times that) */
export const LINE = 1.8;
export const KR = "Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
export const fontCss = `
@font-face { font-family: Pretendard; font-weight: 700; src: url(${staticFile("assets/fonts/Pretendard-Bold.woff2")}) format("woff2"); }
@font-face { font-family: Pretendard; font-weight: 800; src: url(${staticFile("assets/fonts/Pretendard-ExtraBold.woff2")}) format("woff2"); }
`;
