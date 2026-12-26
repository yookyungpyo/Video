import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Grow, Line, about, camAt, panelY, slideIn } from "../components/Stage";
import { inOut, mix, seg, smooth, swell } from "../components/motion";
import { W } from "../config/tokens";

/** SCENE 10 · 00:47–00:52 · people and an AI agent at one table. The agent looks up and answers; from each head a line goes
 *  out to a node — and the nodes are joined into one structure above all of them. The agent is one of the helpers, not the centre. */
const S = 3.3, OX = 368, OY = -101, T0 = 2820;
export const LINE2_Y = 600;
const arch = Array.from({ length: 25 }, (_, i) => { const u = i / 24; return [mix(mix(72, 170, u), mix(170, 271, u), u), mix(mix(63, 14, u), mix(14, 68, u), u)]; });
const LINKS: number[][][] = [[[32.5, 100.5], [59.5, 72.5]], arch, [[283.5, 77], [317.5, 101]]];

export const S10: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  if (t < -24 || f > 3132) return null;
  // close on the agent first, then back and round to take in everyone and what they build
  const cam = camAt(f, [[2797, 1010, 650, 1.5, 1.2], [2856, 1010, 650, 1.5, 1.2], [2990, 950, 545, 1.0, 0], [3090, 965, 522, 1.05, 0], [3132, 965, 522, 1.05, 0]], 0.6);
  const calm = 1 - smooth(seg(t, 250, 272));
  const pose: Pose = {
    bot: { y: 0.8 * Math.sin(t / 17) * calm },
    "bot.head": { r: (-7 * swell(t, 30, 12) + 5 * swell(t, 62, 13) + 1.6 * Math.sin(t / 23)) * calm },
    "A.farm": { r: (-6 * swell(t, 84, 14) - 4.5 * swell(t, 128, 13) - 3 * swell(t, 190, 14)) * calm, y: -1.5 * swell(t, 84, 14) * calm },
    "A.head": { r: (2 * Math.sin(t / 31) + 2 * swell(t, 90, 14)) * calm }, "A.torso": { sy: 1 + 0.005 * Math.sin(t / 27) * calm },
    "B.torso": { r: 1.8 * smooth(seg(t, 60, 112)) * calm }, "B.head": { r: (3.5 * swell(t, 150, 15) + 1.2 * Math.sin(t / 35)) * calm },
    "C.head": { r: (-3.5 * swell(t, 172, 15) + 1.2 * Math.sin(t / 39 + 1)) * calm }, "C.torso": { sy: 1 + 0.005 * Math.sin(t / 29 + 2) * calm },
  };
  const M = solve("p10", pose);
  const flat = seg(f, 3094, 3128);
  const from = panelY(LINE2_Y, cam, OY, S);
  const e = inOut(1 - flat);
  return (
    <g transform={slideIn(f, 2820, [-1920, 0])}>
      <Cam c={cam}>
        <g transform={`translate(${OX} ${OY}) scale(${S})`}>
          {flat <= 0 ? (
            <>
              <Art panel="p10" layers={["bg"]} />
              <Art panel="p10" layers={["nodes"]} d={seg(t, 96, 176)} order="bottom" spread={0.3} fill={false} />
              <Art panel="p10" layers={["B", "bot", "C", "A", "laptop"]} M={M} />
              <g transform={about(222, 142, 1 + 0.12 * swell(t, 46, 5) + 0.08 * swell(t, 200, 6))}><Art panel="p10" layers={["spark"]} d={seg(t, 40, 54)} fill={false} /></g>
            </>
          ) : ["bg", "nodes", "B", "bot", "C", "A", "laptop"].map((l) => <Grow key={l} panel="p10" layer={l} t={1 - flat} from={from} />)}
          {LINKS.map((p, i) => <Line key={i} pts={p.map((q) => [q[0], mix(from, q[1], e)])} d={seg(t, 180 + i * 16, 214 + i * 22)} />)}
        </g>
      </Cam>
      {flat > 0 ? <Line pts={[[250, LINE2_Y], [W - 250, LINE2_Y]]} d={seg(f, 3100, 3126)} sw={5.5} /> : null}
    </g>
  );
};
