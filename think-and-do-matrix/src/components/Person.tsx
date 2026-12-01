import React from "react";
import { BLACK, WHITE } from "../theme";

// A pictogram person in the manner of sports pictograms: solid, heavy shapes, no face, clean gaps where one part
// crosses another. Seen from the side, facing right. Origin: between the feet; about 276 units tall.
// Angles in degrees: 0 points straight down, positive swings forward (towards +x). A limb is [upper, lower-relative].
export type Limb = [number, number];
export type Pose = { lean?: number; armF?: Limb; armB?: Limb; legF?: Limb; legB?: Limb; bob?: number; nod?: number };
const RAD = Math.PI / 180;
const HIP = -114, SHOULDER = -196;
const limb = (bx: number, by: number, [a1, a2]: Limb, l1: number, l2: number) => {
  const jx = bx + l1 * Math.sin(a1 * RAD), jy = by + l1 * Math.cos(a1 * RAD);
  const ex = jx + l2 * Math.sin((a1 + a2) * RAD), ey = jy + l2 * Math.cos((a1 + a2) * RAD);
  return { points: `${bx},${by} ${jx.toFixed(1)},${jy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`, end: [ex, ey] as [number, number] };
};
/** where the front hand is, in the person's own coordinates */
export const handF = (pose: Pose) => limb(4, SHOULDER + 8, pose.armF ?? [6, 8], 46, 44).end;

export const Person: React.FC<{ x: number; y: number; s?: number; flip?: boolean; color?: string; pose?: Pose; opacity?: number; glow?: string; gap?: string }> = ({ x, y, s = 1, flip, color = WHITE, pose = {}, opacity = 1, glow, gap = BLACK }) => {
  const { lean = 0, armF = [6, 8], armB = [-6, 8], legF = [4, -4], legB = [-5, -4], bob = 0, nod = 0 } = pose;
  const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const part = (pts: string, w: number, front: boolean) => (
    <>
      {front && <polyline points={pts} stroke={gap} strokeWidth={w + 12} {...line} />}
      <polyline points={pts} stroke={color} strokeWidth={w} {...line} opacity={front ? 1 : 0.5} />
    </>
  );
  return (
    <g transform={`translate(${x.toFixed(1)}, ${(y - bob * s).toFixed(1)}) scale(${flip ? -s : s}, ${s}) rotate(${lean.toFixed(1)})`} opacity={opacity} style={glow ? { filter: `drop-shadow(0 0 14px ${glow})` } : undefined}>
      {part(limb(-4, HIP, legB, 56, 56).points, 30, false)}
      {part(limb(-4, SHOULDER + 8, armB, 46, 44).points, 24, false)}
      {/* torso: broad shoulders, narrower waist */}
      <polygon points={`-27,${SHOULDER} 27,${SHOULDER} 19,${HIP + 6} -19,${HIP + 6}`} fill={color} stroke={color} strokeWidth={16} strokeLinejoin="round" />
      {part(limb(4, HIP, legF, 56, 56).points, 30, true)}
      <circle cx={4 + nod * 0.4} cy={-246 + Math.abs(nod) * 0.12} r={30} fill={color} stroke={gap} strokeWidth={6} />
      {part(limb(4, SHOULDER + 8, armF, 46, 44).points, 24, true)}
    </g>
  );
};

export const run = (ph: number): Pose => ({
  lean: 16, legF: [56 * Math.sin(ph), -(26 + 66 * Math.max(0, Math.cos(ph)))], legB: [-56 * Math.sin(ph), -(26 + 66 * Math.max(0, -Math.cos(ph)))],
  armF: [-64 * Math.sin(ph), 96], armB: [64 * Math.sin(ph), 96], bob: Math.abs(Math.sin(ph)) * 9,
});
