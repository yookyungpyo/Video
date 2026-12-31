import { staticFile } from "remotion";
import raw from "../type/metrics.json";

export const FONT = "Pretendard, 'SUIT', 'Noto Sans KR', sans-serif";
export const fontCss = `
@font-face { font-family: Pretendard; font-weight: 700; src: url(${staticFile("fonts/Pretendard-Bold.woff2")}) format("woff2"); }
@font-face { font-family: Pretendard; font-weight: 800; src: url(${staticFile("fonts/Pretendard-ExtraBold.woff2")}) format("woff2"); }
`;
/** type stays inside this box (the brief's margins; at the top this repository's stricter Reels rule: nothing above y = 350) */
export const SAFE = { left: 80, right: 930, top: 372, bottom: 1580 };
export const TRACK = -0.03;
/** sizes (px at 1080 wide) */
export const SIZE = { text: 88, strong: 118, key: 160, end: 170 };
const M = raw as unknown as Record<string, { cap: number; adv: Record<string, number> }>;
export const widthOf = (text: string, size: number, track = TRACK) => [...text].reduce((n, ch) => n + (M["800"].adv[ch] ?? 0.86) + track, 0) * size - track * size;
