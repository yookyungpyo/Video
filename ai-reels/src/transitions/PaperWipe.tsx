import React from "react";
import { BLACK, WHITE } from "../config/colors";
import { inCubic, mix, outCubic, seg } from "../components/motion";

/** One sheet flies at the camera and covers the frame: for a moment everything is white paper. */
export const PaperWipe: React.FC<{ f: number; at: number; dur: number; x: number; y: number }> = ({ f, at, dur, x, y }) => {
  const e = inCubic(seg(f, at, at + dur));
  if (e <= 0) return null;
  const w = mix(230, 3400, e), h = w * 1.3, cx = mix(x, 540, e), cy = mix(y, 960, e);
  return <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={w * 0.03} fill={WHITE} stroke={BLACK} strokeWidth={mix(10, 60, e)} transform={`rotate(${(-12 * (1 - e)).toFixed(2)} ${cx} ${cy})`} />;
};
/** … and the sheet comes down again: it shrinks onto a place in the next picture (there it is the screen of her tablet) */
export const PaperLand: React.FC<{ f: number; at: number; dur: number; x: number; y: number; w: number; rot?: number }> = ({ f, at, dur, x, y, w: w1, rot = 0 }) => {
  if (f < at || f >= at + dur) return null;
  const e = outCubic(seg(f, at, at + dur));
  const w = mix(3400, w1, e), h = w * 1.3 * mix(1, 0.62, e), cx = mix(540, x, e), cy = mix(960, y, e);
  return <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={w * 0.03} fill={WHITE} stroke={BLACK} strokeWidth={mix(60, 9, e)} transform={`rotate(${(rot * e).toFixed(2)} ${cx} ${cy})`} />;
};
