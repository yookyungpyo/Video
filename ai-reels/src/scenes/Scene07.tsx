import React from "react";
import { AICharacter } from "../components/AICharacter";
import { Cut, Panel, ScreenClip, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { Game } from "../components/Smartphone";
import { seg, step } from "../components/motion";
import { K } from "../config/timeline";
import { GAME_T0 } from "./Scene05";

/** SCENE 07 · 00:18.6–00:21 · "yes. so I used AI." Stillness first. One small nod. Then a shrug, and on her open palm
 *  the star appears, as if that were the most ordinary thing in the world. Nothing else moves much: that is the joke. */
const OY = 258;

export const Scene07: React.FC<{ f: number }> = ({ f }) => {
  if (f < 558 || f >= 630) return null;
  const nod = Math.sin(Math.PI * seg(f, 564, 574));
  const shrug = step(f, 583, 2.4, 0.55) * (1 - 0.45 * seg(f, 596, 612));
  const star = step(f, 587, 1.8, 0.45);
  return (
    <g>
      <Panel x={0} y={OY} s={K}>
        <g transform={`translate(0 ${(-3.2 * shrug).toFixed(2)})`}>
          <Cut panel="07" name="body" />
          <ScreenClip id="scr07" panel="07" name="screen" />
          <g clipPath="url(#scr07)"><g transform="translate(253 266) rotate(10) scale(0.47)"><Game t={Math.max(f, 564) - GAME_T0} /></g></g>
        </g>
        <g transform={tf(176, 258, 4.5 * nod, 1, 1, 0, 1.2 * nod - 1.6 * shrug)}><Cut panel="07" name="head" /></g>
        <Cut panel="07" name="bticks" transform={tf(50, 150, 0, step(f, 590, 1.6, 0.45))} />
      </Panel>
      <AICharacter x={48 * K} y={OY + (204 - 3.2 * shrug) * K + 6 * Math.sin(f / 5) - 40 * (1 - star)} size={340} f={f} k={star} sparks={0} />
      <KineticText f={f} out={581} outDur={1} top={396} lines={[{ at: 565, words: [{ t: "“응.", size: 150, fx: "pop" }] }]} />
      <KineticText f={f} out={900} lines={[{ at: 583, words: [{ t: "그래서", size: 84, fx: "calm" }, { t: "AI", size: 112, blue: true, fx: "pop", d: 5 }, { t: "썼는데?”", size: 84, fx: "calm", d: 8 }] }]} />
    </g>
  );
};
