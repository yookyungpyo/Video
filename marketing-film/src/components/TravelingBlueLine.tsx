import React from "react";
import { BLUE } from "../design/colors";
import { BLUE_W, P, at } from "../design/layout";
import { inCubic, inOut, land, mix, outCubic, outExpo, seg } from "../utils/easing";
import { GRID, spreadAt } from "../utils/timeline";
import { N, Pt, blueOf, circle, line, morph, relax, resample, reverse, toPath } from "../utils/pathUtils";
import { widthOf } from "../design/typography";

/** THE LINE. One blue line runs through the whole film: the edge of the mattress, the sun, an underline, a shoelace,
 *  the running track, a circle, the lens, the camera strap, the photo frame — one shape after the other, always the same
 *  150 points, so every change is a movement of the line itself and never a cut. (From scene 08 the two ropes of the knot
 *  take over: components/Knot.tsx.) */
const dist = (a: Pt[], b: Pt[]) => a.reduce((n, p, i) => n + Math.hypot(p[0] - b[i][0], p[1] - b[i][1]), 0);
/** the orientation of b that is nearer to a (so a morph does not turn the line inside out) */
const like = (a: Pt[], b: Pt[]) => (dist(a, b) <= dist(a, reverse(b)) ? b : reverse(b));
const ltr = (p: Pt[]) => (p[0][0] <= p[p.length - 1][0] ? p : reverse(p));
const shape = (panel: keyof typeof P, i = 0) => resample(relax(blueOf(panel, P[panel])[i], 3));

export const UL_Y = 1438;
export const SHAPES = (() => {
  const mattress = ltr(shape("p01"));
  const sun = like(mattress, shape("p02"));
  const wUL = widthOf("개운한 아침", 108);
  const underline = line(80, UL_Y, 80 + wUL, UL_Y);
  const wide = line(-80, UL_Y, 1160, UL_Y);
  const lace = (() => { const l = shape("p03"); return l[0][1] <= l[N - 1][1] ? l : reverse(l); })();   // from the eyelets down to the loose end
  const m = lace[Math.floor(N * 0.42)];
  const taut = lace.map((p, i) => { const u = i / (N - 1); if (u < 0.42) return p; const v = (u - 0.42) / 0.58; return [mix(p[0], mix(m[0], 1180, v), 0.9), mix(p[1], mix(m[1], m[1] + 60, v), 0.9)] as Pt; });
  const tr0 = ltr(shape("p04")), a = tr0[0], b = tr0[N - 1], da: Pt = [tr0[6][0] - a[0], tr0[6][1] - a[1]], db: Pt = [b[0] - tr0[N - 7][0], b[1] - tr0[N - 7][1]];
  const track = resample([[a[0] - da[0] * 9, a[1] - da[1] * 9], ...tr0, [b[0] + db[0] * 9, b[1] + db[1] * 9]]);   // the track runs on past both edges of the frame
  const big = circle(540, 770, 330, 150, 360);
  const [lx, ly] = at(P.p05, 262, 248);
  const lens = circle(lx, ly, 84 * P.p05.s, 150, 360);
  const strap = like(lens, shape("p05"));
  const frame = like(strap, shape("p06"));
  const stub = line(380, GRID.rows[1], 485, GRID.rows[1]);
  return { mattress, sun, underline, wide, lace, taut, track, big, lens, strap, frame, stub };
})();

type Key = { f: number; s: Pt[]; e?: (t: number) => number; bulge?: Pt };   // e and bulge describe the move that ARRIVES at this key
const K: Key[] = [
  { f: 0, s: SHAPES.mattress }, { f: 58, s: SHAPES.mattress },
  { f: 88, s: SHAPES.sun, e: (t) => land(inOut(t), 0.02), bulge: [240, -160] }, { f: 126, s: SHAPES.sun },
  { f: 141, s: SHAPES.underline, e: (t) => land(t, 0.03), bulge: [-60, 80] }, { f: 153, s: SHAPES.underline },
  { f: 159, s: SHAPES.wide, e: inCubic }, { f: 178, s: SHAPES.lace, e: outExpo, bulge: [260, -120] }, { f: 224, s: SHAPES.lace },
  { f: 235, s: SHAPES.taut, e: inOut }, { f: 252, s: SHAPES.track, e: (t) => land(outExpo(t), 0.03), bulge: [0, -140] }, { f: 328, s: SHAPES.track },
  { f: 345, s: SHAPES.big, e: inOut }, { f: 358, s: SHAPES.lens, e: outCubic }, { f: 374, s: SHAPES.lens },
  { f: 394, s: SHAPES.strap, e: (t) => land(inOut(t), 0.03) }, { f: 420, s: SHAPES.strap },
  { f: 448, s: SHAPES.frame, e: (t) => land(inOut(t), 0.025) }, { f: 538, s: SHAPES.frame },
  { f: 556, s: SHAPES.stub, e: inOut }, { f: 900, s: SHAPES.stub },
];
/** the line at a frame (before the camera) */
export const lineAt = (f: number): Pt[] => {
  let i = 0; while (i < K.length - 2 && f >= K[i + 1].f) i++;
  const a = K[i], b = K[i + 1], t = (b.e ?? inOut)(seg(f, a.f, b.f));
  let p = a.s === b.s ? a.s : morph(a.s, b.s, t, b.bulge);
  if (f >= 394 && f < 420) { const sw = 7 * Math.exp(-(f - 394) / 14) * Math.sin((f - 394) / 3.2); p = p.map((q, j) => [q[0] + sw * Math.sin((Math.PI * j) / (N - 1)), q[1]] as Pt); }   // the strap swings out
  if (f >= 304 && f < 322) { const u = (f - 304) / 18; p = p.map((q, j) => { const x = j / (N - 1) - (0.35 + 0.6 * u); return [q[0], q[1] - 16 * (1 - u) * Math.exp(-x * x * 260)] as Pt; }); }    // a wave runs up the track
  if (f >= 618) { const dx = -spreadAt(f); p = p.map((q) => [q[0] + dx, q[1]] as Pt); }        // scene 07: the two sides step apart
  return p;
};
export const TravelingBlueLine: React.FC<{ f: number }> = ({ f }) => {
  if (f >= 668) return null;
  const head = f < 9 ? outExpo(seg(f, 0, 9)) : 1;           // frame 0: the line shoots in
  const draw = (g: number, o: number, key: string) => {
    if (g < 0) return null;
    const p = lineAt(g), n = Math.max(2, Math.round((g < 9 ? 0.06 + 0.94 * outCubic(seg(g, -0.5, 8.5)) : 1) * (N - 1)));
    return <path key={key} d={toPath(p.slice(0, n + 1))} fill="none" stroke={BLUE} strokeWidth={BLUE_W} strokeLinecap="round" strokeLinejoin="round" opacity={o} />;
  };
  const now = lineAt(f), before = lineAt(Math.max(0, f - 1));
  const speed = now.reduce((n, p, i) => n + Math.hypot(p[0] - before[i][0], p[1] - before[i][1]), 0) / N + (f < 9 ? 40 : 0);
  const trail = Math.min(1, speed / 26);
  void head;
  return (
    <g>
      {trail > 0.12 ? draw(f - 2, 0.1 * trail, "t2") : null}
      {trail > 0.12 ? draw(f - 1, 0.22 * trail, "t1") : null}
      {draw(f, 1, "l")}
    </g>
  );
};
