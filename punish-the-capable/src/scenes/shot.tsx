import React from "react";
import { SCENES } from "../config/tokens";
import { inCubic, outExpo, seg, swell } from "../components/motion";

/** A scene's drawing: swipes in from the right on its first frames and out to the left on its last ones.
 *  `hits`: frames at which something heavy lands — the picture dips for a moment. */
export const Shot: React.FC<{ f: number; i: number; hits?: number[]; power?: number; noIn?: boolean; noOut?: boolean; children: React.ReactNode }> = ({ f, i, hits = [], power = 5, noIn, noOut, children }) => {
  const [a, b] = SCENES[i];
  const inn = noIn ? 1 : outExpo(seg(f, a, a + 9)), out = noOut ? 0 : inCubic(seg(f, b - 6, b));
  const dip = hits.reduce((n, h) => n + swell(f, h, 1.4) * power, 0);
  return <g transform={`translate(${(1 - inn) * 90 - out * 110} ${dip})`} opacity={(noIn ? 1 : seg(f, a, a + 3)) * (1 - out)}>{children}</g>;
};
/** zoom about a point */
export const zoom = (cx: number, cy: number, k: number) => `translate(${cx} ${cy}) scale(${k}) translate(${-cx} ${-cy})`;
/** a box that drops onto a pile: height above its place, opacity, and how flat the impact presses it */
export const drop = (f: number, land: number, h: number, frames = 6) => {
  const t = seg(f, land - frames, land);
  return { dy: -h * (1 - t * t), opacity: seg(f, land - frames, land - frames + 2), squash: 0.17 * swell(f, land, 1.5), on: f >= land - frames };
};
