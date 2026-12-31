import React from "react";
import { Art } from "../components/Art";
import { BG, BLUE } from "../design/colors";
import { BLUE_W, INK_W, P, tr } from "../design/layout";
import { inCubic, seg, step, swell } from "../utils/easing";
import { blueOf, toPath } from "../utils/pathUtils";

/** SCENE 03 · 165–240 · a company sells running shoes. Close on the laces: the blue lace goes through eyelet after
 *  eyelet (a small click each), the shoe is drawn around it, the camera snaps back. The shoe floats; then the lace is
 *  pulled taut — and let go. */
const LACES = blueOf("p03", { s: 1, ox: 0, oy: 0 }).slice(1).sort((a, b) => a[0][0] - b[0][0]);   // the short pieces between the eyelets
export const CLICKS = LACES.map((_, i) => 170 + i * 3);

export const Scene03Shoes: React.FC<{ f: number }> = ({ f }) => {
  if (f < 160 || f >= 250) return null;
  const p = P.p03, sw = INK_W / p.s;
  const float = f >= 192 ? 1 : 0;
  const pull = seg(f, 224, 235), gone = inCubic(seg(f, 233, 243));
  const y = float * 5 * Math.sin((f - 192) / 9) - 6 * pull, rot = float * 1.3 * Math.sin((f - 192) / 14) + 2.5 * pull;
  return (
    <g transform={`translate(${(-1500 * gone).toFixed(1)} ${(60 * gone).toFixed(1)}) translate(540 760) rotate(${rot.toFixed(2)}) scale(${(1 - 0.25 * gone).toFixed(3)}) translate(-540 ${(-760 + y).toFixed(2)})`}>
      <g transform={tr(p)}>
        <Art panel="p03" layers={["shoe"]} d={seg(f, 168, 192)} spread={0.45} order="right" sw={sw} fillColor={BG} />
        {LACES.map((q, i) => {
          const d = seg(f, CLICKS[i] - 3, CLICKS[i]);
          if (d <= 0) return null;
          const c = q[Math.floor(q.length / 2)], k = 1 + 0.3 * swell(f, CLICKS[i], 1.5);
          return <path key={i} d={toPath(q)} fill="none" stroke={BLUE} strokeWidth={(BLUE_W * 0.8) / p.s} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${d} 2`} transform={`translate(${c[0]} ${c[1]}) scale(${k.toFixed(3)}) translate(${-c[0]} ${-c[1]})`} />;
        })}
      </g>
    </g>
  );
};
void step;
