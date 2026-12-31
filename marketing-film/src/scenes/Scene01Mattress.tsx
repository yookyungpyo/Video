import React from "react";
import { Art } from "../components/Art";
import { BG } from "../design/colors";
import { INK_W, P, tr } from "../design/layout";
import { inCubic, seg, swell } from "../utils/easing";

/** SCENE 01 · 0–75 · a company sells a mattress. The blue line shoots in (the camera is close on it), the camera pulls
 *  back: it is the edge of a mattress, which is drawn around it. At the end the edge lifts off and the picture drops away. */
export const Scene01Mattress: React.FC<{ f: number }> = ({ f }) => {
  if (f >= 82) return null;
  const p = P.p01, punch = 1 + 0.03 * swell(f, 30, 3);
  const drop = inCubic(seg(f, 62, 80)) * 1500;              // the camera goes up after the line
  return (
    <g transform={`translate(0 ${drop.toFixed(1)}) translate(540 800) scale(${punch.toFixed(4)}) translate(-540 -800)`}>
      <g transform={tr(p)}><Art panel="p01" layers={["mat"]} d={seg(f, 8, 34)} spread={0.45} order="left" sw={INK_W / p.s} fillColor={BG} /></g>
    </g>
  );
};
