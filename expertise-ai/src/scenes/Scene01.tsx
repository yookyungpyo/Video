import React from "react";
import { BLUE, H, INK, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Cutout } from "../components/Character";
import { Flash, Move } from "../components/Transitions";
import { EASE, drop, hit, mix, ramp, shake, squash } from "../components/motion";

/** 01 — THE HOOK.  The two rush in from both sides, back to back; a black bar slams down between them just before
 *  they collide, the camera punches in, and a black slab drops with the line. The bar then swallows the screen. */
export const Scene01: React.FC<{ f: number }> = ({ f }) => {
  const inS = ramp(f, 0, 7, EASE.expoOut), inJ = ramp(f, 1, 8, EASE.expoOut);
  const xs = mix(-520, 262, inS), xj = mix(W + 520, 806, inJ);
  const vs = f < 8 ? xs - mix(-520, 262, ramp(f - 1, 0, 7, EASE.expoOut)) : 0, vj = f < 9 ? xj - mix(W + 520, 806, ramp(f - 1, 1, 8, EASE.expoOut)) : 0;
  const [sqx, sqy] = squash(f, 7, 0.1), [jqx, jqy] = squash(f, 8, 0.1);
  const recoil = hit(f, CUE.danger, 12), hop = hit(f, CUE.two, 8);
  const breathe = 1 + 0.01 * Math.sin(f * 0.21);
  const bar = ramp(f, CUE.divider, CUE.divider + 3, EASE.expoOut), cover = ramp(f, CUE.cover, CUE.cover + 8, EASE.expoIn);
  const sh = shake(f, 14 * hit(f, CUE.divider + 1, 7) + 12 * hit(f, CUE.danger, 9), 1);
  const slabY = drop(f, 15, 900, 5);
  return (
    <Move zoom={1 + 0.09 * hit(f, CUE.divider + 1, 9) + 0.05 * hit(f, CUE.danger, 8)} at={[540, 1280]} dx={sh[0]} dy={sh[1]}>
      <div style={{ position: "absolute", left: -60, top: -60, width: 600, height: H + 120, background: BLUE }} />
      <div style={{ position: "absolute", left: 540, top: -60, width: 600, height: H + 120, background: WHITE }} />
      <Cutout name="senior_stand" x={xs - 14 * recoil} y={1940 - 26 * hop} scale={0.72} sx={sqx} sy={sqy * breathe} rot={-2.5 * recoil} smear={vs} />
      <Cutout name="junior_stand" x={xj + 14 * recoil} y={1946 - 30 * hit(f, CUE.two + 2, 8)} scale={0.72} sx={jqx} sy={jqy * (2 - breathe)} rot={2.5 * recoil} smear={vj} />
      {/* the divider: slams down the middle, later swallows everything */}
      <div style={{ position: "absolute", left: 540 - mix(19, 640, cover), top: H / 2 - (H / 2 + 80) * bar, width: mix(38, 1280, cover), height: (H + 160) * bar, background: INK }} />
      {/* the slab the line stands on */}
      <div style={{ position: "absolute", left: -60, top: -700 + slabY, width: W + 120, height: 1500, background: INK }} />
      <Flash a={f === CUE.divider + 1 ? 0.9 : f === CUE.divider + 2 ? 0.4 : 0} />
      <Flash a={f === CUE.danger ? 0.85 : f === CUE.danger + 1 ? 0.5 : f === CUE.danger + 2 ? 0.2 : 0} tone="blue" />
    </Move>
  );
};
