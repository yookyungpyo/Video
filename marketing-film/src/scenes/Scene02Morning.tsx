import React from "react";
import { Pose, Stroke, solve } from "../art/rig";
import { Art } from "../components/Art";
import { BG } from "../design/colors";
import { INK_W, P, tr } from "../design/layout";
import { inCubic, outExpo, seg, step } from "../utils/easing";

/** SCENE 02 · 75–165 · the customer buys a fresh morning. The line has become the sun; its rays go out, and the man on
 *  the bed stretches: the arms go up from the shoulders, the head goes back. The curtains move a little. */
const low = (s: Stroke) => { let y = 0; for (let i = 1; i < s.p.length; i += 2) y += s.p[i]; return y / (s.p.length / 2) > 428; };   // the bed frame below: not shown

export const Scene02Morning: React.FC<{ f: number }> = ({ f }) => {
  if (f < 70 || f >= 172) return null;
  const p = P.p02, sw = INK_W / p.s;
  const enter = (1 - outExpo(seg(f, 72, 90))) * -1500;      // it comes down into view as the camera rises
  const exit = inCubic(seg(f, 153, 166)) * -1400;           // … and is whipped away to the left
  const up = step(f, 98, 5, 0.6);                           // the stretch
  const breathe = Math.sin((f - 98) / 11) * up;
  const pose: Pose = {
    "man.armL": { r: -36 * (1 - up) - 1.5 * breathe }, "man.armR": { r: 40 * (1 - up) + 1.5 * breathe },
    "man.head": { r: 11 * (1 - up) - 1.2 * breathe }, man: { y: 5 * (1 - up) - 0.8 * breathe },
  };
  const M = solve("p02", pose);
  const sway = 1.1 * Math.sin(f / 13);
  return (
    <g transform={`translate(${exit.toFixed(1)} ${enter.toFixed(1)})`}>
      <defs><clipPath id="room"><rect x={0} y={72 / 2.1} width={349} height={(1182 - 356) / p.s} /></clipPath></defs>
      <g transform={tr(p)}>
        <g clipPath="url(#room)">
          <Art panel="p02" layers={["room"]} d={seg(f, 76, 96)} sw={sw} fill={false} />
          <g transform={`rotate(${sway.toFixed(2)} 40 0)`}><Art panel="p02" layers={["curtL"]} d={seg(f, 76, 100)} sw={sw} fill={false} /></g>
          <g transform={`rotate(${(-sway * 0.8).toFixed(2)} 300 0)`}><Art panel="p02" layers={["curtR"]} d={seg(f, 78, 102)} sw={sw} fill={false} /></g>
          <Art panel="p02" layers={["rays"]} d={seg(f, 88, 102)} spread={0.5} order="left" sw={sw} fill={false} />
          <Art panel="p02" layers={["bed"]} d={seg(f, 78, 104)} sw={sw} fill={false} hide={low} />
          <Art panel="p02" layers={["man"]} M={M} d={seg(f, 78, 106)} spread={0.5} sw={sw} fillColor={BG} />
        </g>
      </g>
    </g>
  );
};
