import React from "react";
import { Cut, boxOf } from "./Cut";

/** CHARACTER D — the rabbit. Two drawings of it exist in the storyboard and both are used as they are:
 *  "jump" (in the phone of panel 05, in mid-leap, facing right) and "front" (as the designer drew it on the tablet). */
const J = boxOf("05", "prabbit"), F = boxOf("05", "trabbit");
export const RabbitCharacter: React.FC<{ x: number; y: number; size: number; pose?: "jump" | "front"; rot?: number; sx?: number; sy?: number; flip?: boolean }> = ({ x, y, size, pose = "jump", rot = 0, sx = 1, sy = 1, flip }) => {
  const B = pose === "jump" ? J : F, s = size / B.w;
  return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${(s * sx * (flip ? -1 : 1)).toFixed(4)} ${(s * sy).toFixed(4)}) translate(${-B.cx} ${-B.cy})`}><Cut panel="05" name={pose === "jump" ? "prabbit" : "trabbit"} /></g>;
};
export const RABBIT = { jump: J, front: F };
