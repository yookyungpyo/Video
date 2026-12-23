import React from "react";
import { BLUE, H, INK, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Cutout, cut } from "../components/Character";
import { BigWord } from "../components/KineticText";
import { Flash, Move } from "../components/Transitions";
import { EASE, hit, mix, ramp, rnd, shake } from "../components/motion";

/** 10 — THE STATEMENT.
 *  blue:   AI without expertise makes SLOP — the word stands huge, then falls apart.
 *  black:  expertise without AI loses LEVERAGE — the word fills the width, flips white/black on the beat, tips and is gone.
 *  last:   the whole statement, still, and the two of them below looking the same way. Hard cut, no fade. */
export const Scene10: React.FC<{ f: number }> = ({ f }) => {
  const a = f < CUE.cut10, b = f >= CUE.cut10 && f < CUE.final10, fin = f >= CUE.final10;
  const v = ramp(f, CUE.slop10, CUE.slop10 + 4, EASE.expoOut), lv = ramp(f, CUE.lever10, CUE.lever10 + 4, EASE.expoOut);
  const inv = b && ((f >= CUE.lever10 && f < CUE.lever10 + 5) || (f >= CUE.flip10 && f < CUE.flip10 + 4));        // white frames on the beat
  const sh = shake(f, 20 * hit(f, CUE.slop10 + 3, 9) + 22 * hit(f, CUE.lever10 + 3, 9) + 8 * hit(f, CUE.flip10, 6), 10);
  const tip = ramp(f, CUE.lose10, CUE.final10, EASE.in);
  const K = cut("hikers"), S = 0.78, rise = mix(70, 0, ramp(f, CUE.final10, CUE.final10 + 8, EASE.expoOut));
  const slop = (i: number) => {
    const t0 = CUE.collapse10 + i * 4, g = Math.max(0, f - t0), lean = Math.min(1, g / 7);
    return { r: lean * (i % 2 ? 22 : -18) + g * (i % 2 ? 2.2 : -1.8), y: g > 6 ? (g - 6) * (g - 6) * 2.6 : 0, x: g > 6 ? (rnd(i) - 0.5) * (g - 6) * 9 : 0 };
  };
  return (
    <Move dx={sh[0]} dy={sh[1]}>
      <div style={{ position: "absolute", left: -100, top: -100, width: W + 200, height: H + 200, background: a || fin ? BLUE : inv ? WHITE : INK }} />
      {a && f >= CUE.slop10 ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "495px 790px", transform: `scale(${mix(2.4, 1, v)})`, opacity: ramp(f, CUE.slop10, CUE.slop10 + 2) }}>
          <BigWord text="SLOP" x={495} y={790} size={290} tone="white" letter={slop} />
        </div>
      ) : null}
      {b && f >= CUE.lever10 ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "900px 980px", transform: `translate(${tip * 260}px, ${tip * tip * 1500}px) rotate(${tip * 24}deg) scale(${mix(1.9, 1, lv)})`, opacity: ramp(f, CUE.lever10, CUE.lever10 + 2) }}>
          <BigWord text="LEVERAGE" x={495} y={790} size={141} scaleY={2.15} tone={inv ? "ink" : "white"} />
        </div>
      ) : null}
      {fin ? (
        <>
          <div style={{ position: "absolute", left: -100, top: 962 + K.h * S - 12 + rise, width: W + 200, height: 900, background: WHITE }} />
          <Cutout name="hikers" x={540} y={962 + rise} anchor={[K.w / 2, 0]} scale={S} />
        </>
      ) : null}
      <Flash a={f === CUE.slop10 + 3 ? 0.8 : f === CUE.slop10 + 4 ? 0.35 : 0} />
    </Move>
  );
};
