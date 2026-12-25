import React from "react";
import { Ink } from "../components/Ink";
import { clamp, frac, inCubic, inOut, mix, seg, smooth, step, swell } from "../components/motion";
import { Burst, Gear, RobotHead } from "../components/Props";
import { BIG, cellOf } from "../config/state";
import { BASE, BLUE, LINE, T, WHITE } from "../config/tokens";
import { Place, SceneProps, zoom } from "./common";

/** 08 · both: experience (the gear) and AI (the agent) are drawn out of the two heads, circle each other and lock into one emblem. */
const CX = 540, CY = 738;

export const Scene08: React.FC<SceneProps> = ({ f }) => {
  const c = T.s08, s = 2.35, sw = LINE / s, X0 = 40, Y0 = BASE - 241 * s;
  const [tx, ty] = cellOf(BIG, "tr"), e = inOut(seg(f, 597, 611)), k = mix(0.22, 1, e);
  const t = inCubic(seg(f, c.join[0], c.merge)), r = 242 * (1 - t), phi = t * Math.PI * 1.5;
  const gx = CX - r * Math.cos(phi), gy = CY - r * Math.sin(phi) * 0.36, rx = CX + r * Math.cos(phi), ry = CY + r * Math.sin(phi) * 0.36;
  const merged = step(f, c.merge, 2.8, 0.5), beat = 0.05 * Math.max(0, Math.sin(((f - c.merge) / 15) * Math.PI * 2)) * (f >= c.merge ? 1 : 0);
  const flow = seg(f, c.icons[0] + 4, c.icons[0] + 10) * (1 - seg(f, c.merge - 4, c.merge));
  return (
    <g transform={`translate(${mix(tx, 0, e)} ${mix(ty, 0, e)}) scale(${k}) translate(${mix(-540, 0, e)} ${mix(-1000, 0, e)})`} opacity={smooth(seg(f, 597, 605))}>
      <Place x={X0} y={Y0} s={s}>
        <g transform={`rotate(${1.1 * Math.sin(f * 0.19)} 70 241)`}><Ink panel="p08" groups={["manL"]} sw={sw} d={seg(f, c.draw[0], c.draw[0] + 14)} /></g>
        <g transform={`rotate(${1.3 * Math.sin(f * 0.19 + 1.7)} 290 241)`}><Ink panel="p08" groups={["manR"]} sw={sw} d={seg(f, c.draw[0] + 4, c.draw[1])} /></g>
        <Ink panel="p08" groups={["laptop"]} sw={sw} d={seg(f, c.draw[0] + 8, c.draw[1])} />
        <RobotHead x={176} y={206} s={0.3 * step(f, c.draw[1] + 2, 2.4, 0.55)} sw={sw * 0.9} line={BLUE} />
        <g transform={zoom(200, 40, 1 + 0.08 * swell(f, c.merge, 3))}><Ink panel="p08" groups={["rays"]} sw={sw} d={seg(f, c.draw[1] - 2, c.draw[1] + 4)} erase={seg(f, c.join[0] + 2, c.join[0] + 9)} fill={false} spread={0.7} /></g>
      </Place>
      {/* what each of them brings */}
      {flow > 0 ? (
        <g fill="none" stroke={BLUE} strokeWidth={LINE} strokeLinecap="round" strokeDasharray="3 17" opacity={flow}>
          <path d={`M 216 850 Q 200 ${gy + 40} ${gx - 30} ${gy + 44}`} strokeDashoffset={-f * 5} />
          <path d={`M 640 892 Q 760 ${ry + 70} ${rx + 14} ${ry + 60}`} strokeDashoffset={-f * 5} />
        </g>
      ) : null}
      {/* the pull before they meet */}
      {f >= c.join[0] && f < c.merge ? [0, 1].map((j) => { const u = frac((f - c.join[0]) / 9 + j * 0.5); return <circle key={j} cx={CX} cy={CY} r={mix(150, 60, u)} fill="none" stroke={BLUE} strokeWidth={LINE - 2} opacity={0.55 * Math.sin(Math.PI * u) * t} />; }) : null}
      {f < c.merge ? (
        <>
          <Gear x={gx} y={gy} size={104 * step(f, c.icons[0], 2.4, 0.55)} rot={f * 3} sw={LINE} fill={WHITE} />
          <RobotHead x={rx} y={ry + 8} s={0.82 * step(f, c.icons[1], 2.4, 0.55)} sw={LINE} />
        </>
      ) : (
        <g transform={zoom(CX, CY, 1 + beat)}>
          <Gear x={CX} y={CY} size={mix(110, 182, merged)} rot={(f - c.merge) * 1.4} sw={LINE} color={BLUE} fill={WHITE} />
          <circle cx={CX} cy={CY} r={mix(30, 52, merged)} fill={WHITE} />
          <RobotHead x={CX} y={CY + 9} s={mix(0.4, 0.61, merged)} sw={LINE} />
        </g>
      )}
      <Burst x={CX} y={CY} t={seg(f, c.merge, c.merge + 14)} n={14} r0={96} r1={128} len={26} sw={LINE} color={BLUE} />
      {[0, 7].map((d) => { const u = seg(f, c.merge + d, c.merge + d + 16); return u > 0 && u < 1 ? <circle key={d} cx={CX} cy={CY} r={mix(90, 142, 1 - Math.pow(1 - u, 3))} fill="none" stroke={BLUE} strokeWidth={LINE * (1 - u)} opacity={clamp((1 - u) * 2)} /> : null; })}
    </g>
  );
};
