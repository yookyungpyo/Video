import React from "react";
import { Ink } from "../components/Ink";
import { inCubic, outExpo, ring, seg, smooth, swell } from "../components/motion";
import { Bubble, CheckBox, Robot, Slab } from "../components/Props";
import { BASE, BLUE, LINE, T } from "../config/tokens";
import { Place, SceneProps, fall, zoom } from "./common";

/** 02 · the senior: the work gets done, check after check — and the AI agent stays switched off. */
const CHECKS = [[532, 716], [654, 716], [532, 838], [654, 838]];
const SLABS = [[214, 0], [196, -8], [206, 6], [188, -4], [200, 5]];

export const Scene02: React.FC<SceneProps> = ({ f }) => {
  const c = T.s02, s = 2.05, sw = LINE / s, X0 = 52, Y0 = BASE - 259 * s;
  const settle = 1 + 0.12 * (1 - outExpo(seg(f, 90, 102)));
  const exit = inCubic(seg(f, 174, 180));
  const typing = Math.sin(f * 1.4) * seg(f, 106, 112);
  const off = smooth(seg(f, c.slash + 1, c.slash + 6));
  const pulse = c.checks.reduce((n, at) => n + swell(f, at + 3, 2.5), 0);
  return (
    <g transform={`translate(${-exit * 180} 0) ${zoom(540, 1000, settle)}`} opacity={1 - exit}>
      {SLABS.map(([wide, dx], i) => {
        const at = i === 0 ? 101 : c.checks[i - 1] + 9;
        if (f < at - 7) return null;
        return <Slab key={i} x={892 + dx} y={BASE - 3 - i * 31 + (i === 0 ? 0 : fall(f, at, 190))} wide={wide} sw={LINE} d={i === 0 ? seg(f, 96, 104) : 1} squash={0.16 * swell(f, at, 2)} />;
      })}
      <Place x={X0} y={Y0} s={s}>
        <g transform={`translate(0 ${typing * 0.5})`}><Ink panel="p02" groups={["man"]} sw={sw} d={seg(f, c.draw[0], c.draw[1])} /></g>
        <Ink panel="p02" groups={["laptop"]} sw={sw} d={seg(f, c.draw[0] + 5, c.draw[1] + 3)} />
        <g transform={zoom(165, 110, 1 + 0.07 * pulse)}><Ink panel="p02" groups={["rays"]} sw={sw} d={seg(f, 105, 111)} fill={false} spread={0.6} /></g>
      </Place>
      {CHECKS.map(([x, y], i) => {
        const at = c.checks[i];
        return <CheckBox key={i} x={x} y={y} s={1.15 * (1 + 0.1 * swell(f, at + 3, 2.2))} sw={LINE} box={seg(f, at - 7, at - 1)} tick={seg(f, at, at + 4)} />;
      })}
      {f >= c.bubble[0] ? (
        <g transform={`rotate(${3 * ring(f, c.slash + 2, 8, 6)} 862 800)`}>
          <Bubble x={862} y={800} r={116} sw={LINE} d={seg(f, c.bubble[0], c.bubble[0] + 8)} />
          <Robot x={862} y={790} s={0.88} sw={LINE} d={seg(f, c.bubble[0] + 3, c.bubble[1] + 1)} mood={off > 0.5 ? "sleep" : "happy"} on={1 - off} armL={-10} armR={-10} />
          {f >= c.slash ? <line x1={948} y1={714} x2={776} y2={886} stroke={BLUE} strokeWidth={16} strokeLinecap="round" pathLength={1} strokeDasharray={`${outExpo(seg(f, c.slash, c.slash + 5))} 2`} /> : null}
        </g>
      ) : null}
    </g>
  );
};
