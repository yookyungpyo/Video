import { staticFile } from "remotion";
import raw from "../type/metrics.json";

export const FONT = "Pretendard, 'SUIT', 'Noto Sans KR', sans-serif";
export const fontCss = `
@font-face { font-family: Pretendard; font-weight: 700; src: url(${staticFile("fonts/Pretendard-Bold.woff2")}) format("woff2"); }
@font-face { font-family: Pretendard; font-weight: 800; src: url(${staticFile("fonts/Pretendard-ExtraBold.woff2")}) format("woff2"); }
`;
export const TRACK = -0.03;                                 // letter spacing, em
const M = raw as unknown as Record<string, { cap: number; adv: Record<string, number> }>;
/** width of a text at a size (ExtraBold) with the film's letter spacing */
export const widthOf = (text: string, size: number, track = TRACK) => [...text].reduce((n, ch) => n + (M["800"].adv[ch] ?? 0.86) + track, 0) * size - track * size;
