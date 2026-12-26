import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Line, about, camAt, slideIn } from "../components/Stage";
import { inCubic, seg, smooth } from "../components/motion";

/** SCENE 05 · 00:20–00:25 · they stop and look. The camera rises from behind their shoulders; the road they came is drawn out, bend after bend. */
const S = 3.4, OX = 351, OY = -137, T0 = 1200;

export const S05: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  if (f < 1176 || f > 1522) return null;
  const cam = camAt(f, [[1170, 960, 800, 1.5], [1236, 960, 800, 1.5], [1440, 960, 545, 1.0], [1500, 960, 540, 1.0]], 0.6);
  const pose: Pose = {
    "L.head": { r: -3 * smooth(seg(t, 70, 130)) + 0.8 * Math.sin(t / 43) }, "L.torso": { sy: 1 + 0.006 * Math.sin(t / 26) },
    "M.head": { r: 2 * smooth(seg(t, 110, 170)) }, "M.pony": { r: 4 * Math.sin(t / 19) }, "M.torso": { sy: 1 + 0.006 * Math.sin(t / 24 + 1) },
    "R.head": { r: 3 * smooth(seg(t, 150, 210)) + 0.8 * Math.sin(t / 39 + 2) }, "R.torso": { sy: 1 + 0.006 * Math.sin(t / 28 + 2) },
  };
  const M = solve("p05", pose);
  const out = seg(f, 1478, 1522);                        // the camera goes in between them: on to their faces
  const place = `translate(${OX} ${OY}) scale(${S})`;
  return (
    <g transform={`${slideIn(f, 1200, [-2700, 0])} ${about(OX + 118 * S, OY + 215 * S, 1 + 1.5 * inCubic(out))}`}>
      <Cam c={cam} depth={0.84}><g transform={place}><Art panel="p05" layers={["far"]} d={seg(t, 44, 236)} erase={out} order="bottom" spread={0.2} /></g></Cam>
      <Cam c={cam}>
        <g transform={place}>
          <Art panel="p05" layers={["bg"]} erase={out} />
          <Line pts={[[-130, 326], [-100, 327], [-20, 332], [40, 346], [80, 364]]} erase={out} />
          <Art panel="p05" layers={["L", "M", "R"]} M={M} erase={out} />
        </g>
      </Cam>
    </g>
  );
};
