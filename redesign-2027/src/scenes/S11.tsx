import React from "react";
import { Pose, Stroke, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Grow, Line, about, camAt, panelY } from "../components/Stage";
import { inCubic, seg, smooth } from "../components/motion";
import { LINE2_Y } from "./S10";

/** SCENE 11 · 00:52–00:58 · the new road, together. Seen from behind: the weight goes from one leg to the other, the hips
 *  drop to the free side, the shoulders answer, the arms swing against the legs. The camera falls back and rises,
 *  the road is drawn on ahead of them and the sun comes up at its end. */
const S = 3.2, OX = 387, OY = -60, T0 = 3120;
const STEP = 62;                                         // frames for two steps
const walker = (who: string, t: number, amp: number, lag: number, k = 1): Pose => {
  const ph = ((t - lag) / STEP) * Math.PI * 2, s = Math.sin(ph), c2 = Math.cos(2 * ph);
  const liftL = Math.max(0, s), liftR = Math.max(0, -s);
  return {
    [`${who}.root`]: { y: amp * k * 1.9 * c2, x: amp * k * 1.6 * s },
    [`${who}.pelvis`]: { r: amp * 1.6 * s },
    [`${who}.torso`]: { r: -amp * 2.6 * s },
    [`${who}.head`]: { r: amp * (1.2 * Math.sin(ph - 0.5)), y: amp * 0.5 * Math.cos(2 * ph - 0.8) },
    [`${who}.armL`]: { r: amp * 4.5 * s, sy: 1 - amp * 0.03 * liftR },
    [`${who}.armR`]: { r: amp * 4.5 * s, sy: 1 - amp * 0.03 * liftL },
    [`${who}.legL`]: { r: amp * 1.6 * s, sy: 1 - amp * 0.04 * liftL },
    [`${who}.legR`]: { r: amp * 1.6 * s, sy: 1 - amp * 0.04 * liftR },
  };
};
const xs = (s: Stroke) => s.p.filter((_, i) => i % 2 === 0), ys = (s: Stroke) => s.p.filter((_, i) => i % 2 === 1);
/** the lines of the road that leads to the sun (they are drawn later than the land) */
const isRoad = (s: Stroke) => s.len > 55 && Math.min(...ys(s)) > 100 && Math.max(...ys(s)) < 215 && Math.min(...xs(s)) > 90 && Math.max(...xs(s)) < 345;

export const S11: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  if (f < 3124 || f > 3494) return null;
  const cam = camAt(f, [[3120, 960, 620, 1.34], [3205, 960, 620, 1.34], [3440, 960, 505, 0.9], [3494, 960, 505, 0.9]], 0.6);
  const grow = seg(f, 3128, 3186);
  const amp = smooth(seg(f, 3166, 3220));
  const pose: Pose = { ...walker("L", t, amp, 0), ...walker("M", t, amp, 9, 0.9), ...walker("R", t, amp, 19, 1.05),
    "M.pony": { r: amp * 6 * Math.sin(((t - 22) / STEP) * Math.PI * 4) } };
  const M = solve("p11", pose);
  const away = 1 - 0.13 * smooth(seg(t, 90, 350));       // they get smaller: they are going
  const out = seg(f, 3452, 3494);
  const from = panelY(LINE2_Y, cam, OY, S);
  const k = 1 - 0.72 * inCubic(out);
  return (
    <g transform={about(990, 668, k)}>
      <Cam c={cam}>
        <g transform={`translate(${OX} ${OY}) scale(${S})`}>
          {grow < 1 ? <Grow panel="p11" layer="bg" t={grow} from={from} spread={0.6} hide={isRoad} /> : <Art panel="p11" layers={["bg"]} hide={isRoad} erase={out} />}
          <Art panel="p11" layers={["bg"]} hide={(s) => !isRoad(s)} d={seg(t, 64, 226)} erase={out} order="bottom" spread={0.3} />
          <Art panel="p11" layers={["sun"]} d={seg(t, 150, 214)} erase={out} hide={(s) => s.len < 60} fill={false} />
          <Art panel="p11" layers={["sun"]} d={seg(t, 214, 268)} erase={out} hide={(s) => s.len >= 60} fill={false} />
          <g transform={about(219, 128, away)}><Art panel="p11" layers={["L", "M", "R"]} M={M} d={seg(f, 3160, 3216)} erase={out} order="bottom" /></g>
        </g>
      </Cam>
      {f < 3170 ? <Line pts={[[250, LINE2_Y], [1670, LINE2_Y]]} erase={seg(f, 3134, 3166)} sw={5.5} /> : null}
    </g>
  );
};
