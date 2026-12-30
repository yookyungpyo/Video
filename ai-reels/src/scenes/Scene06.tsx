import React from "react";
import { Cut, Panel, ScreenClip, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { Game } from "../components/Smartphone";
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
          <Cut panel="06" name="designer" transform={`translate(0 ${(0.5 * Math.sin(t / 10)).toFixed(2)})`} />
          <g transform={tf(40, 519, 1.6 - 2.6 * turn, 1, 1, 2.5 * jab, -hop)}>
            <Cut panel="06" name="man" />
            <ScreenClip id="scr06" panel="06" name="screen" />
            <g clipPath="url(#scr06)"><g transform={`translate(${PH[0]} ${PH[1]}) rotate(11.5) scale(0.56)`}><Game t={t - GAME_T0} /></g></g>
            <Cut panel="06" name="pupilL" transform={tf(71, 216, 0, wide, wide, 1 + 2.5 * turn, 3 - 3.5 * turn)} />
            <Cut panel="06" name="pupilR" transform={tf(112, 220, 0, wide, wide, 1 + 2 * turn, 3 - 3.5 * turn)} />
            <Cut panel="06" name="mouth" transform={tf(71, 270, 0, 0.75 + 0.25 * turn, 0.55 + 0.45 * step(t, 506, 1.8, 0.5))} />
          </g>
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
