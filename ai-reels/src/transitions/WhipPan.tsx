import React from "react";
import { inCubic, outCubic, seg } from "../components/motion";

/** A whip pan: the picture is thrown out to one side (or arrives from the other), smeared along the way.
 *  `role` "out": 0 → gone between `at` and `at + dur`; "in": arrives over the same frames. dir −1 = the picture moves left. */
export const WhipPan: React.FC<{ f: number; at: number; dur: number; role: "in" | "out"; dir?: 1 | -1; id: string; children: React.ReactNode }> = ({ f, at, dur, role, dir = -1, id, children }) => {
  const e = seg(f, at, at + dur);
  if (role === "out" && e >= 1) return null;
  if (role === "in" && e <= 0) return null;
  const moving = e > 0 && e < 1;
  const x = role === "out" ? dir * 1500 * inCubic(e) : -dir * 1500 * (1 - outCubic(e));
  const blur = moving ? 46 * Math.sin(Math.PI * (role === "out" ? e * 0.5 + 0.5 : e * 0.5)) : 0;
  return (
    <g>
      {moving ? <defs><filter id={id} x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation={`${Math.max(0.01, blur).toFixed(1)} 0`} /></filter></defs> : null}
      <g transform={`translate(${x.toFixed(1)} 0)`} filter={moving ? `url(#${id})` : undefined}>{children}</g>
    </g>
  );
};
