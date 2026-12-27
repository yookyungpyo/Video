import React from "react";
import { Line } from "../components/Stage";
import { fit } from "../components/Type";
import { inOut, mix, outCubic, seg, step } from "../components/motion";
import { HITS } from "../config/timeline";
import { INK, KR, LINE, PS, SAFE } from "../config/tokens";
import { RULE } from "./S10";

/** 00:26–00:30 · THINK rises from the one line that is left. Then BIGGER — and it is the size of the word that says it:
 *  it grows until it is as wide as the frame allows. From 00:27.5 nothing moves any more. */
const WIDE = SAFE.right - SAFE.left;
const BIG = fit("BIGGER", 800, WIDE, 400), SMALL = 120;
const Y_THINK = RULE - 24, Y_BIG = 1062;

export const End: React.FC<{ f: number }> = ({ f }) => {
  if (f < 1552) return null;
  const up = outCubic(seg(f, 1560, 1578));
  const k = mix(0.4, 1, step(f, HITS.bigger, 5.5, 0.6));
  return (
    <g fontFamily={KR} fontWeight={800} fill={INK}>
      <defs><clipPath id="thinkClip"><rect x={0} y={RULE - 200} width={1080} height={200 - LINE * PS / 2} /></clipPath></defs>
      {f >= 1560 ? <g clipPath={f < 1582 ? "url(#thinkClip)" : undefined}><text x={SAFE.left - 4} y={Y_THINK + (1 - up) * 150} fontSize={SMALL} letterSpacing="0.01em">THINK</text></g> : null}
      {f < 1600 ? <Line pts={[[SAFE.left, RULE], [SAFE.right, RULE]]} d={1 - inOut(seg(f, 1578, 1596))} sw={LINE * PS} /> : null}
      {f >= HITS.bigger ? <text x={SAFE.left - 8} y={Y_BIG} fontSize={BIG} transform={`translate(${SAFE.left} ${Y_BIG}) scale(${k.toFixed(4)}) translate(${-SAFE.left} ${-Y_BIG})`}>BIGGER</text> : null}
    </g>
  );
};
