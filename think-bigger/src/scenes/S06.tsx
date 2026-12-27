import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Line, camAt } from "../components/Stage";
import { inOut, mix, seg, smooth } from "../components/motion";
import { LINE, PS, place } from "../config/tokens";
import { BOX, boxAt } from "./S05";

/** SCENE 06 · 00:11–00:14 · it used to take a hundred. The small rectangle folds into one line — and out of that line
 *  come people, one after the other; the camera travels along them, then the building they build, then the one who watches. */
export const camOf = (f: number) => camAt(f, [[676, 330, 1130, 1.5], [716, 330, 1130, 1.5], [806, 540, 960, 1.0], [840, 540, 960, 1.0]], 0);

export const S06: React.FC<{ f: number }> = ({ f }) => {
  if (f < 660 || f >= 840) return null;
  const b = boxAt(1, smooth(seg(f, 630, 676))), w = 330 * PS * b.k, h = 464 * PS * b.k;
  const fold = inOut(seg(f, 662, 676));                     // the rectangle closes to its bottom edge
  const run = inOut(seg(f, 674, 692));                      // … which runs out to both sides
  const yb = b.y + h, yt = mix(b.y, yb, fold);
  const x0 = mix(b.x, -30, run), x1 = mix(b.x + w, 1110, run);
  const pose: Pose = { "front.head": { r: 3 * Math.sin(f / 21) - 2 * smooth(seg(f, 800, 830)) } };
  const M = solve("p06", pose);
  const cam = camOf(f);
  return (
    <g>
      {f < 676 ? (
        <g>
          <g transform={`translate(${b.x.toFixed(2)} ${b.y.toFixed(2)}) scale(${(PS * b.k).toFixed(5)})`}>
            <defs><clipPath id="boxClip6"><rect x={0} y={464 * fold} width={330} height={464 * (1 - fold)} /></clipPath></defs>
            <g clipPath="url(#boxClip6)"><Art panel="p05" layers={["man", "q", "ticks"]} sw={LINE / Math.pow(BOX.k, 0.45)} fill={false} /></g>
          </g>
          <Line pts={[[b.x, yb], [b.x, yt], [b.x + w, yt], [b.x + w, yb], [b.x, yb]]} sw={5.5} />
        </g>
      ) : <Line pts={[[x0, yb], [x1, yb]]} erase={seg(f, 700, 752)} sw={5.5} />}
      <Cam c={cam}>
        <g transform={place}>
          <Art panel="p06" layers={["crowd"]} d={seg(f, 688, 772)} order="left" spread={0.2} fill={false} />
          <Art panel="p06" layers={["bld"]} d={seg(f, 772, 816)} order="bottom" spread={0.4} fill={false} />
        </g>
      </Cam>
      <Cam c={cam} depth={1.18}><g transform={place}><Art panel="p06" layers={["front"]} M={M} d={seg(f, 790, 826)} spread={0.5} /></g></Cam>
    </g>
  );
};
