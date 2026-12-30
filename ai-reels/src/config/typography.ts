import { staticFile } from "remotion";
import raw from "../type/metrics.json";

export const FONT = "Pretendard, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
export const fontCss = `
@font-face { font-family: Pretendard; font-weight: 700; src: url(${staticFile("fonts/Pretendard-Bold.woff2")}) format("woff2"); }
@font-face { font-family: Pretendard; font-weight: 800; src: url(${staticFile("fonts/Pretendard-ExtraBold.woff2")}) format("woff2"); }
`;
/** Reels safe area for type. The brief asks for 80 / 140 / 210 / 400 px (left, right, top, bottom); this repository's own
 *  rule for Reels is stricter at the top and right (350 px, 150 px), so the stricter value of each is used. */
export const SAFE = { left: 80, right: 930, top: 372, bottom: 1520 };
export const TRACK = -0.02;                                 // letter spacing, in em
const M = raw as unknown as Record<string, { cap: number; adv: Record<string, number> }>;
/** width of a text at a size (ExtraBold), with the film's letter spacing */
export const widthOf = (text: string, size: number) => [...text].reduce((n, ch) => n + (M["800"].adv[ch] ?? 0.86) + TRACK, 0) * size - TRACK * size;
export const fit = (text: string, width: number, max: number) => Math.min(max, Math.floor(width / (widthOf(text, 1000) / 1000)));
