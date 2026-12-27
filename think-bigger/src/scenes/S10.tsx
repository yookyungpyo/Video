import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Line, Mirror, Shutter, ShutterLines, about } from "../components/Stage";
import { inOut, mix, outCubic, seg, smooth, step, swell } from "../components/motion";
import { LINE, PS, SAFE, place, scr } from "../config/tokens";
import { HORIZON } from "./S09";

/** SCENE 10 · 00:23–00:26 · the summit. He opens his arms; the sun comes up, ridge after ridge is drawn out to the sides,
 *  the camera falls back — and then the whole picture closes to one line. */
export const RULE = 868;                                    // the one line everything closes to; THINK rises from it
const HERO = scr(160, 330);
const TOP = 704;                                            // the upper blind starts just above the picture (the top of a Reel stays empty)

export const S10: React.FC<{ f: number }> = ({ f }) => {
  if (f < 1380 || f >= 1556) return null;
  const open = step(f, 1390, 7, 0.5);
  const pose: Pose = {
    "hero.armL": { r: -30 * (1 - open) + 1.2 * Math.sin(f / 16) }, "hero.armR": { r: 30 * (1 - open) - 1.2 * Math.sin(f / 16) },
    "hero.head": { r: 4 * (1 - open) }, hero: { sy: 1 + 0.012 * open + 0.004 * Math.sin(f / 22) },
  };
  const M = solve("p10", pose);
  const arrive = mix(0.84, 1, outCubic(seg(f, 1380, 1400)));
  const back = mix(1.08, 0.94, smooth(seg(f, 1400, 1510)));
  const cam = (depth: number) => about(HERO[0], HERO[1] - 200, arrive * (1 + (back - 1) * depth));
  const ridges = (name: string, from: number) => (
    <>
      <Art panel="p10" layers={[name]} d={seg(f, from, from + 30)} fill={false} />
      <Mirror at={-38}><Art panel="p10" layers={[name]} d={seg(f, from + 24, from + 60)} order="right" fill={false} /></Mirror>
      <Mirror at={363}><Art panel="p10" layers={[name]} d={seg(f, from + 24, from + 60)} order="left" fill={false} /></Mirror>
    </>
  );
  const shut = inOut(seg(f, 1502, 1536));
  const rise = outCubic(seg(f, 1406, 1446));
  return (
    <g>
      {shut > 0 ? <Shutter id="sh10" y={RULE} e={shut} top={TOP} /> : null}
      <g clipPath={shut > 0 ? "url(#sh10)" : undefined}>
        {f < 1398 ? <Line pts={[[-200, HORIZON], [1280, HORIZON]]} erase={seg(f, 1380, 1396)} sw={LINE * PS} /> : null}
        <g transform={cam(0.55)}><g transform={place}>
          <g transform={`translate(0 ${(26 * (1 - rise)).toFixed(2)})`}><Art panel="p10" layers={["sun"]} d={seg(f, 1404, 1436)} fill={false} /></g>
          <g transform={about(165, 160, 1 + 0.06 * swell(f, 1462, 5) + 0.02 * Math.sin(f / 9))}><Art panel="p10" layers={["rays"]} d={seg(f, 1436, 1464)} spread={0.5} order="left" fill={false} /></g>
          {ridges("far", 1384)}
        </g></g>
        <g transform={cam(0.8)}><g transform={place}>{ridges("mid", 1392)}</g></g>
        <g transform={cam(1)}><g transform={place}>{ridges("near", 1400)}</g></g>
        <g transform={cam(1.15)}><g transform={place}>
          <Art panel="p10" layers={["ground"]} fill={false} />
          <Art panel="p10" layers={["hero"]} M={M} />
        </g></g>
      </g>
      <ShutterLines y={RULE} e={shut} top={TOP} rest={seg(f, 1536, 1552)} x0={SAFE.left} x1={SAFE.right} sw={LINE * PS} />
    </g>
  );
};
void LINE;
