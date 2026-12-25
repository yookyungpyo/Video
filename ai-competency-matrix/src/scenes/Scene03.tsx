import React from "react";
import { Ink } from "../components/Ink";
import { clamp, inCubic, outExpo, seg, smooth, step, swell } from "../components/motion";
import { Boulder, Drop, Legs, Rays, gait, groundPerPhase } from "../components/Props";
import { INK, LINE, T } from "../config/tokens";
import { Place, SceneProps } from "./common";

/** 03 · NO LEVERAGE: all that skill pushes one boulder up one slope. It moves a little less with every heave, then not at all. */
const K = 0.4387, TH = Math.atan(K), DEG = (TH * 180) / Math.PI, CS = Math.cos(TH), SN = Math.sin(TH);
const GAIN = [34, 28, 20, 8];

export const Scene03: React.FC<SceneProps> = ({ f }) => {
  const c = T.s03, s = 2.0, sw = LINE / s, X0 = 60, Y0 = 754.2 - K * 60;
  const enter = 1 - outExpo(seg(f, 180, 191)), exit = inCubic(seg(f, T.s04.pan[0], 270));
  let d = -34 + c.heaves.reduce((n, at, i) => n + GAIN[i] * step(f, at, 3.4), 0);
  d += -5 * swell(f, c.stall, 3) - 16 * smooth(seg(f, c.slip[0], c.slip[1]));
  const scrabble = 1.7 * smooth(seg(f, c.stall - 6, c.slip[1] + 4));        // the feet keep working, the boulder does not
  const ph = d / groundPerPhase(44) + scrabble + 0.2;
  const heave = c.heaves.reduce((n, at) => n + swell(f, at, 3), 0);
  const strain = seg(f, c.stall, c.stall + 4), shake = strain * Math.sin(f * 2.1) * 0.7;
  const F = gait(ph, 44, 13), B = gait(ph + 0.5, 44, 13);
  return (
    <g transform={`translate(${enter * 760 - exit * 1250} 0)`}>
      <Place x={X0} y={Y0} s={s}>
        <path d={`M -60 ${248 + 180 * K} L 520 ${248 - 400 * K}`} stroke={INK} strokeWidth={sw} strokeLinecap="round" fill="none" pathLength={1} strokeDasharray={`${seg(f, 180, 190)} 2`} />
        <g transform={`translate(${d * CS} ${-d * SN})`}>
          <Boulder x={300} y={77} r={84} rot={(d / 84) * 57.3} sw={sw} />
          <g transform={`rotate(${-DEG} 120 248)`}>
            <Legs hip={[165, 182.6]} ground={248} front={{ x: F.x - 30, y: F.y, a: F.a }} back={{ x: B.x - 30, y: B.y, a: B.a }} L={46} w={25} sw={sw} />
          </g>
          <g transform={`rotate(${-1.6 * heave + shake * 0.3} 120 248) translate(${shake} 0)`}><Ink panel="p03" groups={["man"]} sw={sw} /></g>
          {c.drops.map((at, k) => {
            const t = (f - at) / 17;
            if (t <= 0 || t >= 1) return null;
            return <Drop key={k} x={142 - 22 * t * (1 + (k % 2) * 0.6) - k * 4} y={52 - 46 * t + 58 * t * t - (k % 2) * 8} rot={-38 - 20 * t} s={0.95 * step(f, at, 1.6) * (1 - Math.pow(t, 4))} sw={sw} />;
          })}
          {strain > 0 ? <g opacity={clamp(1.2 - 0.3 * Math.sin(f * 1.1))}><Rays x={300} y={77} r0={100} r1={124} n={4} from={-68} to={2} sw={sw} d={strain} /></g> : null}
        </g>
      </Place>
    </g>
  );
};
