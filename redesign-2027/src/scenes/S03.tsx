import React from "react";
import { Mat, Pose, Reach, Stroke, apply, boneId, solve, trs } from "../art/rig";
import { Art } from "../components/Art";
import { Line, Mirror, WipeClip, matStr, placeM, slideOut } from "../components/Stage";
import { WHITE } from "../config/tokens";
import { cut23 } from "./cuts";
import { mul } from "../art/rig";
import { inOut, mix, ring, seg, smooth, swell } from "../components/motion";

/** SCENE 03 · 00:10–00:15 · up the steep part together: one reaches down, one is pulled up, one follows on his own hold.
 *  The picture is the storyboard pose at the moment the hands meet; before it the arms are apart, after it she is pulled up. */
const S = 3.1, OX = 520, OY = -25;
const T0 = 600;
/** speed ramp: the action runs at full speed, drops to an eighth around the moment the hands meet, and picks up again */
const A = 96, B = 172, DIP = 0.88;
export const tau = (t: number) => {
  if (t <= A) return t;
  if (t >= B) return A + (B - A) * (1 - DIP / 2) + (t - B);
  const u = t - A, L = B - A;
  return A + u - DIP * (u / 2 - (L / (4 * Math.PI)) * Math.sin((2 * Math.PI * u) / L));
};
const MEET = tau((A + B) / 2);                       // action time of the grip
const UP: [number, number] = [6, -8.5];              // how far she is pulled up (panel pixels)
const LOW: [number, number] = [-3, 4];               // where she starts from
const WRIST: [number, number] = [236, 137];          // where the two wrists meet in the drawing
/** The third climber does not touch her: he is set lower on the slope, a clear step behind, his hand on a hold of his own.
 *  That rock stands where her leg stood in the drawing, so his lines end at it as they ended at her. */
const MX = -52, MY = 40;
const HOLD: number[][] = [[47, 392], [53, 370], [59, 349], [64, 331], [69.5, 317], [74.5, 308], [81, 301], [90, 297.5], [100, 298.5], [108, 303], [114, 311], [121, 320], [131, 327], [141, 335], [149, 346], [153, 362], [156, 392]];
const CRACKS: number[][][] = [[[88, 310], [93, 323], [91, 338]], [[112, 326], [117, 342], [115, 356]], [[134, 340], [138, 354]]];
/** two short rock lines that stood between the two figures in the drawing and would now hang in the air */
const loose = (st: Stroke) => { let x = 0, y = 0; for (let k = 0; k < st.p.length; k += 2) { x += st.p[k]; y += st.p[k + 1]; } x /= st.p.length / 2; y /= st.p.length / 2; return x > 104 && x < 136 && y > 222 && y < 300; };
/** his hand lies on that hold: it is drawn once more on top of the rock, with its own white under it */
const HAND: number[][] = [[126, 265], [127.5, 252], [129, 246], [134, 241.5], [140, 242], [143.5, 247], [142.5, 255], [139, 263], [133.5, 268], [128, 268.5]];
const isHand = (st: Stroke) => { for (let k = 0; k < st.p.length; k += 2) if (st.p[k] < 121.5 || st.p[k + 1] > 270.5) return false; return true; };
/** where his hand was, her leg had no line of its own: this closes it */
const THIGH: number[][] = [[124.4, 245.5], [125.6, 252], [128.4, 259.5], [131.6, 264.6], [135, 268]];

/** panel 03 → screen: a slow push that rises with the pull, and a breath of roll when the hands meet */
export const view03 = (f: number): Mat => {
  const t = f - T0, k = tau(t);
  const cam = 1 + 0.05 * smooth(seg(t, 40, 300)), roll = (-0.9 * swell(k, MEET - 6, 12) * Math.PI) / 180;
  const cx = OX + 229 * S, cy = OY + 150 * S, dy = mix(14, -18, smooth(seg(t, 0, 300)));
  const co = Math.cos(roll) * cam, si = Math.sin(roll) * cam;
  return mul([co, si, -si, co, cx - (co * cx - si * cy), cy + dy - (si * cx + co * cy)], placeM(OX, OY, S));
};

