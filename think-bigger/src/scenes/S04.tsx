import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { about, slideIn } from "../components/Stage";
import { seg, smooth, step } from "../components/motion";
import { LINE, W, place } from "../config/tokens";
import { PAN } from "./S02";

/** SCENE 04 · 00:07–00:09 · programs. Code runs down the window, more windows are done before the first is read —
 *  faster than the two scenes before. And then, at 00:08.8, everything stops. */
export const STOP = 528;
const MINI: [number, number, number, number][] = [[4, 40, 0.36, 468], [76, 24, 0.31, 482], [0, 146, 0.22, 496]];   // x, y, size, frame

export const S04: React.FC<{ f: number }> = ({ f }) => {
  if (f < 412 || f >= 540) return null;
  const t = Math.min(f, STOP);                               // time stands still at the stop
  const busy = smooth(seg(t, 424, 432));
  const pose: Pose = {
    "man.hand": { y: busy * 3 * Math.sin((t / 5) * Math.PI * 2), x: busy * 1.4 * Math.sin((t / 8) * Math.PI * 2), r: busy * 2.4 * Math.sin((t / 5) * Math.PI * 2 + 1) },
    "man.head": { r: busy * (1.4 * Math.sin(t / 6) - 1) },
  };
  const M = solve("p04", pose);
  const run = (t - 428) / 34;                                // the code is written, and written again
  const code = run < 1 ? seg(t, 428, 462) : 0.45 + 0.55 * ((run % 1));
  return (
    <g transform={`${slideIn(f, 420, PAN, 12)} ${about(W / 2, 1300, 1 + 0.045 * smooth(seg(t, 424, STOP)))}`}>
      <g transform={place}>
        <Art panel="p04" layers={["desk", "win", "laptop"]} fill={false} />
        <Art panel="p04" layers={["code"]} d={code} spread={0.14} fill={false} />
        {MINI.map(([x, y, s, at], i) => {
          const k = step(t, at, 3, 0.6);
          if (k <= 0) return null;
          return (
            <g key={i} transform={`translate(${x + 60 * s} ${y + 130 * s}) scale(${(s * k).toFixed(4)}) translate(-240 -190)`}>
              <Art panel="p04" layers={["win"]} sw={LINE / s * 0.8} fill={false} />
              <Art panel="p04" layers={["code"]} d={seg(t, at + 4, at + 22)} spread={0.2} sw={LINE / s * 0.8} fill={false} />
            </g>
          );
        })}
        <Art panel="p04" layers={["man"]} M={M} fill={false} />
      </g>
    </g>
  );
};
