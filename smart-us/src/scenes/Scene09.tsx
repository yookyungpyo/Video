import React from "react";
import { Cut, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { PaperFolding } from "../components/PaperFolding";
import { BLUE } from "../config/colors";
import { inCubic, inOut, land, mix, outCubic, outExpo, seg, step } from "../config/motion";
import { T } from "../config/timing";
import { SAFE, widthOf } from "../config/typography";

/** SCENE 09 · 555–615 · not the reasons why not. The sheet from the desk fills the frame — and gets folded: corner,
 *  corner, both edges to the middle, in half. With every fold the view changes, and a blue line snaps along the new
 *  crease. Then his hands, opening the wings. */
const HANDS = { s: 3.76, ox: -1, oy: -8 };
const TOP = 372, STRIKE_Y = TOP + 0.5 * 100;

export const Scene09: React.FC<{ f: number }> = ({ f }) => {
  if (f < 562 || f >= 615) return null;
  const p = T.fold.map((a) => inOut(seg(f, a, a + 7))) as [number, number, number, number];
  const beat = p[0] + p[1] + p[2] + p[3];                   // 0 … 4: which fold we are at
  const k = [1.75, 2.1, 1.9, 1.7, 1.55][Math.min(4, Math.floor(beat + 0.001))], view = mix(k, [2.1, 1.9, 1.7, 1.55, 1.55][Math.min(4, Math.floor(beat + 0.001))], beat % 1);
  const rot = mix(0, -24, inOut(seg(f, T.fold[2] - 2, T.fold[2] + 6))) + mix(0, -40, inOut(seg(f, T.fold[3], T.fold[3] + 8)));
  const tilt = mix(1, 0.78, inOut(seg(f, T.fold[2] - 2, T.fold[2] + 6)));
  const arrive = outExpo(seg(f, 562, 570));
  const hands = f >= 601;
  const w = widthOf("안 되는 이유", 100), strike = outExpo(seg(f, 581, 587)), leave = inCubic(seg(f, 592, 600));
  return (
    <g>
      {!hands ? (
        <g transform={`translate(540 1180) rotate(${rot.toFixed(2)}) scale(${(view * mix(9, 1, arrive)).toFixed(4)} ${(view * mix(9, 1, arrive) * tilt).toFixed(4)})`}>
          <PaperFolding p={p} sw={15 / view / mix(2.2, 1, arrive)} />
        </g>
      ) : null}
      <KineticText f={f} out={597} outDur={3} top={TOP} lines={[
        { at: 564, words: [{ t: "안", size: 100 }, { t: "되는", size: 100 }, { t: "이유", size: 100 }] },
        { at: 581, words: [{ t: "말고,", size: 136, blue: true, fx: "punch" }] },
      ]} />
      {strike > 0 && leave < 1 ? <line x1={mix(SAFE.left - 14, SAFE.left + w + 14, leave)} y1={STRIKE_Y + 4} x2={mix(SAFE.left - 14, SAFE.left + w + 14, strike)} y2={STRIKE_Y - 6} stroke={BLUE} strokeWidth={14} strokeLinecap="round" /> : null}
    </g>
  );
};
void outCubic;

/** the two hands with the finished plane: panel 09 from edge to edge (the sleeves come in over the top of the frame) */
export const Scene09Hands: React.FC<{ f: number }> = ({ f }) => {
  if (f < 601 || f >= 615) return null;
  const pop = land(seg(f, 601, 610), 0.06);
  return (
    <g transform={`translate(540 1920) scale(${(1.1 - 0.1 * pop).toFixed(4)}) translate(-540 -1920)`}>
      <g transform={`translate(${HANDS.ox} ${HANDS.oy}) scale(${HANDS.s})`}>
        <Cut panel="09" name="hands" />
        <Cut panel="09" name="ticks" transform={tf(26, 306, 0, step(f, 604, 1.8, 0.5))} />
      </g>
    </g>
  );
};
