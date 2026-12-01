import { Easing, interpolate, staticFile } from "remotion";

export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const BLACK = "#000000";
export const CARD_BG = "#0A0A0A";
export const CELL = "#141414";
export const WHITE = "#FFFFFF";
export const LINE = "#B8B8B8";
export const GREY = "#9AA0A6";
export const ORANGE = "#FF8A00";       // DOERS — the only accent of the matrix
export const RED = "#FF3B30";          // the collisions of ACTERS
export const ICE = "#CFDCE6";          // WATCHERS, frozen
export const SANS = "'Pretendard', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif";

// Instagram covers the top ~330 px and the bottom ~330 px; the right 150 px hold the buttons.
// Hook: y 372–506 · matrix card: y 520–1400 · subtitles: y 1424–1588 · no text right of x 930.
export const CX = 500;                 // everything is centred on this x
// The matrix never moves. These numbers are the only place its geometry is defined.
export const CARD = { x: 40, y: 520, w: 920, h: 880, r: 44 };
export const PLOT = { x: 190, y: 560, size: 720 };
export const HALF = PLOT.size / 2;
export const MID = { x: PLOT.x + HALF, y: PLOT.y + HALF };
export const END = { x: PLOT.x + PLOT.size, y: PLOT.y + PLOT.size };
export const DO_AXIS = { x: 122, labelX: 92 };
export const THINK_AXIS = { y: 1326, labelY: 1344 };
export type QuadId = "ACTERS" | "DOERS" | "WATCHERS" | "THINKERS";
/** top-left corner of each quadrant; DO grows upwards, THINK to the right */
export const QUAD: Record<QuadId, { x: number; y: number }> = {
  ACTERS: { x: PLOT.x, y: PLOT.y }, DOERS: { x: MID.x, y: PLOT.y },
  WATCHERS: { x: PLOT.x, y: MID.y }, THINKERS: { x: MID.x, y: MID.y },
};
export const LABELS: Record<QuadId, { title: string; sub: string }> = {
  ACTERS: { title: "ACTERS", sub: "생각 없이 실행" }, DOERS: { title: "DOERS", sub: "생각하고 실행" },
  WATCHERS: { title: "WATCHERS", sub: "지켜만 보는 사람" }, THINKERS: { title: "THINKERS", sub: "생각만 하는 사람" },
};

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeExpo = Easing.out(Easing.exp);
export const easeBack = Easing.out(Easing.back(1.7));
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

// ---- two layouts -------------------------------------------------------------------------------------------
// Hook and ending: the matrix stands in the middle of the screen (the numbers above).
// While the four types are explained it is docked in the upper half — the same matrix, scaled as one piece — and
// the lower half is an open stage on which one large pictogram acts out the type.
export const DOCK = { s: 0.6, x: 224, y: 366 };                     // scale, and where the card's top-left corner goes
export const STAGE = { x: 0, y: 906, w: 1080, h: 504, floor: 480 };          // no card: the whole lower half, clipped
