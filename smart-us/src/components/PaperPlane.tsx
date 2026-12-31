import React from "react";
import { Cut, boxOf } from "./Cut";

/** The paper plane: the storyboard's own drawings of it. "dart" is the small one that flies (panel 07), "idea" the one
 *  inside the thought bubble (panel 03), "hero" the large one of the last scene (panel 10). (x, y) is its centre,
 *  `size` its width in px, `rot` turns it, `roll` (−1 … 1) shows it banking: the wings foreshorten. */
const SRC = { dart: ["07", "plane"], idea: ["03", "plane"], hero: ["10", "plane"] } as const;
export const PaperPlane: React.FC<{ kind?: keyof typeof SRC; x: number; y: number; size: number; rot?: number; roll?: number; squash?: number }> = ({ kind = "dart", x, y, size, rot = 0, roll = 1, squash = 1 }) => {
  const [panel, name] = SRC[kind], B = boxOf(panel, name), s = size / B.w;
  return <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${(s * squash).toFixed(4)} ${(s * roll).toFixed(4)}) translate(${-B.cx} ${-B.cy})`}><Cut panel={panel} name={name} /></g>;
};
