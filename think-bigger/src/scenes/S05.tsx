import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Line, about } from "../components/Stage";
import { inOut, mix, ring, seg, smooth, step } from "../components/motion";
import { LINE, PS, PX, PY } from "../config/tokens";

/** SCENE 05 · 00:09–00:11 · the turn. He leans back and looks up: is that all? The camera pulls away —
 *  and everything he has made so fast fits into one small rectangle in a lot of white. */
/** the small rectangle: centre and scale of the panel when the camera has pulled away */
export const BOX = { cx: 540, cy: 1190, k: 0.19 };
export const boxAt = (e: number, drift = 0) => { const k = mix(1, BOX.k, e) * (1 - 0.1 * drift); return { k, x: mix(PX, BOX.cx, e) - 165 * PS * k * e, y: mix(PY, BOX.cy, e) - 232 * PS * k * e }; };

export const S05: React.FC<{ f: number }> = ({ f }) => {
  if (f < 540 || f >= 660) return null;
  const back = step(f, 541, 6, 0.6);
  const pose: Pose = { "man.head": { r: 9 * (1 - back) + 0.8 * Math.sin(f / 19) }, man: { r: -2.5 * (1 - back) } };
  const M = solve("p05", pose);
  const e = inOut(seg(f, 604, 642));
  const b = boxAt(e, smooth(seg(f, 630, 676)));
  const sw = LINE / Math.pow(b.k, 0.45);
  return (
    <g transform={`translate(${b.x.toFixed(2)} ${b.y.toFixed(2)}) scale(${(PS * b.k).toFixed(5)})`}>
      <defs><clipPath id="boxClip"><rect x={0} y={0} width={330} height={464} /></clipPath></defs>
      <g clipPath={f >= 598 ? "url(#boxClip)" : undefined}>
        <Art panel="p05" layers={["man"]} M={M} sw={sw} fill={false} />
        <g transform={about(225, 120, 1)}><g transform={`rotate(${(5 * ring(f, 592, 14, 12)).toFixed(2)} 225 225)`}><Art panel="p05" layers={["q"]} d={seg(f, 562, 592)} sw={sw} fill={false} /></g></g>
        <Art panel="p05" layers={["ticks"]} d={seg(f, 586, 596)} sw={sw} fill={false} />
      </g>
      <Line pts={[[0, 0], [330, 0], [330, 464], [0, 464], [0, 0]]} d={seg(f, 598, 614)} sw={mix(LINE, 5.5 / (PS * BOX.k), e)} />
    </g>
  );
};
