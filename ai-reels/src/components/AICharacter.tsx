import React from "react";
import { BLUE } from "../config/colors";
import { Cut, boxOf, tf } from "./Cut";

/** CHARACTER C — the AI: the blue four-pointed star with its small face (the largest drawing of it in the storyboard,
 *  panel 02), and two small stars beside it that twinkle. (x, y) is its centre on the canvas, `size` its width in px. */
const B = boxOf("02", "star");
export const spark = "M0 -1Q0.16 -0.16 1 0Q0.16 0.16 0 1Q-0.16 0.16 -1 0Q-0.16 -0.16 0 -1Z";
export const Spark: React.FC<{ x: number; y: number; r: number; k?: number }> = ({ x, y, r, k = 1 }) => k <= 0.02 ? null : <path d={spark} fill={BLUE} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(r * k).toFixed(2)})`} />;
export const AICharacter: React.FC<{ x: number; y: number; size: number; f: number; k?: number; sx?: number; sy?: number; rot?: number; sparks?: number }> = ({ x, y, size, f, k = 1, sx = 1, sy = 1, rot = 0, sparks = 1 }) => {
  if (k <= 0.01) return null;
  const s = (size / B.w) * k;
  return (
    <g>
      <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${(s * sx).toFixed(4)} ${(s * sy).toFixed(4)}) translate(${-B.cx} ${-B.cy})`}><Cut panel="02" name="star" /></g>
      {sparks > 0 ? (
        <>
          <Spark x={x - size * 0.5 * k} y={y - size * 0.42 * k} r={size * 0.11} k={sparks * k * (0.8 + 0.25 * Math.sin(f / 3.2))} />
          <Spark x={x + size * 0.46 * k} y={y - size * 0.34 * k} r={size * 0.075} k={sparks * k * (0.8 + 0.25 * Math.sin(f / 2.6 + 2))} />
        </>
      ) : null}
    </g>
  );
};
void tf;
