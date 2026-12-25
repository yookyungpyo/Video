import { staticFile } from "remotion";
import timeline from "./timeline.json";

export const W = 1080, H = 1920, FPS = timeline.fps, TOTAL = timeline.total;
export const WHITE = "#FFFFFF", INK = "#111111", GREY = "#999999", BLUE = "#2455FF";
export const ORANGE = "#FF9D2E", RED = "#FF4B3C", MUTE = "#D6D6D6";
/** Instagram covers these: nothing but background in them (see CLAUDE.md) */
export const SAFE = { top: 356, bottom: 1590, left: 84, right: 930 };
/** line weight on screen (px) */
export const LINE = 6;
/** the floor of the illustration stage: figures are cut off here, the data panel lives below */
export const BASE = 1338;
export const T = timeline;
export const SCENES = timeline.scenes as [number, number][];
/** The film's own clock. All cues (timeline.json) are written on it; it starts at −lead, because scene 1 was given 2 s
 *  more (the two axes are introduced one by one, and the marker rests on every field), and it skips three stretches where
 *  the picture stands still or loops (the stop in scene 6, half a second of the cheer in scene 9, the hold of the last
 *  sentence), so the film is still 900 frames long. */
export const inner = (frame: number) => { let f = frame - timeline.lead; for (const [at, n] of timeline.cuts) if (f >= at) f += n; return f; };
export const KR = "Pretendard, sans-serif";
export const fontCss = `
@font-face { font-family: "Pretendard"; font-weight: 800; src: url(${staticFile("assets/fonts/Pretendard-ExtraBold.woff2")}) format("woff2"); }
`;
export type Key = "tl" | "tr" | "bl" | "br";
export const KEYS: Key[] = ["tl", "tr", "bl", "br"];
/** the four fields of the matrix: Y = how good at the work, X = how good with AI */
export const QUAD: Record<Key, { color: string; name: string }> = {
  tl: { color: ORANGE, name: "NO LEVERAGE" },
  tr: { color: BLUE, name: "AI LEVERAGE" },
  bl: { color: GREY, name: "LOW COMPETENCY" },
  br: { color: RED, name: "AI SLOP" },
};
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** a colour between two hex colours */
export const tint = (a: string, b: string, t: number) => {
  const A = rgb(a), B = rgb(b), k = Math.min(1, Math.max(0, t));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(",")})`;
};
export const pale = (c: string, k = 0.7) => { const A = rgb(c); return "#" + A.map((v) => Math.round(v + (255 - v) * k).toString(16).padStart(2, "0")).join(""); };
