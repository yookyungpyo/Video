import React from "react";
import { Cut } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { In, PLACE, at, zoom } from "../components/Stage";
import { BLACK, PAPER } from "../config/colors";
import { inCubic, mix, outExpo, seg, smooth } from "../config/motion";
import { T } from "../config/timing";

/** SCENE 08 · 435–555 · so clever — and has never done it. From his face the camera pulls back, fast, and the room is
 *  there: to his left and right, stacks of paper nobody has folded. One blank sheet on the desk. Not one plane.
 *  Nothing else moves. He blinks twice and looks down. The sentence is set against that stillness. */
const P = PLACE.alone;
const EYES: [number, number][] = [[131.3, 332], [152.4, 332]];
export const SHEET = at(P, 140, 402);

export const Scene08: React.FC<{ f: number }> = ({ f }) => {
  if (f < 433 || f >= 562) return null;
  const k = mix(4.2, 1, outExpo(seg(f, 436, 470)));
  const c = at(P, 140, 334);
  const take = inCubic(seg(f, 554, 561)), sw = 46 + 4400 * take;         // a sheet comes up off the desk, at the camera, until it is all there is
  const down = smooth(seg(f, 500, 508));
  const blink = (f >= 484 && f < 487) || (f >= 493 && f < 496);
  return (
    <g>
      <g transform={`translate(0 ${(1920 * (1 - outExpo(seg(f, 433, 441)))).toFixed(1)})`}>
        {f < 442 ? <rect x={0} y={0} width={1080} height={1920} fill={PAPER} /> : null}
      <g transform={zoom(c[0], c[1], k)}>
        <In p={P}>
          <Cut panel="08" name="set" />
          {f < 508 && !blink ? EYES.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r={7.7} fill={PAPER} /><circle cx={x + 0.4} cy={y + 0.6 + 1.4 * down} r={2.5} fill={BLACK} /></g>) : null}
        </In>
      </g>
      </g>
      {take > 0 ? <rect x={SHEET[0] - sw / 2} y={SHEET[1] - 60 * take - sw * 0.7} width={sw} height={sw * 1.4} fill={PAPER} stroke={BLACK} strokeWidth={5 + 30 * take} strokeLinejoin="round" /> : null}
      <KineticText f={f} out={471} outDur={3} lines={[{ at: 440, words: [{ t: "그렇게", size: 92, fx: "calm" }, { t: "똑똑", size: 92, blue: true, fx: "calm", d: 4 }, { t: "한데,", size: 92, join: true, fx: "calm", d: 7 }] }]} />
      <KineticText f={f} out={552} outDur={3} lines={[
        { at: 489, words: [{ t: "해본", size: 118 }, { t: "게", size: 118 }] },
        { at: T.nothing, words: [{ t: "없다.", size: 180, blue: true, fx: "drop" }] },
      ]} />
    </g>
  );
};
