import React from "react";
import { Pose, layerOf, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Line, camAt, resample, slideIn, slideOut } from "../components/Stage";
import { Glyph } from "../components/UI";
import { inOut, seg, smooth, swell } from "../components/motion";

/** SCENE 09 · 00:42–00:47 · the map — for this team a flow: screens, and the ways between them. The pencil goes over the
 *  old route, comes down, and a new line runs out from its tip to a screen that was not there before. The camera follows it. */
const S = 3.3, OX = 368, OY = -101, T0 = 2520;
const TIP: [number, number] = [140, 311];
const LIE = { skew: -24, ky: 0.62 };                    // a screen lying on the table, seen from where we sit
/** the solid line of the map, from its old end past the pencil's tip to the arrow */
const route = (() => {
  let memo: { pts: number[][]; at: number } | null = null;
  return () => {
    if (!memo) {
      const s = layerOf("p09", "path").strokes[0];
      let pts: number[][] = []; for (let i = 0; i < s.p.length; i += 2) pts.push([s.p[i], s.p[i + 1]]);
      const far = (q: number[]) => Math.hypot(q[0] - 300, q[1] - 262);
      if (far(pts[0]) < far(pts[pts.length - 1])) pts = pts.reverse();
      pts = resample(pts, 160);
      let best = 0; pts.forEach((q, i) => { if (Math.hypot(q[0] - TIP[0], q[1] - TIP[1]) < Math.hypot(pts[best][0] - TIP[0], pts[best][1] - TIP[1])) best = i; });
      memo = { pts, at: best / (pts.length - 1) };
    }
    return memo;
  };
})();

export const S09: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  if (t < -24 || f > 2845) return null;
  // down to the table, in over the shoulder to the pencil, along the new line — and into the map
  const cam = camAt(f, [[2497, 960, 540, 1.0], [2560, 960, 540, 1.0], [2650, 1000, 650, 1.24, -1.2], [2735, 1090, 720, 1.4, 0.6], [2765, 1150, 790, 1.6, 0], [2812, 1230, 770, 1.85, -1.5]], 0.6);
  const look = smooth(seg(t, 34, 62)) * (1 - smooth(seg(t, 106, 132)));
  const lift = smooth(seg(t, 168, 204));
  const pose: Pose = {
    "A.farm": { r: -7 * look + 1.2 * swell(t, 132, 4) - 3.5 * lift, x: 5 * Math.sin(t / 13) * look + 2.5 * smooth(seg(t, 138, 160)) * (1 - lift) },
    "A.head": { r: 2 * look - 2 * lift }, "A.torso": { r: 1.2 * look, sy: 1 + 0.005 * Math.sin(t / 27) },
    "B.head": { r: 2.5 * Math.sin(t / 37) * (1 - lift) + 4 * swell(t, 216, 12) }, "B.torso": { sy: 1 + 0.005 * Math.sin(t / 25 + 1) },
    "C.head": { r: 2 * Math.sin(t / 41 + 1) * (1 - lift) - 4 * swell(t, 226, 12) }, "C.torso": { sy: 1 + 0.005 * Math.sin(t / 29 + 2) },
  };
  const M = solve("p09", pose);
  const R = route();
  const drawn = R.at + (1 - R.at) * inOut(seg(t, 136, 212));
  return (
    <g transform={`${slideIn(f, 2520, [0, -1080], 46)} ${slideOut(f, 2820, [-1920, 0])}`}>
      <Cam c={cam}>
        <g transform={`translate(${OX} ${OY}) scale(${S})`}>
          <Art panel="p09" layers={["bg"]} />
          <Glyph kind="web" x={163} y={297} s={22} sw={1.4} {...LIE} />
          <Glyph kind="chart" x={240} y={329} s={22} sw={1.4} {...LIE} />
          <Line pts={R.pts} d={drawn} />
          <Art panel="p09" layers={["arrow"]} d={seg(t, 206, 220)} fill={false} />
          <Glyph kind="web" x={327} y={270} s={24} sw={1.4} d={seg(t, 214, 252)} {...LIE} />
          <Art panel="p09" layers={["C", "B", "A"]} M={M} />
          <Art panel="p09" layers={["rays"]} d={seg(t, 212, 228)} fill={false} />
        </g>
      </Cam>
    </g>
  );
};
