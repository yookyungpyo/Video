import React from "react";
import { Cut, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { PaperPlane } from "../components/PaperPlane";
import { In, PLACE } from "../components/Stage";
import { INSIDE, ThoughtBubble } from "../components/ThoughtBubble";
import { BLUE } from "../config/colors";
import { inCubic, inOut, mix, outCubic, seg, step } from "../config/motion";

/** SCENE 03 · 105–165 · he knows what will go wrong. In the bubble a paper plane sets out — and a wind he has thought
 *  up takes hold of it and turns it over and over. Below, he raises a finger: told you. */

export const Scene03: React.FC<{ f: number }> = ({ f }) => {
  if (f < 105 || f >= 165) return null;
  const t = f - 105, pop = 0.35 + 0.65 * step(f, 104, 2.2, 0.6), rise = 0, drop = -260 * (1 - outCubic(seg(f, 105, 112)));       // the camera came up from the desk: the thought comes down into view
  const wind = inOut(seg(f, 116, 132)), flat = inCubic(seg(f, 156, 165));
  const rot = 5 * t + 0.16 * t * t;
  const u = outCubic(seg(f, 107, 122)), away = inCubic(seg(f, 154, 164));
  const px = mix(-70, INSIDE.cx, u) + wind * 34 * Math.cos(t / 3.1) + 260 * away, py = INSIDE.cy + 10 * (1 - u) + wind * 24 * Math.sin(t / 2.3);
  const trail = Array.from({ length: 16 }, (_, i) => { const g = Math.max(107, f - i * 1.3) - 105, uu = outCubic(seg(g + 105, 107, 122)), w = inOut(seg(g + 105, 116, 132)); return `${(mix(-70, INSIDE.cx, uu) + w * 34 * Math.cos(g / 3.1)).toFixed(1)} ${(INSIDE.cy + 10 * (1 - uu) + w * 24 * Math.sin(g / 2.3)).toFixed(1)}`; });
  return (
    <g>
      <In p={PLACE.man34}>
        <g transform={`translate(0 ${(rise / 3).toFixed(1)})`}><g transform={tf(120, 492, 0, 1, 1 + 0.008 * Math.sin(f / 6))}><Cut panel="03" name="man" /></g></g>
        <Cut panel="03" name="ticks" transform={tf(216, 308, 0, step(f, 120, 1.8, 0.5))} />
      </In>
      <g transform={`translate(0 ${drop.toFixed(1)})`}><In p={PLACE.bubble}>
        <ThoughtBubble k={pop}>
          <g transform={`translate(${INSIDE.cx} ${INSIDE.cy}) rotate(${(rot * wind).toFixed(1)}) scale(${(wind * (1 + 0.7 * flat)).toFixed(3)} ${(wind * (1 - 0.94 * flat)).toFixed(3)}) translate(${-INSIDE.cx} ${-INSIDE.cy})`}><Cut panel="03" name="swirl" /></g>
          {f < 119 ? <path d={`M${trail.join("L")}`} fill="none" stroke={BLUE} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} /> : null}
          <PaperPlane kind="idea" x={px} y={py} size={112} rot={wind * (22 * Math.sin(t / 2.6) + 720 * inOut(seg(f, 128, 152)))} roll={1 - wind * 0.28 * (1 - Math.cos(t / 1.9))} />
        </ThoughtBubble>
      </In></g>
      <KineticText f={f} out={158} outDur={4} lines={[
        { at: 109, words: [{ t: "뭐가", size: 88 }, { t: "문제", size: 122, blue: true, fx: "shake", d: 4 }, { t: "일지", size: 88, join: true, d: 8 }] },
        { at: 134, words: [{ t: "알고.", size: 150, fx: "punch" }] },
      ]} />
    </g>
  );
};
