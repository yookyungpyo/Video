import { inCubic, inExpo, inOut, land, mix, outCubic, seg, swell } from "./easing";

/** The nine scenes (frames at 30 fps; start included, end excluded). */
export const S = { s1: 0, s2: 75, s3: 165, s4: 240, s5: 345, s6: 420, s7: 555, s8: 675, s9: 765, end: 900 };
/** moments other parts hang on */
export const T = { pass: 304, shutter: 414, freeze: 500, differ: 628, knot: 717, tight: 735, word: 822 };

/** The camera: one zoom about a point, for the whole film. Scenes and the blue line share it; type does not. */
type Move = [number, number, number, number, number, number, (t: number) => number];   // from, to, cx, cy, k0, k1, ease
const MOVES: Move[] = [
  [8, 26, 630, 865, 3.4, 1, (t) => land(t, 0.02)], [26, 58, 540, 800, 1, 1.03, inOut], [58, 76, 540, 800, 1.03, 1, inOut],          // 01 macro on the blue edge, then back
  [86, 150, 540, 700, 1.06, 1, outCubic],                                                       // 02 the room opens
  [165, 178, 577, 600, 2.3, 2.3, inOut], [178, 193, 577, 600, 2.3, 1, (t) => land(t, 0.02)],   // 03 macro on the laces, snap out
  [336, 345, 540, 770, 1, 1.6, inCubic], [345, 358, 540, 770, 1.6, 1, outCubic],               // 04 → 05 into the circle
  [498, 514, 540, 760, 1, 1.035, inOut], [514, 540, 540, 760, 1.035, 1.035, inOut],            // 06 the moment holds
  [648, 668, 540, 730, 1, 7, inExpo], [668, 675, 540, 730, 7, 7, inOut],                       // 07 into the gap
  [750, 765, 540, 813, 1, 2.4, inCubic], [765, 792, 540, 760, 2.4, 1, (t) => land(t, 0.015)],  // 08 → 09 into the knot, out to the whole
];
/** scene 07: the grid — two columns, three rows */
export const GRID = { left: 215, right: 850, rows: [490, 730, 970], scale: 2.2 };
/** scene 07: how far each side has stepped away from the middle (px) */
export const spreadAt = (f: number) => 70 * land(seg(f, T.differ, T.differ + 9), 0.03);
export const cameraAt = (f: number) => {
  if (f < 8) {                                               // frame 0: close on the line, travelling with its head to the corner where it turns
    const u = outCubic(f / 8), cx0 = mix(250, 630, u), cy0 = mix(770, 865, u);
    return { k: 3.4, transform: `translate(${mix(420, 630, u).toFixed(2)} ${mix(900, 865, u).toFixed(2)}) scale(3.4) translate(${(-cx0).toFixed(2)} ${(-cy0).toFixed(2)})` };
  }
  let cx = 540, cy = 760, k = 1;
  for (const [a, b, x, y, k0, k1, e] of MOVES) if (f >= a && f < b) { cx = x; cy = y; k = mix(k0, k1, e(seg(f, a, b))); }
  k *= 1 + 0.1 * swell(f, T.pass, 2) * (f < T.pass + 8 ? 1 : 0) + 0.03 * swell(f, T.tight, 2) * (f < T.tight + 8 ? 1 : 0);
  const shake = f >= T.tight && f < T.tight + 8 ? 5 * Math.sin((f - T.tight) * 2.4) * Math.exp(-(f - T.tight) / 2.5) : 0;
  return { k, transform: `translate(${(cx + shake).toFixed(2)} ${cy}) scale(${k.toFixed(4)}) translate(${-cx} ${-cy})` };
};
