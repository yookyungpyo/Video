import React from "react";
import { Cut, Panel, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { SpeedLines } from "../components/MotionLines";
import { WHITE } from "../config/colors";
import { K } from "../config/timeline";
import { WhipPan } from "../transitions/WhipPan";

/** SCENE 03 · 00:04–00:06.6 · the treadmill. He runs faster and faster with his papers — and stays exactly where he is.
 *  The legs are two cut-outs that swing at the hip; body, head and papers ride on the stride, each a little late.
 *  At 00:06.2 everything stops at once. */
const S = 0.78 * K, OX = 119, OY = 461;
export const STOP3 = 186;

export const Scene03: React.FC<{ f: number }> = ({ f }) => {
  if (f < 117 || f >= 202) return null;
  const t = Math.min(f, STOP3) - 120;
  const phase = 0.5 * t + (0.42 * t * t) / 66;              // the stride gets faster
  const travel = 26 * t + (16 * t * t) / 66;                // … and so does the belt
  const c = (1 - Math.cos(phase)) / 2, bob = 2.4 * Math.cos(2 * phase);
  const ride = `translate(0 ${bob.toFixed(2)})`;
  return (
    <g>
    <WhipPan f={f} at={117} dur={7} role="in" id="whip03in">
      <WhipPan f={f} at={194} dur={7} role="out" id="whip03out">
        <SpeedLines x={20} y={OY + 120 * S} w={330} h={300 * S} travel={travel * 2.2} n={8} sw={13} />
        <SpeedLines x={90} y={OY + 372 * S} w={330} h={44 * S} travel={travel * 2.2} n={3} sw={13} />
        <Panel x={OX} y={OY} s={S}>
          <Cut panel="03" name="mill" />
          <g stroke={WHITE} strokeWidth={3} strokeLinecap="round">{Array.from({ length: 9 }, (_, i) => { const x = 28 + ((((i * 26 - travel * 0.5) % 234) + 234) % 234); return <line key={i} x1={x} y1={453} x2={x - 9} y2={453} />; })}</g>
          <Cut panel="03" name="legB" transform={tf(104, 316, -36 * c, 1, 1, 0, bob * 0.5)} />
          <g transform={ride}><Cut panel="03" name="torso" /></g>
          <Cut panel="03" name="legF" transform={tf(118, 318, 30 * c, 1, 1, 0, bob * 0.5)} />
          <g transform={`${ride} ${tf(200, 250, 1.6 * Math.sin(2 * phase - 0.9), 1, 1, 0, 2.2 * Math.cos(2 * phase - 0.9))}`}><Cut panel="03" name="papers" /></g>
          <g transform={`${ride} ${tf(116, 188, 2.2 * Math.sin(phase - 0.5))}`}><Cut panel="03" name="head" /></g>
          <Cut panel="03" name="ticks" transform={`${ride} ${tf(160, 100, 0, 0.92 + 0.1 * Math.abs(Math.sin(phase)))}`} />
        </Panel>
      </WhipPan>
    </WhipPan>
        <KineticText f={f} out={193} outDur={3} lines={[
          { at: 124, words: [{ t: "내가", size: 80 }, { t: "못하는", size: 80 }, { t: "일은", size: 80 }] },
          { at: 140, words: [{ t: "여전히", size: 100, fx: "up" }, { t: "그대로다.", size: 100, blue: true, fx: "punch", d: 5 }] },
        ]} />
    </g>
  );
};
