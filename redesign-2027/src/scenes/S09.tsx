import React from "react";
import { Pose, layerOf, mul, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Line, MorphLines, camAt, camM, mapPts, placeM, resample, restStrokes, slideIn, slideOut } from "../components/Stage";
import { inOut, seg, smooth, swell } from "../components/motion";
import { OX as OX12, OY as OY12, S as S12 } from "./S12";

/** SCENE 09 · 00:42–00:47 · the map. The pencil goes over the old route, comes down — and a new line runs out from its tip.
 *  Then the camera dives into the map and that line becomes the road itself: not a better way along the old road, a new road. */
const S = 3.3, OX = 368, OY = -101, T0 = 2520;
const TIP: [number, number] = [140, 311];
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
  const cam = camAt(f, [[2497, 960, 540, 1.0], [2560, 960, 540, 1.0], [2650, 1000, 650, 1.24, -1.2], [2735, 1090, 720, 1.4, 0.6], [2765, 1110, 800, 1.6, 0], [2812, 1110, 840, 2.3, -3]], 0.6);
  const view = mul(camM(cam), placeM(OX, OY, S));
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
  const gone = seg(t, 232, 268);
  const morph = seg(t, 244, 292);
  const road = mapPts(restStrokes("p12", "bg"), placeM(OX12, OY12, S12));
  const src = mapPts([resample(R.pts, 40), ...restStrokes("p09", "arrow", 40, 1)], view);
  return (
    <g transform={`${slideIn(f, 2520, [0, -1080], 46)} ${slideOut(f, 2820, [-1920, 0])}`}>
      {gone < 1 ? (
        <Cam c={cam}>
          <g transform={`translate(${OX} ${OY}) scale(${S})`}>
            <Art panel="p09" layers={["bg"]} erase={gone} order="bottom" />
            {morph <= 0 ? <Line pts={R.pts} d={drawn} /> : null}
            {morph <= 0 ? <Art panel="p09" layers={["arrow"]} d={seg(t, 206, 220)} fill={false} /> : null}
            <Art panel="p09" layers={["C", "B", "A"]} M={M} erase={gone} />
            <Art panel="p09" layers={["rays"]} d={seg(t, 212, 228)} erase={gone} fill={false} />
          </g>
        </Cam>
      ) : null}
      {morph > 0 ? <MorphLines a={src} b={road} t={morph} sw={1.8 * S * cam.z} sw2={1.8 * S12} arc={50} stagger={0.3} /> : null}
    </g>
  );
};
