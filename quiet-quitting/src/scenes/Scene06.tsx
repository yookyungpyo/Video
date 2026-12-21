import React from "react";
import { SIZE, cue, cues, local, S } from "../config";
import { Plate, layer } from "../components/Plate";
import { Rewind, Tint } from "../effects/Screen";
import { EASE, hit, mix, ramp } from "../theme";
import { view } from "./shared";

/** 06 — the reversal. The same framing as scene 5 (match cut on his head), but the warmth drains into blue; the
 *  picture freezes, runs backwards for a moment, there is 0.3 s of nothing — then the hit: the camera jolts and the
 *  lights of the office go out one after the other. */
export const Scene06: React.FC<{ f: number }> = ({ f }) => {
  const t = local(6, f), s0 = S(6).from, size = SIZE["6"];
  const T = { freeze: cue("freeze6") - s0, silence: cue("silence") - s0, hit: cue("hit") - s0, lights: cues("lights6").map((x) => x - s0) };
  const v = view(6, f, { margin: 24, shake: 17 * hit(t, T.hit, 0.55) + (t > T.hit ? 2.2 : 0) });
  const warm = 1 - ramp(t, 0, 0.5, EASE.inOut);
  const br = t < T.freeze ? 1 : t < T.silence ? 0.9 : t < T.hit ? 0.68 : mix(1.1, 0.64, ramp(t, T.hit, T.hit + 1.5, EASE.out));
  const patch = (x: number, y: number, at: number, key: number) => {
    const a = 0.9 * ramp(t, at, at + 0.07), r = size.w * 0.42;
    return a <= 0.003 ? null : <div key={key} style={{ position: "absolute", left: x * size.w - r, top: y * size.h - r * 0.8, width: 2 * r, height: 1.6 * r, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(6,9,16,${a}) 0%, rgba(6,9,16,${a * 0.85}) 45%, rgba(6,9,16,0) 72%)` }} />;
  };
  return (
    <>
      <Plate n={6} cam={v.cam} margin={24} mb={[v.mb[0] + (t > T.freeze + 0.03 && t < T.silence ? 20 : 0), v.mb[1]]} ghost={v.ghost} base={layer(6, "bg", "jpg")}
        filter={`sepia(${0.5 * warm}) saturate(${1 + 0.32 * warm - 0.25 * ramp(t, T.hit, T.hit + 1.4)}) brightness(${br})`}
        mid={<>{patch(0.14, 0.09, T.lights[0], 0)}{patch(0.56, 0.1, T.lights[1], 1)}{patch(0.93, 0.17, T.lights[2], 2)}</>}
        layers={[{ src: layer(6, "worker"), d: 0.5, ax: 0.47, ay: 0.48, grow: 1.04, pivot: [0.5, 1], near: false, filter: t > T.hit ? `brightness(${mix(1, 0.86, ramp(t, T.hit, T.hit + 1.5))})` : undefined }]} />
      <Tint a={0.2 * warm} rgb="255,176,96" />
      <Tint a={0.24 * ramp(t, 0.15, 0.6) + 0.22 * ramp(t, T.hit, T.hit + 1.2)} rgb="50,100,210" />
      <Rewind p={ramp(t, T.freeze + 0.04, T.silence)} f={f} />
    </>
  );
};
