import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "./Art";
import { BG, GRAY } from "../design/colors";

/** The runner of panel 04 (the storyboard's own lines), running: hips and shoulders swing against each other, the body
 *  rises and falls with the stride. `phase` is the stride (one cycle = 2π), `amp` how hard he runs. `past` draws the
 *  grey figure — the one he was yesterday — who only keeps up the bounce. */
export const RunningCharacter: React.FC<{ phase: number; amp?: number; past?: boolean; d?: number; sw: number; opacity?: number }> = ({ phase, amp = 1, past, d = 1, sw, opacity = 1 }) => {
  const s = Math.sin(phase), bob = -2.2 * Math.abs(Math.cos(phase)) * amp;
  if (past) return <g transform={`translate(0 ${(bob * 0.8).toFixed(2)}) rotate(${(1.2 * s * amp).toFixed(2)} 80 300)`}><Art panel="p04" layers={["past"]} d={d} spread={0.5} sw={sw} color={GRAY} fill={false} opacity={opacity} /></g>;
  const pose: Pose = {
    now: { y: bob, r: -1.5 * amp + 0.8 * s * amp },
    "now.legF": { r: -11 * s * amp }, "now.legB": { r: 10 * s * amp },
    "now.armF": { r: 13 * s * amp }, "now.armB": { r: -12 * s * amp },
    "now.head": { r: 1.5 * Math.cos(phase) * amp },
  };
  return <Art panel="p04" layers={["now"]} M={solve("p04", pose)} d={d} spread={0.5} sw={sw} fillColor={BG} />;
};
