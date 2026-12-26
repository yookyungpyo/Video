import React from "react";
import { Pose, Stroke, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Grow, Line, WipeClip, WipeLine, about, camAt, panelY } from "../components/Stage";
import { Glyph } from "../components/UI";
import { seg, smooth } from "../components/motion";
import { cut1112 } from "./cuts";
import { LINE2_Y } from "./S10";

/** SCENE 11 · 00:52–00:58 · the new road, together. Seen from behind: the weight goes from one leg to the other, the hips
 *  drop to the free side, the shoulders answer, the arms swing against the legs. The camera falls back and rises,
 *  the road is drawn on ahead of them and the sun comes up at its end. On the horizon stand frames that are still empty:
 *  the screens of next year, not designed yet. */
const S = 3.2, OX = 387, OY = -60, T0 = 3120;
const STEP = 62;                                         // frames for two steps
const AHEAD: [string, number, number, number, number][] = [["blank", 96, 82, 30, 232], ["phoneBlank", 128, 80, 26, 246], ["blank", 316, 84, 30, 260], ["phoneBlank", 345, 77, 24, 274]];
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
  const w = cut1112(f);
  if (f < 3133 || w.e >= 1) return null;
  const cam = camAt(f, [[3120, 960, 620, 1.34], [3205, 960, 620, 1.34], [3440, 960, 505, 0.9], [3494, 960, 505, 0.9]], 0.6);
  const grow = seg(f, 3128, 3186);
  const amp = smooth(seg(f, 3166, 3220));
  const pose: Pose = { ...walker("L", t, amp, 0), ...walker("M", t, amp, 9, 0.9), ...walker("R", t, amp, 19, 1.05),
    "M.pony": { r: amp * 6 * Math.sin(((t - 22) / STEP) * Math.PI * 4) } };
  const M = solve("p11", pose);
  const away = 1 - 0.13 * smooth(seg(t, 90, 350));       // they get smaller: they are going
  const from = panelY(LINE2_Y, cam, OY, S);
  return (
    <g>
      {w.e > 0 ? <WipeClip id="c1112o" w={w} side="old" /> : null}
      <g clipPath={w.e > 0 ? "url(#c1112o)" : undefined}>
      <Cam c={cam}>
        <g transform={`translate(${OX} ${OY}) scale(${S})`}>
          {grow < 1 ? <Grow panel="p11" layer="bg" t={grow} from={from} spread={0.6} hide={isRoad} /> : <Art panel="p11" layers={["bg"]} hide={isRoad} />}
          <Art panel="p11" layers={["bg"]} hide={(s) => !isRoad(s)} d={seg(t, 64, 226)} order="bottom" spread={0.3} />
          <Art panel="p11" layers={["sun"]} d={seg(t, 150, 214)} hide={(s) => s.len < 60} fill={false} />
          <Art panel="p11" layers={["sun"]} d={seg(t, 214, 268)} hide={(s) => s.len >= 60} fill={false} />
          {AHEAD.map(([kind, x, y, size, at], i) => <Glyph key={i} kind={kind} x={x} y={y} s={size} sw={1.5} d={seg(t, at, at + 26)} />)}
          <g transform={about(219, 128, away)}><Art panel="p11" layers={["L", "M", "R"]} M={M} d={seg(f, 3160, 3216)} order="bottom" /></g>
        </g>
      </Cam>
      </g>
      {f < 3170 ? <Line pts={[[250, LINE2_Y], [1670, LINE2_Y]]} erase={seg(f, 3134, 3166)} sw={5.5} /> : null}
      <WipeLine w={w} />
    </g>
  );
};
