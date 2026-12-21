import React from "react";
import { S, SIZE, cue, cues, local } from "../config";
import { Plate, layer } from "../components/Plate";
import { GlowCracks, Light, Shockwave } from "../effects/Crack";
import { Debris, Dust, Embers, NearDebris } from "../effects/Particles";
import { EASE, hit, ramp } from "../theme";
import { view } from "./shared";

/** 08 — inside the crack. The rock is dark at first; the red glow runs out along the picture's own cracks in three
 *  surges, the camera creeps in (slow) — then the shockwave: everything is alight, rubble comes down past the lens,
 *  the camera is thrown back (fast). */
export const Scene08: React.FC<{ f: number }> = ({ f }) => {
  const t = local(8, f), s0 = S(8).from, size = SIZE["8"];
  const c = cues("cracks8").map((x) => x - s0), shock = cue("shock") - s0;
  const surge = Math.max(hit(t, c[0], 0.5), hit(t, c[1], 0.5), hit(t, c[2], 0.5));
  const v = view(8, f, { margin: 30, shake: 24 * hit(t, shock, 0.9) + 6 * surge + (t > shock ? 2 : 0.8) });
  const seed: [number, number] = [0.42, 0.72];
  const r = t >= shock + 0.4 ? 9999 : 130 + 170 * ramp(t, c[0], c[0] + 0.25, EASE.expoOut) + 250 * ramp(t, c[1], c[1] + 0.25, EASE.expoOut) + 320 * ramp(t, c[2], c[2] + 0.28, EASE.expoOut) + 1700 * ramp(t, shock, shock + 0.4, EASE.out);
  const bloom = 0.4 + 0.5 * surge + 1.7 * hit(t, shock, 1.3) + (t > shock ? 0.35 + 0.22 * Math.sin((t - shock) * 5.5) : 0);
  const pts: [number, number][] = [[0.3, 0.73], [0.42, 0.71], [0.47, 0.69], [0.1, 0.83], [0.62, 0.82], [0.8, 0.62], [0.36, 0.75]];
  return (
    <>
      <Plate n={8} cam={v.cam} margin={30} mb={v.mb} ghost={v.ghost} base={layer(8, "dim", "jpg")} filter="contrast(1.06)">
        <GlowCracks n={8} size={size} seed={seed} r={r} bloom={bloom} />
        <Light size={size} at={seed} r={420 + 900 * ramp(t, shock, shock + 0.5, EASE.out)} a={0.2 + 0.22 * surge + 0.5 * hit(t, shock, 1.1)} />
        <Shockwave size={size} at={seed} p={ramp(t, shock, shock + 0.8)} radius={1700} />
        <Embers t={t} size={size} from={pts} n={30} a={ramp(t, 0.5, 2.0)} seed={8} />
        <Dust t={t} size={size} seed={8} rgb="150,120,104" bursts={[{ at: c[0], x: 0.36, y: 0.73, n: 5 }, { at: c[1], x: 0.5, y: 0.7, n: 6 }, { at: c[2], x: 0.2, y: 0.8, n: 6 }, { at: shock, x: 0.42, y: 0.7, n: 14, power: 2 }, { at: shock + 0.1, x: 0.7, y: 0.6, n: 8, power: 1.6 }]} />
        <Debris t={t} size={size} seed={8} hot bursts={[{ at: c[0], x: 0.36, y: 0.73, n: 12, power: 0.8 }, { at: c[1], x: 0.5, y: 0.7, n: 14, power: 0.9 }, { at: c[2], x: 0.18, y: 0.8, n: 14, power: 0.9 }, { at: shock, x: 0.42, y: 0.7, n: 36, power: 1.7, spread: 3.6, up: 0.6 }, { at: shock, x: 0.56, y: 0.33, n: 18, power: 0.9 }, { at: shock + 0.12, x: 0.72, y: 0.62, n: 20, power: 1.3, spread: 3 }]} />
      </Plate>
      <NearDebris t={t} at={shock + 0.08} n={10} seed={8} />
    </>
  );
};
