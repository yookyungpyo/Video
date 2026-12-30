import React from "react";
import { Cut, boxOf } from "./Cut";

/** The plan: one sheet with the same blue pie chart, every time (panel 01's drawing). `size` is its width in px. */
const B = boxOf("01", "doc");
export const Document: React.FC<{ x: number; y: number; size: number; rot?: number; sx?: number; sy?: number }> = ({ x, y, size, rot = 0, sx = 1, sy = 1 }) => {
  const s = size / B.w;
  return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${(s * sx).toFixed(4)} ${(s * sy).toFixed(4)}) translate(${-B.cx} ${-B.cy})`}><Cut panel="01" name="doc" /></g>;
};
