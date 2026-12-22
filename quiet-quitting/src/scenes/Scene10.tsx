import React from "react";
import { S, SIZE, cue, local } from "../config";
import { Plate, layer } from "../components/Plate";
import { GlowCracks, Light } from "../effects/Crack";
import { Debris, Dust, Embers } from "../effects/Particles";
import { EASE, hit, ramp } from "../theme";
import { view } from "./shared";

/** 10 — the last picture. One hard zoom-out; the red of the cracks flares through the whole foundation while the
 *  building above stands as if nothing had happened. Then the camera does not move any more, the picture sinks
 *  into the dark and only the glow under the ground stays — the stage for the last line. */
export const Scene10: React.FC<{ f: number }> = ({ f }) => {
  const t = local(10, f), s0 = S(10).from, size = SIZE["10"];
  const flare = cue("flare10") - s0, last = cue("last") - s0;
  const v = view(10, f, { margin: 14, shake: 13 * hit(t, flare, 0.5) * (t < 1 ? 1 : 0) });
  const seed: [number, number] = [0.58, 0.7];
  const r = t > flare + 0.55 ? 9999 : 240 + 2300 * ramp(t, flare, flare + 0.55, EASE.out);
  const bloom = 0.35 + 2.0 * hit(t, flare, 1.5) + (t > 1.2 ? 0.42 + 0.16 * Math.sin((t - 1.2) * 2.2) : 0) + 0.8 * hit(t, last, 1.2);
  const dark = 0.66 * ramp(t, 1.15, last, EASE.inOutSine);
  return (
    <Plate n={10} cam={v.cam} margin={14} mb={v.mb} ghost={v.ghost} base={layer(10, "dim", "jpg")} filter="contrast(1.05) saturate(1.06)"
      mid={dark > 0.003 ? <div style={{ position: "absolute", left: 0, top: 0, width: size.w, height: size.h, background: `rgba(8,8,10,${dark})` }} /> : null}>
      <GlowCracks n={10} size={size} seed={seed} r={r} bloom={bloom} />
      <Light size={size} at={seed} r={300 + 1500 * ramp(t, flare, flare + 0.7, EASE.out)} a={0.62 * hit(t, flare, 1.4) + 0.12 + 0.2 * hit(t, last, 1.2)} />
      <Embers t={t} size={size} from={[[0.58, 0.7], [0.4, 0.76], [0.25, 0.78], [0.72, 0.65], [0.85, 0.62], [0.5, 0.73]]} n={22} a={ramp(t, flare, flare + 0.8)} seed={10} />
      <Dust t={t} size={size} seed={10} rgb="150,116,104" bursts={[{ at: flare, x: 0.58, y: 0.7, n: 9, power: 1.2 }]} />
      <Debris t={t} size={size} seed={10} scale={0.6} hot bursts={[{ at: flare, x: 0.58, y: 0.7, n: 26, power: 0.9, spread: 3.4, up: 0.6 }]} />
    </Plate>
  );
};
