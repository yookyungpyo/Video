import React from "react";
import { SIZE, local } from "../config";
import { Plate, layer } from "../components/Plate";
import { GlowCracks, Light } from "../effects/Crack";
import { Debris, Embers } from "../effects/Particles";
import { hit, ramp } from "../theme";
import { view } from "./shared";

/** 09 — the whole truth in one picture. The camera is pulled straight up out of the ground until the building
 *  stands above its broken foundation; then it almost stops. Upstairs the lights burn as on any evening —
 *  below, the cracks pulse like a heartbeat. */
export const Scene09: React.FC<{ f: number }> = ({ f }) => {
  const t = local(9, f), size = SIZE["9"];
  const v = view(9, f, { margin: 12, shake: 10 * hit(t, 0, 0.5) });
  const beat = Math.max(...[0.5, 1.5, 2.5, 3.5].map((b) => hit(t, b, 0.6)), 0.6 * Math.max(...[0.78, 1.78, 2.78, 3.78].map((b) => hit(t, b, 0.45))));
  const seed: [number, number] = [0.5, 0.72];
  return (
    <Plate n={9} cam={v.cam} margin={12} mb={v.mb} ghost={v.ghost} base={layer(9, "dim", "jpg")} filter="contrast(1.05) saturate(1.05)">
      <GlowCracks n={9} size={size} seed={seed} r={9999} bloom={0.3 + 1.2 * hit(t, 0, 0.9) + 0.95 * beat} />
      <Light size={size} at={seed} r={520} a={0.1 + 0.26 * beat} />
      <Embers t={t} size={size} from={[[0.33, 0.75], [0.48, 0.72], [0.6, 0.65], [0.15, 0.84], [0.55, 0.8], [0.68, 0.6]]} n={18} a={ramp(t, 0.2, 1)} seed={9} />
      <Debris t={t} size={size} seed={9} scale={0.7} bursts={[{ at: 0.02, x: 0.5, y: 0.7, n: 16, power: 0.8 }]} />
    </Plate>
  );
};
