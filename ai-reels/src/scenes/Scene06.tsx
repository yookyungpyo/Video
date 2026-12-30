import React from "react";
import { Cut, Panel, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { GameScreen } from "../components/Smartphone";
import { outCubic, seg, smooth, step, swell } from "../components/motion";
import { K } from "../config/timeline";
import { GAME_T0 } from "./Scene05";

/** SCENE 06 · 00:16.4–00:18.6 · "you can't code." Out of the phone: there are two of them. He looks at the game, then at
 *  her — the eyes go wide, the glasses jump, the finger stabs at the phone. She does not move. The last 0.3 s stand still. */
const OY = 336, HOLD = 548;
const PH: [number, number] = [143, 337];                    // the phone's screen in panel 06

export const Scene06: React.FC<{ f: number }> = ({ f }) => {
  if (f < 492 || f >= 558) return null;
  const t = Math.min(f, HOLD);
  const z = 1 + 1.9 * (1 - outCubic(seg(f, 492, 502)));
  const turn = step(t, 505, 2, 0.6);                        // from the phone to her
  const wide = 1 + 0.5 * swell(t, 508, 2.5) + 0.22 * smooth(seg(t, 508, 512));
  const hop = 6 * swell(t, 509, 2.2);
  const jab = swell(t, 512, 2.2) + 0.8 * swell(t, 527, 2.2);
  return (
    <g>
      <g transform={tf(PH[0] * K, OY + PH[1] * K, 0, z)}>
        <Panel x={0} y={OY} s={K}>
          <Cut panel="06" name="body" />
          <Cut panel="06" name="designer" transform={`translate(0 ${(0.5 * Math.sin(t / 10)).toFixed(2)})`} />
          <g transform={tf(60, 305, 4 - 6.5 * turn, 1, 1, 0, -hop)}>
            <Cut panel="06" name="head" />
            <Cut panel="06" name="pupilL" transform={tf(71, 216, 0, wide, wide, 1 + 3.5 * turn, 4 - 4.5 * turn)} />
            <Cut panel="06" name="pupilR" transform={tf(112, 220, 0, wide, wide, 1 + 3 * turn, 4 - 4.5 * turn)} />
            <Cut panel="06" name="mouth" transform={tf(71, 270, 0, 0.7 + 0.3 * turn, 0.5 + 0.5 * step(t, 506, 1.8, 0.5))} />
          </g>
          <Cut panel="06" name="phone" />
          <g transform={`translate(${PH[0]} ${PH[1]}) rotate(11.5) scale(0.5 0.535)`}><GameScreen t={t - GAME_T0} clipId="g06" round={20} /></g>
          <Cut panel="06" name="point" transform={`translate(${(7 * jab).toFixed(2)} ${(-1.5 * jab).toFixed(2)})`} />
          <Cut panel="06" name="ticks" transform={tf(105, 110, 0, step(t, 509, 1.6, 0.45))} />
        </Panel>
      </g>
      <KineticText f={f} out={900} lines={[
        { at: 495, words: [{ t: "“야,", size: 92 }, { t: "너", size: 92 }] },
        { at: 506, words: [{ t: "코딩", size: 108, blue: true, fx: "punch" }, { t: "못하잖아?”", size: 94, fx: "punch", d: 3 }] },
      ]} />
    </g>
  );
};
