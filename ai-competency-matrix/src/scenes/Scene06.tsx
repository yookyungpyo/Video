import React from "react";
import { Ink } from "../components/Ink";
import { inOut, mix, outExpo, seg, smooth, step } from "../components/motion";
import { Card, Robot } from "../components/Props";
import { BIG, cellOf } from "../config/state";
import { BASE, LINE, T } from "../config/tokens";
import { Place, SceneProps } from "./common";

/** 06 · neither: inside the lower-left field. Both gauges drain, and everything around the figure slows down and stops. */
const GHOSTS = [[722, 728, 0, -8], [884, 792, 2, 6], [990, 912, 1, 10]];

export const Scene06: React.FC<SceneProps> = ({ f }) => {
  const c = T.s06, s = 2.3, sw = LINE / s;
  const enter = 1 - outExpo(seg(f, 450, 462));
  const [bx, by] = cellOf(BIG, "bl"), leave = inOut(seg(f, T.s07.grow[0], 541)), k = mix(1, 0.22, leave);
  // time runs out: `tau` is a clock that slows to a standstill
  const [a, b] = c.stop, tau = f < a ? f : f < b ? f - (f - a) ** 2 / (2 * (b - a)) : b - (b - a) / 2, slow = 1 - smooth(seg(f, a, b));
  const sink = smooth(seg(f, a + 4, b + 2));
  return (
    <g transform={`translate(${-enter * 1200 + mix(0, bx, leave)} ${mix(0, by, leave)}) scale(${k}) translate(${mix(0, -540, leave)} ${mix(0, -1000, leave)})`} opacity={1 - smooth(seg(f, 533, 540))}>
      <circle cx={445} cy={1085} r={300 * step(f, c.disc, 3.4, 0.7)} fill="#E7E7E7" />
      {GHOSTS.map(([x, y, kind, rot], i) => (
        <g key={i} opacity={mix(0.5, 1, slow) * seg(f, 456 + i * 3, 462 + i * 3)}>
          <Card x={x + 14 * Math.sin(tau * 0.12 + i * 2)} y={y + 11 * Math.sin(tau * 0.1 + i * 1.7)} s={1.05} rot={rot + 4 * Math.sin(tau * 0.09 + i)} kind={kind} sw={LINE} bad={1} ghost />
        </g>
      ))}
      <Robot x={826} y={mix(1016 + Math.sin(tau * 0.21) * 8 * slow, 1204, sink)} s={1.4} rot={13 * sink} sw={LINE} mood="sleep" on={0.55 * slow * (0.6 + 0.4 * Math.sin(f * 1.5))} armL={-14} armR={-14} />
      <Place x={150} y={BASE - 226 * s} s={s}>
        <Ink panel="p06" groups={["man"]} sw={sw} d={seg(f, 452, 465)} />
        <g transform={`rotate(${4 * Math.sin(tau * 0.3) * slow} 234 60)`}><Ink panel="p06" groups={["scribble"]} sw={sw} d={seg(f, 463, 480)} fill={false} spread={0.5} /></g>
      </Place>
    </g>
  );
};
