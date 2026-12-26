import React from "react";
import { Mat, Pose, Reach, apply, boneId, solve, trs } from "../art/rig";
import { Art } from "../components/Art";
import { Mirror, Place, matStr, placeM, slideOut } from "../components/Stage";
import { mul } from "../art/rig";
import { inOut, mix, ring, seg, smooth, swell } from "../components/motion";

/** SCENE 03 · 00:10–00:15 · up the steep part together: one climbs, one reaches down, one pushes from below.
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
  if (t < -20 || t > 324) return null;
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
    "M.root": { x: 1.5 * p - 1 * (1 - a), y: -3.5 * p + 2 * (1 - a) },
    "M.torso": { r: -2 * (1 - a) + 3 * p },
    "M.head": { r: 2.5 * (1 - a) - 3.5 * p },
  };
  const legs: Reach[] = [
    { up: "W.thighR", low: "W.shinR", tip: [205, 274], to: [205, 274] },
    { up: "W.thighL", low: "W.shinL", tip: [116, 341], to: [116 + 4 * lift, 341 - 7 * lift] },
    { up: "M.uarm", low: "M.farm", tip: [127, 256], to: [127 + wx, 256 + wy] },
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
  const draw = seg(t, 2, 56);
  const land = t >= 30 ? 1 : 0;                      // the rock arrives as the lines of the boxes (scene 02 morphs into it)
  const rays = seg(k, MEET - 2, MEET + 22);
  return (
    <g transform={slideOut(f, 900, [0, 1080], 46)}>
      <g transform={matStr(view03(f))}>
        <Art panel="p03" layers={["bg"]} d={land} order="bottom" />
        <Mirror at={358}><Art panel="p03" layers={["bg"]} d={seg(t, 14, 70)} order="bottom" /></Mirror>
        <Art panel="p03" layers={["T"]} M={M} d={draw} />
        <Art panel="p03" layers={["clasp"]} M={his} d={draw} fill={false} />
        <Art panel="p03" layers={["W"]} M={M} d={draw} />
        {a < 0.999 ? <Art panel="p03" layers={["clasp"]} M={hers} d={draw} fill={false} /> : null}
        <Art panel="p03" layers={["M"]} M={M} d={draw} />
        <Art panel="p03" layers={["rays"]} d={rays} fill={false} />
      </g>
    </g>
  );
};
