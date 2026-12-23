import React from "react";
import { BLUE, H, INK, W } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Burst, Card, Laptop, RobotIcon, Sparkle } from "../components/AnimatedObjects";
import { Figure, act, blinks, swell } from "../components/Character";
import { Move } from "../components/Transitions";
import { EASE, mix, pop, ramp, rnd } from "../components/motion";
import { approach } from "../kit/motion";

/** 05 — AI SKILL.  The junior: the laptop swings in, her hands are already flying over the keys, the AI jumps out
 *  of the machine and with every click another picture, another document lands on the pile. Fast, light, easy. */
export const Scene05: React.FC<{ f: number }> = ({ f }) => {
  const DESK = 1560, X = 318, Y = 1632, S = 0.95;
  const lap = pop(f, 392, 11, 170), zoom = ramp(f, CUE.zoom5, 495, EASE.expoIn);
  const LX = 742, lid: [number, number] = [LX + 28, DESK - 190];
  const tap = 0.5 + 0.5 * Math.sin(f * 1.7), typing = f > 402;
  const rb = pop(f, CUE.pop5, 8, 200);
  const nod = Math.max(...CUE.clicks5.map((t) => swell(f, t, 2.5)));
  const me = act(f, "junior", [
    { at: 390, legs: false, hip: 112, lean: 8, handF: [262, -128], handB: [214, -126], bendF: -1, bendB: -1, head: { tilt: 3 }, look: [0.8, 0.6], expr: "calm" },
    { at: CUE.pop5 + 1, hl: 3, z: 0.7, head: { tilt: -9 }, look: [0.9, -0.7], lean: 3, expr: "smile" },          // the AI jumps out: a glance up
    { at: CUE.pop5 + 13, hl: 4, head: { tilt: 3 - 4 * nod }, look: [0.8, 0.6], lean: 8, expr: "smile" },          // … and back to work, at ease
  ]);
  const clicked = Math.max(...CUE.clicks5.map((t) => (f >= t && f < t + 4 ? 1 : 0)));
  const stack = (i: number): [number, number, number] => [118 + (i % 2 ? 22 : -16) + (i % 3) * 8, DESK - 62 - i * 30, (i % 2 ? 7 : -9) + (i % 3) * 2];
  return (
    <Move zoom={1 + 11 * zoom} at={lid}>
      <div style={{ position: "absolute", left: -100, top: -100, width: W + 200, height: H + 200, background: BLUE }} />
      {/* every click: another result, over her shoulder onto the pile */}
      {CUE.clicks5.map((t, i) => {
        const p = ramp(f, t, t + 13, EASE.out), s = stack(i), land = pop(f, t + 13, 9, 260);
        return f < t ? null : <Card key={i} x={mix(lid[0] - 40, s[0], p)} y={mix(lid[1] - 60, s[1], p * p) - Math.sin(p * Math.PI) * 620} w={200} kind={i % 3 === 1 ? "doc" : "ok"} s={(0.3 + 0.7 * Math.min(1, p * 2.5)) * (1 + 0.08 * (land > 0 && land < 1.2 ? 1.1 - land : 0))} r={mix(-260 + 90 * rnd(i), s[2], p)} />;
      })}
      <Figure {...me} x={X - 520 * (1 - approach(f, 390, 2.8))} y={Y} s={S} t={f} lean={(me.lean ?? 0) + (typing ? tap : 0)}
        handF={[me.handF![0], me.handF![1] + (typing ? tap * 26 : 0)]} handB={[me.handB![0], me.handB![1] - (typing ? tap * 26 : 0)]} blink={blinks(f, 5)} />
      {/* the desk and the machine */}
      <div style={{ position: "absolute", left: -100, top: DESK, width: W + 200, height: 700, background: BLUE }} />
      <div style={{ position: "absolute", left: -100, top: DESK - 8, width: W + 200, height: 18, background: INK }} />
      <Laptop x={LX} y={DESK - 8 - 0.39 * 440 + mix(500, 0, Math.min(1, lap))} w={440} view="back" r={mix(-30, 0, lap)} />
      {typing ? <Burst x={598 - 30 + tap * 46} y={DESK - 140} size={64} n={2} spread={50} tone="white" r={tap ? 20 : -25} /> : null}
      {CUE.clicks5.map((t, i) => (f >= t && f < t + 5 ? <Sparkle key={i} x={lid[0] - 60 + 120 * rnd(i + 5)} y={lid[1] - 210 - 60 * rnd(i + 9)} size={70} s={1 - (f - t) / 5} r={f * 9} /> : null))}
      {/* the AI itself jumps out */}
      <RobotIcon x={mix(lid[0], 842, rb)} y={mix(lid[1], 900, rb) - Math.sin(Math.min(1, rb) * Math.PI) * 200 + Math.sin(f * 0.22) * 9} size={210} face="ink" s={Math.min(1.1, rb)} r={mix(-40, 0, Math.min(1, rb)) + Math.sin(f * 0.18) * 4} />
    </Move>
  );
};
