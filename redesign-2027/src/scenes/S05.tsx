import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Line, WipeClip, WipeLine, camAt, slideIn } from "../components/Stage";
import { Glyph } from "../components/UI";
import { seg, smooth } from "../components/motion";
import { cut56 } from "./cuts";

/** SCENE 05 · 00:20–00:25 · they stop and look. The camera rises from behind their shoulders; the road they came is drawn out, bend after bend —
 *  and along it stand the screens they made on the way: what this team leaves behind on a road is interfaces. */
const S = 3.4, OX = 351, OY = -137, T0 = 1200;
/** milestones: [kind, x, y of the foot on the road (panel pixels), size, frame it is set] */
const MILES: [string, number, number, number, number][] = [["web", 316, 150, 25, 104], ["phone", 262, 131, 19, 136], ["chart", 151, 124, 19, 164], ["web", 268, 102, 14, 196], ["phone", 236, 84, 10, 222]];

export const S05: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  const w = cut56(f);
  if (f < 1176 || w.e >= 1) return null;
  const cam = camAt(f, [[1170, 960, 800, 1.5], [1236, 960, 800, 1.5], [1440, 960, 545, 1.0], [1500, 960, 540, 1.0]], 0.6);
  const pose: Pose = {
    "L.head": { r: -3 * smooth(seg(t, 70, 130)) + 0.8 * Math.sin(t / 43) }, "L.torso": { sy: 1 + 0.006 * Math.sin(t / 26) },
    "M.head": { r: 2 * smooth(seg(t, 110, 170)) }, "M.pony": { r: 4 * Math.sin(t / 19) }, "M.torso": { sy: 1 + 0.006 * Math.sin(t / 24 + 1) },
    "R.head": { r: 3 * smooth(seg(t, 150, 210)) + 0.8 * Math.sin(t / 39 + 2) }, "R.torso": { sy: 1 + 0.006 * Math.sin(t / 28 + 2) },
  };
  const M = solve("p05", pose);
  const place = `translate(${OX} ${OY}) scale(${S})`;
  return (
    <g>
      {w.e > 0 ? <WipeClip id="c56o" w={w} side="old" /> : null}
      <g clipPath={w.e > 0 ? "url(#c56o)" : undefined}>
        <g transform={slideIn(f, 1200, [-2700, 0])}>
          <Cam c={cam} depth={0.84}><g transform={place}><Art panel="p05" layers={["far"]} d={seg(t, 44, 236)} order="bottom" spread={0.2} /></g></Cam>
          <Cam c={cam}>
            <g transform={place}>
              <Art panel="p05" layers={["bg"]} />
              <Line pts={[[-130, 326], [-100, 327], [-20, 332], [40, 346], [80, 364]]} />
              {MILES.map(([kind, x, y, size, at], i) => {
                const d = seg(t, at, at + 30), h = size * (kind === "phone" ? 0.5 : 0.36);
                return <g key={i}><Line pts={[[x, y], [x, y - size * 0.3]]} d={seg(t, at - 6, at + 4)} sw={1.5} /><Glyph kind={kind} x={x} y={y - size * 0.3 - h} s={size} d={d} sw={1.5} /></g>;
              })}
              <Art panel="p05" layers={["L", "M", "R"]} M={M} />
            </g>
          </Cam>
        </g>
      </g>
      <WipeLine w={w} />
    </g>
  );
};
