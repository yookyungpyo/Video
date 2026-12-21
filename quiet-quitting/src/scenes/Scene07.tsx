import React from "react";
import { S, SIZE, cue, cues, local } from "../config";
import { Plate, layer } from "../components/Plate";
import { Crack7, Light } from "../effects/Crack";
import { Debris, Dust } from "../effects/Particles";
import { EASE, hit, ramp } from "../theme";
import { view } from "./shared";

/** 07 — out of the office, down the outer wall and through the ground, in one move over one picture: the camera
 *  finds what is under the building. There the real crack of the picture opens in three surges from the foot of the
 *  column, red light running along it, chips and dust coming off the concrete. */
export const Scene07: React.FC<{ f: number }> = ({ f }) => {
  const t = local(7, f), s0 = S(7).from, size = SIZE["7"];
  const c = cues("cracks7").map((x) => x - s0), ground = cue("ground") - s0;
  const v = view(7, f, { margin: 16, shake: 4 * hit(t, ground, 0.5) + 8 * hit(t, c[0], 0.35) + 9 * hit(t, c[1], 0.35) + 11 * hit(t, c[2], 0.45) });
  const r = 215 * ramp(t, c[0], c[0] + 0.24, EASE.expoOut) + 190 * ramp(t, c[1], c[1] + 0.26, EASE.expoOut) + 240 * ramp(t, c[2], c[2] + 0.3, EASE.expoOut) + (t > c[0] ? 14 * (t - c[0]) : 0);
  const tip = Math.max(hit(t, c[0], 0.6), hit(t, c[1], 0.6), hit(t, c[2], 0.75));
  const seed: [number, number] = [0.575, 0.772];
  return (
    <Plate n={7} cam={v.cam} margin={16} mb={v.mb} ghost={v.ghost} base={layer(7, "heal", "jpg")} filter="contrast(1.05)">
      <Crack7 size={size} seed={seed} r={r} tip={tip} ember={0.6 * ramp(t, c[0], c[0] + 0.5) + 0.16 * Math.sin(t * 6)} />
      <Light size={size} at={seed} r={330 + 120 * tip} a={0.16 * ramp(t, c[0], c[0] + 0.3) + 0.3 * tip} />
      <Dust t={t} size={size} bursts={[{ at: ground, x: 0.5, y: 0.47, n: 7, power: 1.5 }, { at: c[0], x: 0.57, y: 0.72, n: 5 }, { at: c[1], x: 0.5, y: 0.62, n: 6 }, { at: c[2], x: 0.68, y: 0.6, n: 8, power: 1.3 }]} seed={7} />
      <Debris t={t} size={size} seed={7} bursts={[{ at: ground, x: 0.45, y: 0.47, n: 7, power: 0.5 }, { at: c[0], x: 0.57, y: 0.72, n: 11, power: 0.7 }, { at: c[1], x: 0.5, y: 0.6, n: 14, power: 0.8 }, { at: c[2], x: 0.68, y: 0.6, n: 20, power: 0.95 }]} />
    </Plate>
  );
};
