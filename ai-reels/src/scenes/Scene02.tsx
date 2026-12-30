import React from "react";
import { AICharacter } from "../components/AICharacter";
import { Cut, Panel, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { mix, outCubic, seg, smooth, step, swell } from "../components/motion";
import { K } from "../config/timeline";
import { WhipPan } from "../transitions/WhipPan";
import { STAR, STAR_SIZE, zoom01 } from "./Scene01";

/** SCENE 02 · 00:02.4–00:04 · but something is odd. Everything that flew is gone: only the planner and the star.
 *  His eyes go up, a brow goes up, the head tilts, the hand comes to the chin; the star just bobs, knowing nothing. */
const REST: [number, number] = [800, 640], SIZE = 400;

export const Scene02: React.FC<{ f: number }> = ({ f }) => {
  if (f < 72 || f >= 124) return null;
  const land = outCubic(seg(f, 72, 84));                    // the star of scene 01 (match cut) comes to rest
  const big = STAR_SIZE * zoom01(71);
  const tilt = -3.2 * (1 - step(f, 76, 3.2, 0.7));           // the whole figure leans into the thought
  const brow = step(f, 81, 2, 0.5);
  const cam = 1 + 0.1 * smooth(seg(f, 88, 118));
  return (
    <g>
    <WhipPan f={f} at={117} dur={7} role="out" id="whip02">
      <g transform={tf(420, 1180, 0, cam)}>
        <Panel x={0} y={206} s={K}>
          <g transform={tf(110, 519, tilt, 1, 1 + 0.015 * swell(f, 73, 3))}>
            <Cut panel="02" name="man" />
            <Cut panel="02" name="browL" transform={`translate(0 ${(2 * (1 - brow)).toFixed(2)})`} />
            <Cut panel="02" name="browR" transform={`translate(0 ${(7 * (1 - brow)).toFixed(2)})`} />
            <Cut panel="02" name="ticks" transform={tf(230, 204, 0, step(f, 96, 1.6, 0.5))} />
          </g>
        </Panel>
        <AICharacter x={mix(STAR[0], REST[0], land)} y={mix(STAR[1], REST[1], land) + 9 * Math.sin((f - 72) / 7)} size={mix(big, SIZE, land)} f={f} sparks={land} />
      </g>
    </WhipPan>
      <KineticText f={f} out={113} outDur={4} lines={[
        { at: 74, words: [{ t: "그런데", size: 112, fx: "up" }] },
        { at: 91, words: [{ t: "이상하다.", size: 124, blue: true, fx: "punch" }] },
      ]} />
    </g>
  );
};
