import { Easing, interpolate, staticFile } from "remotion";
import metrics from "./data/metrics.json";

// ── Design system ───────────────────────────────────────────────────────────────────────────────────────────────
export const FPS = 60, TOTAL = 22 * FPS;
export const BLACK = "#080808", CHARCOAL = "#242424", IVORY = "#F4F4F0", BLUE = "#2B66FF";      // the one accent colour
export const ANTON = "Anton, sans-serif", KR = "Pretendard, sans-serif", SERIF = "'Bodoni Moda', serif";

// ── Format: the film exists upright (9:16, 1080 × 1920) and wide (16:9, 1920 × 1080) ───────────────────────────
// The composition calls setFormat() before anything is drawn; W, H, CX, CY and BLOCK then describe that screen.
// Geometry that depends on the screen is written as per(() => …): computed once for each format.
export type Format = "tall" | "wide";
export let FORMAT: Format = "tall";
export let W = 1080, H = 1920, CX = 540, CY = 960;
// The lock-ups: lines of capitals justified to one width.
export let BLOCK = { x: 130, w: 800 };
// Every sentence that is meant to be read sits inside this area (upright: clear of the Instagram UI; wide: title-safe).
export let SAFE = { top: 356, bottom: 1590, left: 64, right: 930 };
export const setFormat = (f: Format) => {
  FORMAT = f;
  if (f === "wide") { W = 1920; H = 1080; BLOCK = { x: 560, w: 800 }; SAFE = { top: 80, bottom: 1000, left: 110, right: 1810 }; }
  else { W = 1080; H = 1920; BLOCK = { x: 130, w: 800 }; SAFE = { top: 356, bottom: 1590, left: 64, right: 930 }; }
  CX = W / 2; CY = H / 2;
};
/** geometry that depends on the format: made once per format, on first use */
export const per = <T,>(make: () => T) => { const cache: Partial<Record<Format, T>> = {}; return (): T => (cache[FORMAT] ??= make()); };
/** a value for the upright film and one for the wide film */
export const pick = <T,>(tall: T, wide: T): T => (FORMAT === "wide" ? wide : tall);

// ── Time: 120 bpm at 60 fps — a beat is 30 frames, an eighth 15 ─────────────────────────────────────────────────
export const BEAT = 30;
export const SCENES = { s1: 0, s2: 180, s3: 360, s4: 540, s5: 780, s6: 1080 } as const;

// ── Motion ──────────────────────────────────────────────────────────────────────────────────────────────────────
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const linear = (t: number) => t;
export const outCubic = Easing.out(Easing.cubic);
export const inCubic = Easing.in(Easing.cubic);
export const inOutCubic = Easing.inOut(Easing.cubic);
export const outExpo = Easing.out(Easing.exp);
export const inExpo = Easing.in(Easing.exp);
export const inOutExpo = Easing.inOut(Easing.exp);
export const outQuint = Easing.out(Easing.poly(5));
export const inQuint = Easing.in(Easing.poly(5));
export const inOutQuint = Easing.inOut(Easing.poly(5));
export const outBack = Easing.out(Easing.back(1.6));
/** 0 → 1 between frames a and b */
export const ramp = (f: number, a: number, b: number, ease: (t: number) => number = linear) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: ease });
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** a pulse: 1 on frame `at`, dying away over `len` frames */
export const hit = (f: number, at: number, len = 14) => (f >= at ? 1 - ramp(f, at, at + len, outCubic) : 0);
/** a damped spring from 0 to 1 that starts on frame `at` (weight and inertia: it overshoots and settles) */
export const spring = (f: number, at: number, freq = 3.2, damp = 0.5) => {
  const t = (f - at) / FPS;
  if (t <= 0) return 0;
  const w = 2 * Math.PI * freq, wd = w * Math.sqrt(1 - damp * damp);
  return 1 - Math.exp(-damp * w * t) * (Math.cos(wd * t) + ((damp * w) / wd) * Math.sin(wd * t));
};
/** a repeatable random number 0–1 */
export const rnd = (a: number, b = 0) => { const x = Math.sin(a * 127.1 + b * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
/** colour between two hex colours */
export const tint = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(mix(v, y[i], Math.max(0, Math.min(1, t))))).join(",")})`;
};

// ── Type metrics (scripts/measure_fonts.py) ─────────────────────────────────────────────────────────────────────
const A = metrics.anton as { adv: Record<string, number>; cap: number; ascent: number; descent: number };
export const CAP = A.cap;                                   // height of a capital / a figure, in em
/** where the top of the capitals sits below the top of a line box of line-height 1, in em */
export const CAP_TOP = (1 - (A.ascent + A.descent)) / 2 + A.ascent - A.cap;
const KERN: Record<string, number> = { "Y.": -0.03125 };
/** width of a line of Anton, in em */
export const aw = (s: string) => { let w = 0; for (let i = 0; i < s.length; i++) w += (A.adv[s[i]] ?? 0.5) + (KERN[s.slice(i, i + 2)] ?? 0); return w; };
/** the font size at which a line of Anton is exactly `width` px wide */
export const fit = (s: string, width: number) => width / aw(s);
export const BODONI = metrics.bodoni as { adv: Record<string, number>; digit: number; ascent: number; descent: number };

// ── Fonts ───────────────────────────────────────────────────────────────────────────────────────────────────────
export const FONTS: [string, string, string, string][] = [
  ["Anton", "400", "normal", "Anton-Regular.woff2"],
  ["Pretendard", "300", "normal", "Pretendard-Light.woff2"],
  ["Pretendard", "400", "normal", "Pretendard-Regular.woff2"],
  ["Pretendard", "500", "normal", "Pretendard-Medium.woff2"],
  ["Pretendard", "600", "normal", "Pretendard-SemiBold.woff2"],
  ["Bodoni Moda", "400", "normal", "BodoniModa-Regular.woff2"],
  ["Bodoni Moda", "500", "normal", "BodoniModa-Medium.woff2"],
  ["Bodoni Moda", "500", "italic", "BodoniModa-MediumItalic.woff2"],
];
export const fontCss = FONTS.map(([fam, w, st, file]) => `@font-face { font-family: '${fam}'; font-weight: ${w}; font-style: ${st}; src: url('${staticFile(`fonts/${file}`)}') format('woff2'); }`).join("\n");
