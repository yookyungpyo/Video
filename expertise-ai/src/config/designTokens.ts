import { staticFile } from "remotion";

// ── Canvas ─────────────────────────────────────────────────────────────────────────────────────────
export const W = 1080, H = 1920, FPS = 30;

// ── Colour: three colours, nothing else ──────────────────────────────────────────────────────────────
export const BLUE = "#2455FF", WHITE = "#FFFFFF", INK = "#111111";
export const COLOR = { blue: BLUE, white: WHITE, ink: INK } as const;
export type Tone = keyof typeof COLOR;

// ── Type ───────────────────────────────────────────────────────────────────────────────────────────
export const KR = "Pretendard, sans-serif", EN = "Inter, Pretendard, sans-serif";
export const SIZE = { caption: 84, small: 72, key: 130, keyMax: 160, ending: 90 } as const;

// ── Instagram Reels safe area ────────────────────────────────────────────────────────────────────────
// The stricter of the brief (top 220, bottom 380, left 90, right 180) and the project rule (top 350, bottom 330,
// right 150): captions and faces stay inside this box, backgrounds and props may run past it.
export const SAFE = { top: 356, bottom: 1540, left: 90, right: 900 };
export const TX = (SAFE.left + SAFE.right) / 2;      // centre of the type area

// ── Line work of the drawn props (matches the storyboard's outline at the size the figures are shown) ────────
export const STROKE = 9;

const face = (family: string, weight: number, file: string) => `@font-face { font-family: '${family}'; font-weight: ${weight}; src: url('${staticFile(`assets/fonts/${file}.woff2`)}') format('woff2'); }`;
export const fontCss = [face("Pretendard", 700, "Pretendard-Bold"), face("Pretendard", 800, "Pretendard-ExtraBold"), face("Pretendard", 900, "Pretendard-Black"), face("Inter", 900, "Inter-Black")].join("\n");
