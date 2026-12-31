import React from "react";
import { Cut, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { Burst } from "../components/MotionLines";
import { PaperPlane } from "../components/PaperPlane";
import { In, PLACE } from "../components/Stage";
import { INSIDE, ThoughtBubble } from "../components/ThoughtBubble";
import { BLACK, BLUE } from "../config/colors";
import { inCubic, mix, outExpo, ring, seg, step, swell } from "../config/motion";
import { T } from "../config/timing";

/** SCENE 04 · 165–225 · he knows where it will get stuck. Brick by brick a wall goes up in the bubble; the plane comes
 *  in fast, hangs for five frames — and folds its nose on the wall. He nods. */
const WALL = 180, BW = 38, BH = 17;
const BRICKS = Array.from({ length: 12 }, (_, r) => Array.from({ length: 4 }, (_, c) => ({ x: WALL + c * (BW + 3) - (r % 2 ? BW / 2 : 0), y: 222 - (r + 1) * (BH + 3), at: 166 + r * 1.5 + c * 0.7 }))).flat();

export const Scene04: React.FC<{ f: number }> = ({ f }) => {
  if (f < 165 || f >= 225) return null;
  const fly = f < 196 ? mix(-80, 96, outExpo(seg(f, 186, 196))) : mix(96, WALL - 56, seg(f, 196, T.hit));   // fast, then five slow frames
  const hit = f >= T.hit, after = f - T.hit;
  const drop = inCubic(seg(f, T.hit + 5, T.hit + 17));
  const crash = inCubic(seg(f, 215, 225));
  return (
    <g>
      <In p={PLACE.man34}>
        <g transform={tf(120, 492, 0, 1, 1 - 0.03 * swell(f, 166, 2), 0, 3 * swell(f, T.hit + 3, 3) + 2.4 * swell(f, T.hit + 11, 3))}><Cut panel="04" name="man" /></g>
        <Cut panel="04" name="ticks" transform={tf(232, 312, 0, step(f, T.hit + 2, 1.8, 0.5))} />
      </In>
      <In p={PLACE.bubble}>
        <ThoughtBubble>
          {BRICKS.map((b, i) => { const e = outExpo(seg(f, b.at, b.at + 5)); return e <= 0 ? null : <rect key={i} x={b.x + (1 - e) * 70} y={b.y + crash * (260 + 14 * (i % 5))} width={BW} height={BH} fill={BLACK} transform={crash > 0 ? `rotate(${((i % 2 ? 1 : -1) * 30 * crash).toFixed(1)} ${b.x} ${b.y})` : undefined} />; })}
          {f >= 186 ? <PaperPlane kind="idea" x={fly + (hit ? 2 * ring(f, T.hit, 5, 4) : 0) - 16 * drop} y={INSIDE.cy + 4 + 86 * drop} size={112} rot={hit ? 6 * ring(f, T.hit, 6, 5) + 58 * drop : -2} squash={hit ? 0.78 + 0.1 * Math.min(1, after / 8) : 1} /> : null}
          <Burst x={WALL - 4} y={INSIDE.cy - 6} r0={10} r1={54} k={seg(f, T.hit, T.hit + 9)} n={9} from={110} to={250} sw={5} color={BLUE} />
        </ThoughtBubble>
      </In>
      <KineticText f={f} out={217} outDur={4} lines={[
        { at: 168, words: [{ t: "어디서", size: 88 }, { t: "막힐지도", size: 122, blue: true, fx: "slide", d: 22 }] },
        { at: T.hit + 3, words: [{ t: "알고.", size: 150, fx: "punch" }] },
      ]} />
    </g>
  );
};
