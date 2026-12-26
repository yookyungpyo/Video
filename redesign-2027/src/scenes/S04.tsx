import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Line, camAt, slideIn, slideOut } from "../components/Stage";
import { inCubic, inOut, seg, smooth, swell } from "../components/motion";

/** SCENE 04 · 00:15–00:20 · the gap. The three push a plank across in two heaves; it lands, and its line runs on as the road. */
const S = 3.6, OX = 316, OY = -209, T0 = 900;

export const S04: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  if (t < -24 || t > 326) return null;
  // the camera travels along the plank, from the side that pushes to the side that receives, then follows the line out
  const cam = camAt(f, [[877, 800, 575, 1.14, 0.5], [935, 800, 575, 1.14, 0.5], [1060, 980, 560, 1.14, 0], [1110, 1010, 545, 1.2, 0], [1170, 1170, 540, 1.05, 0], [1230, 1170, 540, 1.05, 0]]);
  const h1 = inOut(seg(t, 44, 82)), h2 = inOut(seg(t, 104, 150));
  const down = smooth(seg(t, 138, 154));
  const x = -15 + 6 * h1 + 9 * h2 - 1.5 * swell(t, 36, 6) - 1.5 * swell(t, 96, 6);
  const y = -5 * (1 - down) - 1.6 * swell(t, 156, 5);
  const r = -1.6 * (1 - h2) + 0.5 * swell(t, 156, 5);
  const push = swell(t, 50, 14) + swell(t, 112, 16);
  const pose: Pose = {
    plank: { x, y, r },
    "L.torso": { r: -4 * (1 - h2) + 2 * push * (1 - h2) - 1.2 * swell(t, 156, 6) }, "L.head": { r: 2 * push - 1.5 * down },
    "Mid.torso": { r: -4 * (1 - h2) + 2 * push * (1 - h2) - 1.2 * swell(t, 156, 6) }, "Mid.head": { r: 1.5 * push + 2 * swell(t, 170, 14) },
    "R.torso": { r: -3.5 * (1 - h2) + 1.5 * push * (1 - h2) + 1.0 * swell(t, 156, 6) }, "R.head": { r: -2 * (1 - h2) - 2 * swell(t, 176, 14) },
    "R.pony": { r: 6 * Math.sin(t / 14) * (1 - down) + 8 * swell(t, 158, 8) },
  };
  const M = solve("p04", pose);
  const thread = inCubic(seg(t, 176, 214));
  return (
    <g transform={`${slideIn(f, 900, [0, 1080], 46)} ${slideOut(f, 1200, [-1920, 0])}`}>
      <Cam c={cam}>
        <g transform={`translate(${OX} ${OY}) scale(${S})`}>
          <Art panel="p04" layers={["bg"]} />
          <Line pts={[[322, 303.5], [345, 301], [380, 296], [430, 293], [520, 292], [700, 292]]} d={thread} />
          <Art panel="p04" layers={["L", "Mid", "R", "plank"]} M={M} />
          <Art panel="p04" layers={["rays"]} d={seg(t, 152, 168)} fill={false} />
        </g>
      </Cam>
    </g>
  );
};
