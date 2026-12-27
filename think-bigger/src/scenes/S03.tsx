import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { about, slideIn, slideOut } from "../components/Stage";
import { seg, smooth, swell } from "../components/motion";
import { W, place } from "../config/tokens";
import { PAN } from "./S02";

/** SCENE 03 · 00:05–00:07 · design. The hand with the pen moves, and what it touches is there: frames, a picture, lines. */
export const S03: React.FC<{ f: number }> = ({ f }) => {
  if (f < 292 || f >= 427) return null;
  const make = seg(f, 308, 392);                            // the layout is drawn
  const busy = smooth(seg(f, 304, 312)) * (1 - smooth(seg(f, 392, 402)));
  const pose: Pose = {
    "man.hand": { x: busy * (9 * Math.sin((f / 13) * Math.PI * 2) + 4 * Math.sin((f / 5) * Math.PI * 2)), y: busy * (6 * Math.sin((f / 9) * Math.PI * 2 + 1) - 3), r: busy * 4 * Math.sin((f / 11) * Math.PI * 2) },
    "man.head": { r: 1.6 * Math.sin(f / 8) * busy - 1 },
  };
  const M = solve("p03", pose);
  const snap = 1 + 0.035 * swell(f, 394, 3);                // done: it snaps into place
  return (
    <g transform={`${slideIn(f, 300, PAN, 14)} ${slideOut(f, 420, PAN, 12)} ${about(W / 2, 1300, 1 + 0.04 * smooth(seg(f, 306, 420)))}`}>
      <g transform={place}>
        <Art panel="p03" layers={["screen"]} fill={false} />
        <g transform={about(240, 260, snap)}><Art panel="p03" layers={["ui"]} d={make} spread={0.16} order="left" fill={false} /></g>
        <Art panel="p03" layers={["man"]} M={M} fill={false} />
      </g>
    </g>
  );
};
