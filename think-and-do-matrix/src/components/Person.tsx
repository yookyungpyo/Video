import React from "react";
import { WHITE } from "../theme";

// A pictogram person, seen from the side, facing right. Origin: between the feet. Angles in degrees: 0 points
// straight down, positive swings forward (towards +x). Each limb is [upper, lower-relative-to-upper].
export type Limb = [number, number];
export type Pose = { lean?: number; look?: number; armF?: Limb; armB?: Limb; legF?: Limb; legB?: Limb; bob?: number };
const RAD = Math.PI / 180;
const EDGE = "#0A0A0A";
const limb = (bx: number, by: number, [a1, a2]: Limb, l1: number, l2: number) => {
  const jx = bx + l1 * Math.sin(a1 * RAD), jy = by + l1 * Math.cos(a1 * RAD);
  const ex = jx + l2 * Math.sin((a1 + a2) * RAD), ey = jy + l2 * Math.cos((a1 + a2) * RAD);
  return { points: `${bx},${by} ${jx.toFixed(1)},${jy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`, end: [ex, ey] as [number, number] };
};
/** where the front hand is, in the person's own coordinates (to put something in it) */
export const handF = (pose: Pose) => limb(2, -182, pose.armF ?? [6, 8], 40, 40).end;

export const Person: React.FC<{ x: number; y: number; s?: number; flip?: boolean; color?: string; back?: string; pose?: Pose; opacity?: number; eyes?: boolean; glow?: string }> = ({ x, y, s = 1, flip, color = WHITE, back, pose = {}, opacity = 1, eyes = true, glow }) => {
  const { lean = 0, look = 0, armF = [6, 8], armB = [-4, 8], legF = [3, -4], legB = [-3, -4], bob = 0 } = pose;
  const dim = back ?? color;
  const line = { fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <g transform={`translate(${x.toFixed(1)}, ${(y - bob * s).toFixed(1)}) scale(${flip ? -s : s}, ${s}) rotate(${lean.toFixed(1)})`} opacity={opacity} style={glow ? { filter: `drop-shadow(0 0 10px ${glow})` } : undefined}>
      <polyline points={limb(-2, -100, legB, 50, 50).points} stroke={dim} strokeWidth={20} {...line} opacity={0.72} />
      <polyline points={limb(-2, -182, armB, 40, 40).points} stroke={dim} strokeWidth={15} {...line} opacity={0.72} />
      <rect x={-25} y={-200} width={50} height={108} rx={24} fill={color} />
      <polyline points={limb(2, -100, legF, 50, 50).points} stroke={EDGE} strokeWidth={27} {...line} />
      <polyline points={limb(2, -100, legF, 50, 50).points} stroke={color} strokeWidth={20} {...line} />
      <circle cx={4} cy={-230} r={27} fill={color} />
      {eyes && <><circle cx={12 + look * 8} cy={-234} r={3.4} fill="#111" /><circle cx={24 + look * 4} cy={-234} r={3} fill="#111" opacity={look < -0.6 ? 0 : 1} /></>}
      {/* a dark edge keeps the front arm readable where it crosses the body */}
      <polyline points={limb(2, -182, armF, 40, 40).points} stroke={EDGE} strokeWidth={23} {...line} />
      <polyline points={limb(2, -182, armF, 40, 40).points} stroke={color} strokeWidth={15} {...line} />
    </g>
  );
};

/** poses */
export const walk = (ph: number, amp = 26): Pose => ({
  legF: [amp * Math.sin(ph), -(6 + 34 * Math.max(0, Math.cos(ph)))], legB: [-amp * Math.sin(ph), -(6 + 34 * Math.max(0, -Math.cos(ph)))],
  armF: [-amp * 0.8 * Math.sin(ph), 14], armB: [amp * 0.8 * Math.sin(ph), 14], bob: Math.abs(Math.sin(ph)) * 4,
});
export const run = (ph: number): Pose => ({
  lean: 15, legF: [54 * Math.sin(ph), -(28 + 62 * Math.max(0, Math.cos(ph)))], legB: [-54 * Math.sin(ph), -(28 + 62 * Math.max(0, -Math.cos(ph)))],
  armF: [-62 * Math.sin(ph), 92], armB: [62 * Math.sin(ph), 92], bob: Math.abs(Math.sin(ph)) * 9,
});
