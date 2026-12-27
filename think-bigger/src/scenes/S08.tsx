import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { slideIn } from "../components/Stage";
import { clamp, inCubic, mix, outExpo, seg, smooth } from "../components/motion";
import { HITS } from "../config/timeline";
import { INK, LINE, PS, PX, PY, WHITE, place, scr } from "../config/tokens";

/** SCENE 08 · 00:17–00:20 · the size of the goal. He steps up a small hill — the camera pulls away and the hill stands
 *  before a mountain (10×); pulls away again: the mountain is one of a range (100×); and again: the range is a mark on
 *  the globe (1,000×). One world, three scales; each layer is drawn with the line its own scale needs. */
const A = scr(118, 300);                                   // the hiker: what the camera holds on to
/** zoom and where the hiker stands on screen, per stage */
const Z = [1.85, 1.0, 0.3, 0.052];
const FX = [520, A[0], 500, 540], FY = [1330, A[1], 1560, 900];
const DRIFT = 0.9;                                          // after each pull the camera keeps drifting away a little
export const view = (f: number) => {
  const at = [1020, HITS.x10, HITS.x100, HITS.x1000, 1200];
  let i = 0; while (i < 3 && f >= at[i + 1]) i++;
  const hit = i === 0 ? 1 : outExpo(seg(f, at[i], at[i] + 13));
  const drift = Math.pow(DRIFT, smooth(seg(f, at[i] + (i ? 10 : 0), at[i + 1])));
  const p = i === 0 ? 0 : i - 1;
  const lz = mix(Math.log(Z[p]), Math.log(Z[i]), hit);
  return { z: Math.exp(lz) * drift, x: mix(FX[p], FX[i], hit), y: mix(FY[p], FY[i], hit), stage: i, hit };
};
/** the range: the same mountain line, larger, to the left and right — [scale, mirrored, x and y of its summit relative to the hiker (world px)] */
const RANGE: [number, boolean, number, number][] = [[5.2, false, 3000, -2300], [4.4, true, -1000, -1950], [3.3, false, 900, -1500], [2.9, false, -2500, -1150], [2.5, true, 2250, -900]];   // back to front
/** the globe: radius and centre in the world of the hiker */
export const GLOBE = { r: 8000, top: 560 };
/** a mountain hides what is behind it: the white under its ridge line (panel 08 pixels) */
const under = (depth: number) => `M28 226L60 206L137 149L156 155L224 93L243 84L264 93L293 120L330 143L374 170V${depth.toFixed(1)}H28Z`;
export const globeAt = (f: number) => { const v = view(f); return { cx: v.x, cy: v.y + v.z * (GLOBE.top + GLOBE.r), r: v.z * GLOBE.r }; };

/** the globe with its land: a circle on screen (scene 09 takes it over as it stands) */
export const Globe: React.FC<{ cx: number; cy: number; r: number; d?: number; erase?: number }> = ({ cx, cy, r, d = 1, erase = 0 }) => (
  <g>
    <defs><clipPath id="globeClip"><circle cx={cx} cy={cy} r={r} /></clipPath></defs>
    <circle cx={cx} cy={cy} r={r} fill={WHITE} stroke={INK} strokeWidth={LINE * PS} />
    <g clipPath="url(#globeClip)"><g transform={`translate(${cx.toFixed(2)} ${(cy - 0.02 * r).toFixed(2)}) scale(${(r / 150).toFixed(4)}) translate(-168 -175)`}><Art panel="p09" layers={["land"]} d={d} erase={erase} order="left" sw={LINE * PS / (r / 150)} fill={false} /></g></g>
  </g>
);

export const S08: React.FC<{ f: number }> = ({ f }) => {
  if (f < 1012 || f >= 1200) return null;
  const v = view(f);
  const up = smooth(seg(f, 1024, 1048));
  const pose: Pose = { hiker: { r: -2.5 * (1 - up) }, "hiker.head": { r: -6 * up + 5 * (1 - up) }, "flag.tip": { r: 7 * Math.sin(f / 5) } };
  const M = solve("p08", pose);
  const world = `translate(${v.x.toFixed(2)} ${v.y.toFixed(2)}) scale(${v.z.toFixed(5)}) translate(${-A[0]} ${-A[1]})`;
  const thin = 1 / Math.pow(v.z, 0.6);                       // the line keeps (nearly) its weight on screen, whatever the scale
  const g = globeAt(f);
  const behind = seg(f, HITS.x10 + 1, HITS.x10 + 19);        // the mountain behind the hill: there as the camera pulls away
  const sink = 1 - inCubic(seg(f, 1180, 1199));              // at the end the range goes down into the globe's edge
  return (
    <g transform={slideIn(f, 1020, [-1250, 0], 14)}>
      {v.stage >= 3 ? <Globe cx={g.cx} cy={g.cy} r={g.r} d={seg(f, HITS.x1000 + 4, HITS.x1000 + 30)} /> : null}
      <g transform={world}>
        <g transform={`translate(${A[0]} ${A[1] + GLOBE.top}) scale(${sink.toFixed(4)}) translate(${-A[0]} ${-(A[1] + GLOBE.top)})`}>
          {v.stage >= 2 ? RANGE.map(([s, flip, x, y], i) => {
            const d = seg(f, HITS.x100 + 2 + i * 3, HITS.x100 + 22 + i * 3);
            return (
              <g key={i} transform={`translate(${A[0] + x} ${A[1] + y}) scale(${flip ? -s * PS : s * PS} ${s * PS}) translate(-240 -88)`}>
                {d > 0 ? <path d={under(88 + (GLOBE.top - y) / (s * PS))} fill={WHITE} /> : null}
                <Art panel="p08" layers={["mtn"]} d={d} sw={LINE * PS / (s * PS) / clamp(v.z, 0.12, 0.3) * 0.9} fill={false} />
              </g>
            );
          }) : null}
          {v.z > 0.1 ? (
            <g transform={place}>
              {v.stage >= 2 ? <path d={under(300 + GLOBE.top / PS)} fill={WHITE} /> : null}
              <Art panel="p08" layers={["mtn", "path"]} d={behind} order="bottom" spread={0.45} sw={LINE * thin} fill={false} />
              <Art panel="p08" layers={["flag"]} M={M} d={seg(f, HITS.x10 + 14, HITS.x10 + 24)} sw={LINE * thin} fill={false} />
              <Art panel="p08" layers={["ground"]} sw={LINE * thin} fill={false} />
              <Art panel="p08" layers={["hiker"]} M={M} sw={LINE * thin} />
            </g>
          ) : null}
        </g>
      </g>
    </g>
  );
};
void PX; void PY;
