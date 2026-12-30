import React from "react";
import { Cut, Panel, tf } from "../components/Cut";
import { Document } from "../components/Document";
import { KineticText } from "../components/KineticText";
import { Burst } from "../components/MotionLines";
import { GameScreen } from "../components/Smartphone";
import { inCubic, seg, step, swell } from "../components/motion";
import { BLUE } from "../config/colors";
import { K } from "../config/timeline";
import { GAME_T0 } from "./Scene05";

/** SCENE 08 · 00:21–00:22.8 · the moment. His glasses fill the frame. In the left lens: her rabbit, jumping on, step
 *  after step. In the right lens: his plans, the same sheet landing on the same pile. Then everything stops. */
const OY = 420, HIT = 660;
const L = { x: 57, y: 270, r: 79 }, R = { x: 232, y: 269, r: 68 };
export const PIE8: [number, number] = [R.x * K, OY + (R.y - 8) * K];

export const Scene08: React.FC<{ f: number }> = ({ f }) => {
  if (f < 630 || f >= 684) return null;
  const t = Math.min(f, HIT);                               // at the hit, both worlds hold still
  const side = Math.sin(((t - 634) / 11) * Math.PI) * (t > 634 ? 1 : 0) * (1 - seg(t, 654, 660));   // his eyes go from one lens to the other
  const punch = 1 + 0.07 * step(f, HIT, 1.3, 0.5);
  const zin = 1 + 2.6 * inCubic(seg(f, 677, 684));
  const drop = ((t - 630) % 9) / 9, n = Math.floor((t - 630) / 9);
  return (
    <g>
      <g transform={`${tf(PIE8[0], PIE8[1], 0, zin)} ${tf(540, 1380, 0, punch)}`}>
        <Panel x={0} y={OY} s={K}>
          <g transform={`translate(${(3 * side).toFixed(2)} 0)`}>
            <defs>
              <clipPath id="lensL"><circle cx={L.x} cy={L.y} r={L.r + 1.5} /></clipPath>
              <clipPath id="lensR"><circle cx={R.x} cy={R.y} r={R.r + 1.5} /></clipPath>
            </defs>
            <g clipPath="url(#lensL)">
              <circle cx={L.x} cy={L.y} r={L.r + 2} fill={BLUE} />
              <g transform={`translate(${L.x + 6} ${L.y - 6}) scale(1.36)`}><GameScreen t={t - GAME_T0} clipId="g08" round={0} /></g>
            </g>
            <g clipPath="url(#lensR)">
              <circle cx={R.x} cy={R.y} r={R.r + 2} fill={BLUE} />
              {[4, 3, 2, 1, 0].map((i) => <Document key={i} x={R.x - 2 + ((n + i) % 2 ? 2.5 : -2) + i * 0.6} y={R.y + 10 + i * 4.2} size={84} rot={8 + ((n + i) % 3) * 2 - 2} />)}
              <Document x={R.x - 1} y={R.y + 8 - 130 * (1 - inCubic(Math.min(1, drop * 1.5)))} size={84} rot={8 - 10 * (1 - drop)} sy={drop > 0.67 ? 1 - 0.1 * Math.sin(Math.PI * (drop - 0.67) / 0.33) : 1} />
            </g>
            <Cut panel="08" name="face" />
            <Cut panel="08" name="browL" transform={`translate(0 ${(-3.5 * Math.max(0, -side) - 4 * swell(f, HIT, 2)).toFixed(2)})`} />
            <Cut panel="08" name="browR" transform={`translate(0 ${(-3.5 * Math.max(0, side) - 4 * swell(f, HIT, 2)).toFixed(2)})`} />
            <Cut panel="08" name="mouth" transform={tf(140, 412, 0, 0.82 + 0.18 * step(f, HIT, 1.4, 0.5))} />
          </g>
        </Panel>
        <Burst x={540} y={1400} r0={620} r1={820} k={seg(f, HIT, HIT + 9)} n={9} from={205} to={335} sw={16} />
      </g>
      <KineticText f={f} out={676} outDur={3} lines={[
        { at: 636, words: [{ t: "그", size: 84 }, { t: "순간", size: 84 }] },
        { at: 648, words: [{ t: "깨달았다.", size: 132, blue: true, fx: "punch" }] },
      ]} />
    </g>
  );
};
