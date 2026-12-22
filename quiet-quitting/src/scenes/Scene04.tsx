import React from "react";
import { S, cue, cues, local } from "../config";
import { Plate } from "../components/Plate";
import { EASE, mix, ramp } from "../theme";
import { view } from "./shared";

/** 04 — nobody objects. Three faces, cut on the same place of the screen (match cuts); each shot drifts more slowly
 *  than the one before and the room gets darker. Then the wide shot — and nothing moves at all. */
export const Scene04: React.FC<{ f: number; whip?: number }> = ({ f, whip = 0 }) => {
  const t = local(4, f), v = view(4, f, { still: true });
  const cut = cues("faces4").map((x) => x - S(4).from), freeze = cue("freeze4") - S(4).from;
  const shot = t < cut[1] ? 0 : t < cut[2] ? 1 : t < freeze ? 2 : 3;
  const b = shot < 3 ? [1, 0.93, 0.85][shot] : mix(0.78, 0.56, ramp(t, freeze, freeze + 0.5, EASE.out));
  const s = shot < 3 ? [1, 0.92, 0.84][shot] : 0.55;
  return <Plate n={4} cam={v.cam} mb={[whip * 0.34, 0]} filter={`brightness(${b}) saturate(${s}) contrast(1.04)`} />;
};
