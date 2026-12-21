import React from "react";
import { local } from "../config";
import { Plate } from "../components/Plate";
import { EASE, mix, ramp } from "../theme";
import { view } from "./shared";

/** 04 — nobody objects. Three faces, cut on the same place of the screen (match cuts); each shot drifts more slowly
 *  than the one before and the room gets darker. Then the wide shot — and nothing moves at all. */
export const Scene04: React.FC<{ f: number; whip?: number }> = ({ f, whip = 0 }) => {
  const t = local(4, f), v = view(4, f, { still: true });
  const shot = t < 0.6 ? 0 : t < 1.2 ? 1 : t < 1.8 ? 2 : 3;
  const b = shot < 3 ? [1, 0.93, 0.85][shot] : mix(0.78, 0.56, ramp(t, 1.8, 2.3, EASE.out));
  const s = shot < 3 ? [1, 0.92, 0.84][shot] : 0.55;
  return <Plate n={4} cam={v.cam} mb={[whip * 0.34, 0]} filter={`brightness(${b}) saturate(${s}) contrast(1.04)`} />;
};
