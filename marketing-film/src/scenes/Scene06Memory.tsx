import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { BG } from "../design/colors";
import { INK_W, P, tr } from "../design/layout";
import { inOut, mix, outCubic, seg } from "../utils/easing";
import { GRID, T } from "../utils/timeline";

/** SCENE 06 · 420–555 · the customer buys a moment that will not come again. The strap has become the frame of a
 *  photograph. Inside it, slowly, a father lifts his daughter; at the top everything stands still for a moment —
 *  that is the picture. Then the frame comes apart and the two of them become small: one of six things. */
export const FAM_SLOT: [number, number] = [GRID.right, GRID.rows[2]];
const C: [number, number] = [P.p06.ox + 178 * P.p06.s, P.p06.oy + 212 * P.p06.s];

export const Scene06Memory: React.FC<{ f: number }> = ({ f }) => {
  if (f < 430 || f >= 555) return null;
  const p = P.p06, sw = INK_W / p.s;
  const t = f < T.freeze ? f : f < T.freeze + 14 ? T.freeze : f - 14;      // the moment that holds
  const lift = outCubic(seg(f, 452, T.freeze));
  const y = 20 * (1 - lift) + 0.9 * Math.sin(t / 9), r = -5 * (1 - lift) + 0.5 * Math.sin(t / 12);
  const pose: Pose = { girl: { y, r }, "girl.pony": { r: 7 * Math.sin(t / 6) + 8 * (1 - lift) }, "arms.tip": { y, r: r * 0.5 } };
  const M = solve("p06", pose);
  const small = inOut(seg(f, 538, 555)), k = mix(1, 0.36, small);
  const d = seg(f, 436, 486);
  return (
    <g transform={`translate(${mix(C[0], FAM_SLOT[0], small).toFixed(1)} ${mix(C[1], FAM_SLOT[1], small).toFixed(1)}) scale(${k.toFixed(4)}) translate(${-C[0]} ${-C[1]})`}>
      <g transform={tr(p)}>
        <Art panel="p06" layers={["dad"]} M={M} d={d} spread={0.5} sw={sw / Math.sqrt(k)} fillColor={BG} />
        <Art panel="p06" layers={["girl"]} M={M} d={seg(f, 444, 492)} spread={0.5} sw={sw / Math.sqrt(k)} fillColor={BG} />
        <Art panel="p06" layers={["arms"]} M={M} d={seg(f, 440, 480)} spread={0.5} sw={sw / Math.sqrt(k)} fillColor={BG} />
      </g>
    </g>
  );
};
