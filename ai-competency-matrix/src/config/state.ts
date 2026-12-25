import { inCubic, inOut, mix, outCubic, ring, seg, smooth, step } from "../components/motion";
import { Key, T } from "./tokens";

/** Everything the data graphics show is a function of the frame and lives here, so that the picture,
 *  the transitions and the sound read the same numbers. */

export const BIG = { cx: 540, cy: 1140, S: 620 };       // the matrix as the stage (scenes 1, 7, 10)
export const MINI = { cx: 806, cy: 1462, S: 168 };      // the matrix as the navigator in the data panel

/** 0 = navigator in the panel, 1 = full matrix */
export const bigness = (f: number) =>
  f < 90 ? 1
  : f < T.s07.grow[0] ? 0
  : f < T.s08.shrink[0] ? inOut(seg(f, T.s07.grow[0], T.s07.grow[1]))
  : f < T.s10.shrink[0] ? 1 - inOut(seg(f, T.s08.shrink[0], T.s08.shrink[1]))
  : inOut(seg(f, T.s10.shrink[0], T.s10.shrink[1]));

export type Pose = { cx: number; cy: number; S: number; k: number };
export const pose = (f: number): Pose => {
  const k = bigness(f);
  return { cx: mix(MINI.cx, BIG.cx, k), cy: mix(MINI.cy, BIG.cy, k), S: MINI.S * Math.pow(BIG.S / MINI.S, k), k };
};
/** radius of a field's disc, and how far the discs sit above the middle of their field (room for the name below) */
export const discR = (p: { S: number; k?: number }) => mix(0.185, 0.165, p.k ?? 0) * p.S;
export const liftOf = (p: { S: number; k?: number }) => (p.k ?? 0) * 0.04 * p.S;
export const cellOf = (p: { cx: number; cy: number; S: number }, key: Key): [number, number] =>
  [p.cx + (key[1] === "r" ? 1 : -1) * p.S / 4, p.cy + (key[0] === "b" ? 1 : -1) * p.S / 4];

/** when each field lights up in its colour */
export const LIT: Record<Key, number> = { tl: T.s03.activate, br: T.s05.glitch[0], bl: T.s06.disc + 12, tr: T.s09.wave[0] };

/** the two gauges, 0 … 1 */
export const gauges = (f: number) => {
  const c2 = T.s02.checks;
  let work = c2.reduce((n, at) => n + 0.215 * step(f, at + 2, 2.6, 0.6), 0);
  work = mix(work, 0.16, inOut(seg(f, T.s04.down[0], T.s04.down[1])));
  work = mix(work, 0.12, inOut(seg(f, T.s06.drain[0], T.s06.drain[1])));
  work = mix(work, 0.97, step(f, T.s08.rise[0], 7, 0.75));
  let ai = 0.12 * outCubic(seg(f, T.s02.bubble[0], T.s02.bubble[1])) + 0.07 * ring(f, T.s02.slash, 7, 5);
  ai = mix(ai, 0.92, step(f, T.s04.up, 3.4, 0.5));
  ai = mix(ai, 0.12, inOut(seg(f, T.s06.drain[0] + 4, T.s06.drain[1] + 4)));
  ai = mix(ai, 0.97, step(f, T.s08.rise[0] + 2, 7, 0.75));
  const max = step(f, T.s09.wave[0] + 3, 3, 0.6);
  return { work: mix(work, 1, max), ai: mix(ai, 1, max) };
};

/** how much of the data panel is there */
export const hudShow = (f: number) =>
  f < T.s07.grow[0] ? smooth(seg(f, T.s02.hud[0], T.s02.hud[1]))
  : f < T.s08.shrink[0] ? 1 - smooth(seg(f, T.s07.grow[0], T.s07.grow[0] + 10))
  : f < T.s10.shrink[0] ? smooth(seg(f, T.s08.shrink[0] + 6, T.s08.shrink[1] + 6))
  : 1 - smooth(seg(f, T.s10.shrink[0], T.s10.shrink[0] + 10));

/** the field the story is in (the navigator's marker), as a position between fields */
export const focus = (f: number): { a: Key; b: Key; t: number; o: number } => {
  if (f < T.s04.pan[0] + 3) return { a: "tl", b: "tl", t: 0, o: smooth(seg(f, 100, 108)) };
  if (f < T.s06.pan[0] + 3) return { a: "tl", b: "br", t: inOut(seg(f, T.s04.pan[0] + 3, T.s04.pan[0] + 13)), o: 1 };
  if (f < T.s07.grow[0]) return { a: "br", b: "bl", t: inOut(seg(f, T.s06.pan[0] + 3, T.s06.pan[0] + 13)), o: 1 };
  if (f < T.s08.shrink[1]) return { a: "bl", b: "tr", t: 1, o: 0 };
  if (f < T.s10.shrink[0]) return { a: "tr", b: "tr", t: 0, o: smooth(seg(f, T.s08.shrink[1], T.s08.shrink[1] + 8)) };
  return { a: "tr", b: "tr", t: 0, o: 0 };
};

/** the blue that floods the screen when the last field lights up, and folds back into that field: a circle */
export const blue = (f: number): { x: number; y: number; r: number } | null => {
  const a = T.s09.wave, b = T.s10.shrink;
  if (f < a[0] || f >= b[1]) return null;
  const FAR = 1900;
  if (f < b[0]) { const [x, y] = cellOf(MINI, "tr"); return { x, y, r: discR(MINI) * Math.pow(FAR / discR(MINI), outCubic(seg(f, a[0], a[1]))) }; }
  const p = pose(f), [x, y] = cellOf(p, "tr"), t = inCubic(seg(f, b[0], b[1] - 2));
  return { x, y: y - liftOf(p), r: FAR * Math.pow(discR(p) / FAR, smooth(seg(f, b[0], b[1] - 1)) * 0.999 + 0.001 * t) };
};