export const S03: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  const w = cut23(f);
  if (w.e <= 0 || t > 324) return null;
  const k = tau(t);
  const a = inOut(seg(k, 26, MEET));                 // the approach: 0 apart → 1 hands meet (the drawn pose)
  const p = inOut(seg(k, MEET + 5, MEET + 86));      // the pull
  const brace = swell(k, MEET + 2, 9);               // he sinks a little before he pulls
  const wx = (1 - a) * LOW[0] + p * UP[0], wy = (1 - a) * LOW[1] + p * UP[1];
  const lift = smooth(seg(p, 0.35, 1));              // her trailing foot leaves the ground
  const sway = Math.sin(k / 9) * (1 - a * 0.6);
  const pose: Pose = {
    "W.root": { x: wx, y: wy, r: -1 * (1 - a) + 0.8 * p },
    "W.arm": { r: 18 * (1 - a) },
    "W.head": { r: -5 * (1 - a) + 2 * p + 0.8 * sway },
    "W.pony": { r: 6 * sway + 10 * ring(k, MEET + 8, 26, 18) },
    "W.footL": { world: trs(116, 341, -8 * lift, 1, 1, 4 * lift, -7 * lift) },
    "T.torso": { r: 7 * (1 - a) - 1.4 * brace + 4 * p },
    "T.head": { r: -4 * (1 - a) - 2 * p },
    "M.root": { x: MX, y: MY },
    "M.head": { r: 3 * (1 - a) - 4 * p + 0.6 * sway },
  };
  const legs: Reach[] = [
    { up: "W.thighR", low: "W.shinR", tip: [205, 274], to: [205, 274] },
    { up: "W.thighL", low: "W.shinL", tip: [116, 341], to: [116 + 4 * lift, 341 - 7 * lift] },
  ];
  // her wrist is where her body and arm put it; his hand comes to it (until they meet it hangs back, drawn in towards him)
  const hersAt = apply(solve("p03", pose, legs)[boneId("p03", "W.arm")], WRIST[0], WRIST[1]);
  const back = 1 - a;
  const grip: [number, number] = [mix(hersAt[0], WRIST[0] + 7, back), mix(hersAt[1], WRIST[1] - 7, back)];
  const reach: Reach[] = [...legs, { up: "T.uarm", low: "T.farm", tip: WRIST, to: grip }];
  const M = solve("p03", pose, reach);
  // the clasped hands are one drawn shape: until they meet, each arm carries its own copy of it
  const clasp = boneId("p03", "clasp");
  const hers: Mat[] = [...M]; hers[clasp] = M[boneId("p03", "W.arm")];
  const his: Mat[] = [...M]; his[clasp] = a < 0.999 ? M[boneId("p03", "T.hand")] : hers[clasp];
  const rays = seg(k, MEET - 2, MEET + 22);
  return (
    <g clipPath={w.e < 1 ? "url(#c23n)" : undefined}>
      {w.e < 1 ? <WipeClip id="c23n" w={w} side="new" /> : null}
      <g transform={slideOut(f, 900, [0, 1080], 46)}>
        <g transform={matStr(view03(f))}>
          <Art panel="p03" layers={["bg"]} hide={loose} />
          <Mirror at={358}><Art panel="p03" layers={["bg"]} /></Mirror>
          <Art panel="p03" layers={["T"]} M={M} />
          <Art panel="p03" layers={["clasp"]} M={his} fill={false} />
          <Art panel="p03" layers={["M"]} M={M} />
          <Art panel="p03" layers={["W"]} M={M} />
          <g transform={matStr(M[boneId("p03", "W.root")])}><Line pts={THIGH} /></g>
          <path d={HOLD.map((q, i) => `${i ? "L" : "M"}${q[0]} ${q[1]}`).join("") + "Z"} fill={WHITE} />
          <Line pts={HOLD} />
          {CRACKS.map((c, i) => <Line key={i} pts={c} />)}
          <path d={HAND.map((q, i) => `${i ? "L" : "M"}${q[0] + MX} ${q[1] + MY}`).join("") + "Z"} fill={WHITE} />
          <Art panel="p03" layers={["M"]} M={M} hide={(st) => !isHand(st)} fill={false} />
          {a < 0.999 ? <Art panel="p03" layers={["clasp"]} M={hers} fill={false} /> : null}
          <Art panel="p03" layers={["rays"]} d={rays} fill={false} />
        </g>
      </g>
    </g>
  );
};
