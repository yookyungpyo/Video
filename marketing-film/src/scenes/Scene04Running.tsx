import React from "react";
import { RunningCharacter } from "../components/RunningCharacter";
import { GRAY } from "../design/colors";
import { INK_W, P, tr } from "../design/layout";
import { inCubic, inOut, mix, outCubic, rnd, seg, smooth } from "../utils/easing";
import { T } from "../utils/timeline";

/** SCENE 04 · 240–345 · the customer buys a self that is better than yesterday's. The lace has become a rising track.
 *  Two run on it: the grey one is yesterday. They keep pace — then today's self pulls away, passes, and runs on up. */
const DIR: [number, number] = [0.875, -0.485];              // up the slope (panel pixels)

export const Scene04Running: React.FC<{ f: number }> = ({ f }) => {
  if (f < 244 || f >= 346) return null;
  const p = P.p04, sw = INK_W / p.s;
  // where the two are along the track, relative to where the storyboard drew them (panel px)
  const now = mix(-150, -128, seg(f, 250, 288)) + 150 * inOut(seg(f, 288, 316)) + 26 * smooth(seg(f, 316, 334)) + 520 * inCubic(seg(f, 328, 344));
  const past = 2 * Math.sin(f / 9) - 46 * smooth(seg(f, 292, 326)) - 300 * inCubic(seg(f, 328, 344));
  const slow = f > 312 && f < 330 ? 0.45 : 1;               // after the pass: a breath of slow motion
  const phase = 0.62 * Math.min(f, 312) + 0.62 * slow * Math.max(0, Math.min(f, 330) - 312) + 0.62 * Math.max(0, f - 330) + 0.012 * Math.pow(Math.max(0, Math.min(f, 312) - 286), 2);
  const amp = mix(0.8, 1.15, smooth(seg(f, 286, 306)));
  const enter = outCubic(seg(f, 246, 262));
  const ghost = f >= T.pass - 2 && f < T.pass + 9 ? 1 - (f - T.pass + 2) / 11 : 0;
  return (
    <g>
      {/* speed: thin grey lines streaming down the slope */}
      <g stroke={GRAY} strokeWidth={3} strokeLinecap="round" opacity={0.9 * enter * (1 - seg(f, 326, 338))}>
        {Array.from({ length: 11 }, (_, i) => {
          const span = 1500, v = (26 + 14 * rnd(i, 1)) * (1 + 0.8 * seg(f, 286, 306)) * slow, u = ((((rnd(i, 2) * span - (f - 240) * v) % span) + span) % span) - 200;
          const y0 = 430 + 620 * rnd(i, 3), len = 60 + 90 * rnd(i, 4), x = u, y = y0 + (540 - x) * 0.3;
          return y < 400 || y > 1170 ? null : <line key={i} x1={x} y1={y} x2={x + len} y2={y - len * 0.3} />;
        })}
      </g>
      <g transform={tr(p)}>
        <g transform={`translate(${(DIR[0] * past - 60 * (1 - enter)).toFixed(2)} ${(DIR[1] * past + 34 * (1 - enter)).toFixed(2)})`}>
          {ghost > 0 ? <g transform={`translate(${(-16 * DIR[0]).toFixed(1)} ${(-16 * DIR[1]).toFixed(1)})`}><RunningCharacter past phase={phase * 0.92} sw={sw} opacity={0.4 * ghost} /></g> : null}
          <RunningCharacter past phase={phase * 0.92 + 1.4} amp={0.85} d={seg(f, 246, 264)} sw={sw} opacity={1 - 0.75 * seg(f, 322, 338)} />
        </g>
        <g transform={`translate(${(DIR[0] * now - 80 * (1 - enter)).toFixed(2)} ${(DIR[1] * now + 44 * (1 - enter)).toFixed(2)})`}>
          <RunningCharacter phase={phase} amp={amp} d={seg(f, 246, 266)} sw={sw} />
        </g>
      </g>
    </g>
  );
};
