import React from "react";
import { BLUE, H, INK, W, WHITE } from "../config/designTokens";
import { BEAT, CUE } from "../config/timeline";
import { Clock, RobotIcon } from "../components/AnimatedObjects";
import { Figure, act, blinks, stride, sweating, swell, walk } from "../components/Character";
import { Move } from "../components/Transitions";
import { EASE, mix, ramp, rnd } from "../components/motion";

/** 03 — THE SENIOR'S TRAP.  He walks straight at the goal, one step a beat, working for every step — while the
 *  world races past him, the clocks spin and others shoot by. He has not lost his skill; he is losing time. */
export const Scene03: React.FC<{ f: number }> = ({ f }) => {
  const l = f - 195, phase = l / (2 * BEAT);
  const settle = ramp(f, 195, 204, EASE.expoOut);
  const grow = ramp(f, CUE.mask3 - 6, CUE.mask3 + 9, EASE.expoIn);
  const glance = Math.max(...CUE.pass3.map((t) => swell(f, t + 2, 5)));     // something shoots past: his eyes follow it, then back to the road
  const me = act(f, "senior", [{ at: 195, expr: glance > 0.45 ? "worried" : "strain", head: { tilt: 5 - 11 * glance }, look: [0.6 + 0.4 * glance, 0.5 - 0.7 * glance] }]);
  const lines = Array.from({ length: 16 }, (_, i) => {
    const near = rnd(i * 3 + 1), y = 760 + rnd(i * 3 + 2) * 700, len = 120 + 420 * rnd(i * 3 + 3), v = 26 + 60 * near, span = W + len + 200;
    const x = W + 100 - ((l * v + rnd(i) * span) % span);
    return <div key={i} style={{ position: "absolute", left: x, top: y, width: len, height: 6 + 10 * near, borderRadius: 10, background: WHITE, opacity: 0.35 + 0.65 * near }} />;
  });
  return (
    <Move zoom={mix(1.6, 1, settle)} at={[300, 1400]}>
      <div style={{ position: "absolute", left: -200, top: -200, width: W + 400, height: H + 400, background: BLUE }} />
      {lines}
      {/* the road */}
      <div style={{ position: "absolute", left: -200, top: 1500, width: W + 400, height: 700, background: WHITE }} />
      <div style={{ position: "absolute", left: -200, top: 1492, width: W + 400, height: 16, background: INK }} />
      {Array.from({ length: 6 }, (_, i) => <div key={i} style={{ position: "absolute", left: W + 200 - ((l * 46 + i * 300) % (W + 500)), top: 1580, width: 170, height: 22, borderRadius: 11, background: INK }} />)}
      {/* time runs */}
      <Clock x={208} y={990} size={mix(250, 300, grow)} t={l * 0.11} />
      <Clock x={905} y={640} size={150} t={l * 0.16 + 0.3} r={8} />
      <Clock x={925} y={1170} size={118} t={l * 0.2 + 0.6} r={-10} />
      {/* others pass him */}
      {CUE.pass3.map((t, i) => {
        const p = ramp(f, t, t + 13, EASE.in);
        return p <= 0 || p >= 1 ? null : (
          <React.Fragment key={i}>
            <div style={{ position: "absolute", left: mix(-700, W - 200, p), top: 1326 - i * 110, width: 420, height: 14, borderRadius: 8, background: WHITE }} />
            <RobotIcon x={mix(-200, W + 260, p)} y={1330 - i * 110} size={130} face="ink" r={12} sx={1.18} />
          </React.Fragment>
        );
      })}
      <Figure {...stride(me, 1, walk(phase, 150, 70))} x={590} y={1500} s={0.62} t={f} lean={7 + 3 * glance} blink={blinks(f, 4)} sweat={sweating(f, 205, 24)} />
    </Move>
  );
};
