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
/** The film's own clock. All cues (timeline.json) are written on it. It starts at −lead (scene 1 introduces the two axes
 *  before anything else), and it runs slower through the stretches listed in `warp` — [from, to, frames on screen] — which
 *  are the parts of each scene where a caption has to be read. Entrances, hits and transitions keep their speed.
 *  The clock ends at 900; the film is `total` frames long. */
export const END = timeline.scenes[timeline.scenes.length - 1][1];
export const inner = (frame: number) => {
  let f0 = -timeline.lead, o0 = 0;
  for (const [a, b, n] of timeline.warp) {
    const oa = o0 + (a - f0);
    if (frame < oa) return f0 + (frame - o0);
    if (frame < oa + n) return a + ((frame - oa) / n) * (b - a);
    f0 = b; o0 = oa + n;
  }
  return f0 + (frame - o0);
};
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
