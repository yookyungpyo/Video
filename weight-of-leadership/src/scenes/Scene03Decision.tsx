import React from "react";
import { RED, T } from "../config";
import { Cam, Cut, Ink, Svg, inExpo, shake } from "../components/kit";
import { mix, outCubic, outExpo, ring, seg, smooth } from "../motion";
import { FINGER } from "./Scene02Ripple";

/** 03 · 150–210 · THE DECISION. The ring has become a straight line — and leaves. An arm comes up from below, draws
 *  back for an instant, and points: on that frame everything stops, and the line goes out from the fingertip. */
const SC = 3, OX = -30, OY = 1950 - 498 * SC, U: [number, number] = [0.8415, -0.5403], [FX, FY] = FINGER;
export const DIR = U;

export const Scene03: React.FC<{ f: number }> = ({ f }) => {
  if (f < 150 || f >= 211) return null;
  const g = f >= T.decide && f < T.decide + 2 ? T.decide : f;                          // two frames of nothing moving
  const d = g < 174 ? mix(-1000, -34, outExpo(seg(g, 157, 174))) : g < 183 ? mix(-34, -78, smooth(seg(g, 174, 181))) : mix(-78, 0, inExpo(seg(g, 183, 186))) + 12 * ring(g, T.decide + 1, 7, 5);
  const leave = inExpo(seg(f, 150, 157)), fire = outExpo(seg(g, T.decide, T.decide + 5)), [sx, sy] = shake(f, T.decide, 20, 12);
  const zoom = 1 + 0.32 * outCubic(seg(f, 189, 204)), go = inExpo(seg(f, 203, 211));
  return (
    <Cam id="mb3" ax={FX} ay={FY} px={FX + sx * U[0] - U[0] * 1800 * go} py={FY + sy * 0.5 - U[1] * 1800 * go} k={zoom} blur={[46 * go, 28 * go]}>
      <Svg>
        {f < 158 ? <line x1={FX - U[0] * 1500 + U[0] * 3200 * leave} y1={FY - U[1] * 1500 + U[1] * 3200 * leave} x2={FX + U[0] * 1700} y2={FY + U[1] * 1700} stroke={RED} strokeWidth={mix(9, 4, leave)} strokeLinecap="round" /> : null}
        <Cut name="hand" ox={OX} oy={OY} s={SC} t={`translate(${(U[0] * d).toFixed(2)} ${(U[1] * d).toFixed(2)})`} />
        {g >= T.decide ? <line x1={FX + U[0] * 8} y1={FY + U[1] * 8} x2={FX + U[0] * (8 + 1500 * fire)} y2={FY + U[1] * (8 + 1500 * fire)} stroke={RED} strokeWidth={mix(15, 5.5, outCubic(seg(g, T.decide, T.decide + 10)))} strokeLinecap="round" /> : null}
        <Ink f={g} at={T.decide} x={FX + 6} y={FY - 4} n={16} seed={21} speed={17} grav={0.45} cone={1.5} dir={-0.57} />
        <Ink f={g} at={T.decide} x={FX + 6} y={FY - 4} n={8} seed={27} color={RED} speed={24} grav={0.2} cone={0.5} dir={-0.57} />
      </Svg>
    </Cam>
  );
};
