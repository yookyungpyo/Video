import React from "react";
import { H, INK, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Block, Dust } from "../components/AnimatedObjects";
import { Figure, act, step, sweating, swell } from "../components/Character";
import { BigWord } from "../components/KineticText";
import { Flash, Move } from "../components/Transitions";
import { hit, mix, ramp, shake, squash } from "../components/motion";
import { approach } from "../kit/motion";

/** 04 — NO LEVERAGE.  He pushes a block of finished work with nothing but his own weight: teeth clenched, feet
 *  slipping, a hand's width per heave. Then the verdict falls out of the sky — NO LEVERAGE — and lands like a weight. */
export const Scene04: React.FC<{ f: number }> = ({ f }) => {
  const heave = CUE.pushes.reduce((a, p) => a + step(f - p, 2.6), 0), strain = Math.max(...CUE.pushes.map((p) => swell(f, p - 4, 4)));
  const bx = 474 + heave * 24, S = 0.62;
  const land = CUE.slam4, stamp = f < land - 3 ? 0 : approach(f, land - 3, 1.1), [qx, qy] = squash(f, land, 0.1);
  const sh = shake(f, 16 * hit(f, land, 11) + 3 * strain, 4);
  const jump = swell(f, land, 3.2), after = f >= land;
  const slip = Math.max(...CUE.pushes.map((p) => swell(f, p, 3)));
  const me = act(f, "senior", [
    { at: 285, hip: 372, lean: 22, footF: [-36, 0], footB: [-250, 0], handF: [545, -520], handB: [539, -660], open: true, expr: "strain", look: [0.8, 0.2] },
    // the verdict lands in front of him: he lets go, staggers back, arms up
    { at: land, hl: 2.6, z: 0.65, x: -46, hip: 400, lean: -9, footF: [60, 0], footB: [-70, 0], handF: [190, -820], handB: [-150, -800], bendB: -1, expr: "shock", look: [0.9, -0.2], head: { tilt: -10 } },
    // … and understands: the arms sink, the head hangs
    { at: land + 17, hl: 5.5, lean: 9, handF: "rest", handB: "rest", bendB: 1, open: false, torso: [1.03, 0.95], head: { tilt: 13, dy: 12 }, look: [0.6, 0.9], expr: "sad" },
  ]);
  const X = bx - 318 - 10 * strain + (me.x ?? 0);                      // he leans into it
  const hx = (bx + 16 - X) / S;                                          // the block's face, in his own space
  return (
    <Move dx={sh[0]} dy={sh[1]}>
      <div style={{ position: "absolute", left: -100, top: -100, width: W + 200, height: H + 200, background: WHITE }} />
      <div style={{ position: "absolute", left: -100, top: 1493, width: W + 200, height: 15, background: INK }} />
      <Block x={bx} y={1496} w={570} h={905} sy={1 - 0.03 * hit(f, land, 8)} r={-0.8 * strain} />
      {CUE.pushes.map((p, i) => <Dust key={i} x={X - 120} y={1490} p={ramp(f, p + 1, p + 15)} size={40} dir={-1} />)}
      <Figure {...me} x={X} y={1500} s={S} t={f} dy={60 * jump} lean={(me.lean ?? 0) + (after ? 0 : 7 * strain)}
        {...(after ? {} : { handF: [hx, -520] as [number, number], handB: [hx - 6, -660] as [number, number], footF: [-36 - 46 * slip, 0] as [number, number], footB: [-250 - 60 * slip, 0] as [number, number] })}
        sweat={sweating(f, 296, 18)} />
      {/* the verdict */}
      {stamp > 0 ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "590px 1090px", transform: `rotate(-5deg) scale(${mix(2.3, 1, stamp) * qx}, ${mix(2.3, 1, stamp) * qy})`, opacity: Math.min(1, stamp * 2.4) }}>
          <BigWord text="NO" x={590} y={1018} size={140} tone="ink" stroke="white" strokeW={20} />
          <BigWord text="LEVERAGE" x={590} y={1146} size={108} tone="ink" stroke="white" strokeW={20} />
        </div>
      ) : null}
      <Flash a={f === land ? 0.45 : f === land + 1 ? 0.2 : 0} tone="blue" />
    </Move>
  );
};
