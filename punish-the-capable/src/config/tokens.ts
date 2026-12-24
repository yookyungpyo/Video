import { staticFile } from "remotion";
import timeline from "./timeline.json";

export const W = 1080, H = 1920, FPS = timeline.fps, TOTAL = timeline.total;
export const WHITE = "#FFFFFF", INK = "#111111", GREY = "#999999";
/** Instagram covers these: nothing but background in them (see CLAUDE.md) */
export const SAFE = { top: 356, bottom: 1590, left: 84, right: 930 };
/** line weight on screen (px) of a drawing at scale 1 of its scene */
export const LINE = 6;
export const T = timeline;
export const SCENES = timeline.scenes as [number, number][];
export const KR = "Pretendard, sans-serif";
export const fontCss = `
@font-face { font-family: "Pretendard"; font-weight: 700; src: url(${staticFile("assets/fonts/Pretendard-Bold.woff2")}) format("woff2"); }
@font-face { font-family: "Pretendard"; font-weight: 800; src: url(${staticFile("assets/fonts/Pretendard-ExtraBold.woff2")}) format("woff2"); }
`;
