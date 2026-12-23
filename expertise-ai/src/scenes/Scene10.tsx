import React from "react";
import { BLUE, H, INK, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Book, RobotIcon, Sparkle } from "../components/AnimatedObjects";
import { Figure, act } from "../components/Character";
import { BigWord } from "../components/KineticText";
import { Flash, Move } from "../components/Transitions";
import { EASE, hit, mix, pop, ramp, rnd, shake } from "../components/motion";
import { at, ease } from "../kit/motion";

/** 10 — THE STATEMENT.
 *  blue:   AI without expertise makes SLOP — the word stands huge, then falls apart.
 *  black:  expertise without AI loses LEVERAGE — the word fills the width, flips white/black on the beat, tips and is gone.
 *  last:   the whole statement, still — and under it the two of them side by side, looking the same way:
 *          he now has the AI at his shoulder, she carries the book. Hard cut, no fade. */
export const Scene10: React.FC<{ f: number }> = ({ f }) => {
  const a = f < CUE.cut10, b = f >= CUE.cut10 && f < CUE.final10, fin = f >= CUE.final10;
  const v = ramp(f, CUE.slop10, CUE.slop10 + 4, EASE.expoOut), lv = ramp(f, CUE.lever10, CUE.lever10 + 4, EASE.expoOut);
  const inv = b && ((f >= CUE.lever10 && f < CUE.lever10 + 5) || (f >= CUE.flip10 && f < CUE.flip10 + 4));        // white frames on the beat
  const sh = shake(f, 20 * hit(f, CUE.slop10 + 3, 9) + 22 * hit(f, CUE.lever10 + 3, 9) + 8 * hit(f, CUE.flip10, 6), 10);
  const tip = ramp(f, CUE.lose10, CUE.final10, EASE.in);
  const G = 1600, S = 0.62, u = Math.min(1, Math.max(0, (f - CUE.final10) / 12)), g = f < CUE.final10 ? f : CUE.final10 + 26 * (1 - (1 - u) * (1 - u) * (1 - u)), rise = 540 * (1 - at(f, CUE.final10, 12, ease.expoOut));      // everything has landed 0.8 s before the end; after that the frame holds
  // the two of them, side by side: he lifts the AI, she holds the book — both look up at the sentence
  const senior = act(g, "senior", [
    { at: CUE.final10, lean: -6, handF: "rest", look: [0.7, -0.2], expr: "calm" },
    { at: CUE.final10 + 1, hl: 2.2, z: 0.7, lean: 0, handF: [236, -610], bendF: -1, open: true, head: { tilt: -9 }, look: [0.7, -0.8] },
  ]);
  const junior = act(g, "junior", [
    { at: CUE.final10, lean: -6, handF: "rest", look: [0.7, -0.2], expr: "calm" },
    { at: CUE.final10 + 2, hl: 2.2, z: 0.7, lean: 0, handF: [150, -470], bendF: -1, head: { tilt: -9 }, look: [0.7, -0.8] },
  ]);
  const slop = (i: number) => {
    const t0 = CUE.collapse10 + i * 4, g = Math.max(0, f - t0), lean = Math.min(1, g / 7);
    const shiver = Math.sin(f * 0.8 + i * 1.9) * 1.6 * ramp(f, CUE.slop10 + 8, CUE.collapse10) * (1 - lean);   // it cannot hold: the letters start to tremble before they go
    return { r: shiver + lean * (i % 2 ? 22 : -18) + g * (i % 2 ? 2.2 : -1.8), y: g > 6 ? (g - 6) * (g - 6) * 2.6 : 0, x: g > 6 ? (rnd(i) - 0.5) * (g - 6) * 9 : 0 };
  };
  return (
    <Move dx={sh[0]} dy={sh[1]}>
      <div style={{ position: "absolute", left: -100, top: -100, width: W + 200, height: H + 200, background: a || fin ? BLUE : inv ? WHITE : INK }} />
      {a && f >= CUE.slop10 ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "495px 790px", transform: `scale(${mix(2.4, 1, v) * (1 + 0.05 * ramp(f, CUE.slop10 + 4, CUE.collapse10 + 12))})`, opacity: ramp(f, CUE.slop10, CUE.slop10 + 2) }}>
          <BigWord text="SLOP" x={495} y={790} size={290} tone="white" letter={slop} />
        </div>
      ) : null}
      {b && f >= CUE.lever10 ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "900px 980px", transform: `translate(${tip * 260}px, ${tip * tip * 1500}px) rotate(${tip * 24}deg) scale(${mix(1.9, 1, lv) * (1 + 0.035 * ramp(f, CUE.lever10 + 4, CUE.lose10))})`, opacity: ramp(f, CUE.lever10, CUE.lever10 + 2) }}>
          <BigWord text="LEVERAGE" x={495} y={790} size={141} scaleY={2.15} tone={inv ? "ink" : "white"} />
        </div>
      ) : null}
      {fin ? (
        <>
          <div style={{ position: "absolute", left: -100, top: G - 4 + rise, width: W + 200, height: 900, background: INK }} />
          <Figure {...senior} x={372} y={G + rise} s={S} />
          <RobotIcon x={372 + senior.handF![0] * S + 30} y={G + rise + senior.handF![1] * S - 176} size={150} s={Math.min(1.06, pop(g, CUE.final10 + 3, 9, 240))} />
          <Figure {...junior} x={742} y={G + rise} s={S} />
          <Book x={742 + junior.handF![0] * S + 6} y={G + rise + junior.handF![1] * S - 6} w={150} h={50} spine="ink" r={-78} s={Math.min(1.06, pop(g, CUE.final10 + 4, 9, 240))} />
          {[[905, 1010, 60], [212, 1040, 46]].map(([x, y, s], i) => <Sparkle key={i} x={x} y={y + rise} size={s} s={Math.min(1, pop(g, CUE.final10 + 5 + i * 2, 8, 260))} />)}
        </>
      ) : null}
      <Flash a={f === CUE.slop10 + 3 ? 0.5 : f === CUE.slop10 + 4 ? 0.22 : 0} />
    </Move>
  );
};
