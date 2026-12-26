import React from "react";
import { Mat, Pose, boneId, mul, solve, trs } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, MorphLines, camAt, camM, mapPts, mixM, placeM, restStrokes, slideIn } from "../components/Stage";
import { inOut, mix, seg, smooth, swell } from "../components/motion";
import { view03 } from "./S03";

/** SCENE 02 · 00:05–00:10 · the load. He can hardly hold the stack; she leans in and takes it from below; together it goes up.
 *  Both pairs of hands are tied to the boxes: where the stack goes, the hands go, and the arms follow. */
const S = 3.3, OX = 369, OY = -71, T0 = 300;
const camOf = (f: number) => camAt(f, [[300, 960, 610, 1.0, -0.8], [400, 950, 590, 1.1, -1.2], [505, 955, 480, 1.2, 0.5], [590, 960, 520, 1.1, 0]]);   // push in, then up with the stack

export const S02: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  if (t < -26 || f >= 630) return null;
  const cam = camOf(f), view = mul(camM(cam), placeM(OX, OY, S));
  const help = inOut(seg(t, 96, 134));                   // she leans in, her hands come under the stack
  const up = inOut(seg(t, 140, 198));                    // together: up
  const tries = swell(t, 62, 15);                        // alone he gets it up a little — and it sinks back
  const dy = mix(20, 0, up) - 9 * tries * (1 - up) + 4 * swell(t, 136, 7) * (1 - up) - 3 * swell(t, 196, 12) + (1 - up) * (1.5 * Math.sin(t / 5.3) + 0.7 * Math.sin(t / 3.1));
  const rot = (1 - up) * (-1.5 + 2.4 * Math.sin(t / 13) + 5.5 * swell(t, 76, 16)) + 0.5 * Math.sin(t / 37) * up * (1 - smooth(seg(t, 236, 268)));
  const boxes: Mat = trs(182, 250, rot, 1, 1, 0, dy);
  const away: Mat = trs(212, 252, 0, 1, 1, 11, 8 + 1.2 * Math.sin(t / 19));
  const pose: Pose = {
    boxes: { r: rot, y: dy },
    "A.grip": { world: boxes },
    "A.torso": { r: (1 - up) * (5 - 4 * tries) - 1.6 * swell(t, 196, 12), sy: 1 + 0.006 * Math.sin(t / 21) },
    "A.head": { r: -4 * (1 - up) + 3 * tries + 1.5 * swell(t, 205, 14) },
    "B.grip": { world: mixM(away, boxes, help) },
    "B.torso": { r: 4.5 * (1 - help) - 2.5 * swell(t, 150, 14), sy: 1 + 0.006 * Math.sin(t / 23 + 1) },
    "B.head": { r: -7 * (1 - help) + 2 * swell(t, 205, 14) },
    "B.pony": { r: 5 * Math.sin(t / 15) * (1 - help) + 9 * swell(t, 134, 8) - 5 * swell(t, 156, 10) },
  };
  const M = solve("p02", pose);
  const gone = seg(t, 246, 284);                         // the two and the ground go; the boxes stay
  const morph = seg(f, 586, 630);                        // … and their lines become the rock of the next scene
  const sweat = seg(t, 34, 56), dry = seg(t, 150, 172);
  void boneId;
  return (
    <g transform={slideIn(f, 300, [-1920, 300])}>
      {morph <= 0 ? (
        <Cam c={cam}>
          <g transform={`translate(${OX} ${OY}) scale(${S})`}>
            <Art panel="p02" layers={["bg"]} erase={gone} order="left" />
            <Art panel="p02" layers={["boxes"]} M={M} />
            <Art panel="p02" layers={["B"]} M={M} erase={gone} />
            <Art panel="p02" layers={["A"]} M={M} erase={gone} />
            <g transform={`translate(0 ${(-2 * Math.sin(t / 6)).toFixed(2)})`}><Art panel="p02" layers={["sweat"]} d={sweat} erase={dry} fill={false} /></g>
          </g>
        </Cam>
      ) : (
        <MorphLines a={mapPts(restStrokes("p02", "boxes"), view)} b={mapPts(restStrokes("p03", "bg"), view03(f))} t={morph} sw={1.8 * S * cam.z} sw2={1.8 * 3.1} arc={70} stagger={0.35} />
      )}
    </g>
  );
};
