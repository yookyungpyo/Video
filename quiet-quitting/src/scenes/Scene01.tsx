import React from "react";
import { local } from "../config";
import { toScreen } from "../components/Camera";
import { Plate } from "../components/Plate";
import { Flare, LightSweep } from "../effects/Screen";
import { ramp } from "../theme";
import { view } from "./shared";

/** 01 — the glass building at golden hour. Crane up from the entrance (speed ramp), light runs over the glass, a
 *  restrained flare from the low sun; then the camera dives at one lit window (portal zoom into scene 2). */
export const Scene01: React.FC<{ f: number }> = ({ f }) => {
  const t = local(1, f), v = view(1, f);
  const sun = toScreen(1, v.cam, 0.04, 0.745);
  return (
    <>
      <Plate n={1} cam={v.cam} mb={v.mb} ghost={v.ghost} filter="saturate(1.1) contrast(1.05)" />
      <LightSweep p={ramp(t, 0.45, 1.75)} a={0.5} />
      <LightSweep p={ramp(t, 1.5, 2.6)} a={0.28} width={230} angle={108} />
      <Flare x={sun[0]} y={sun[1]} a={0.8 * (1 - ramp(t, 2.25, 2.6))} />
    </>
  );
};
