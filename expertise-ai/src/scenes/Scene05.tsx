import React from "react";
import { BLUE, H, W } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Burst, Card, Sparkle } from "../components/AnimatedObjects";
import { Cutout, cut } from "../components/Character";
import { Move } from "../components/Transitions";
import { EASE, mix, pop, ramp, rnd } from "../components/motion";

/** 05 — AI SKILL.  The junior: the laptop swings in, her hands are already flying, the AI jumps out of the
 *  machine and with every click another picture, another document pops out. Fast, light, effortless. */
export const Scene05: React.FC<{ f: number }> = ({ f }) => {
  const S = 0.844, c = cut("junior_laptop"), TOP = 596;
  const inn = pop(f, 391, 11, 150);
  const lid: [number, number] = [c.anchors.robot[0] * S, TOP + c.anchors.robot[1] * S], hand: [number, number] = [c.anchors.hand[0] * S, TOP + c.anchors.hand[1] * S];
  const tap = Math.floor(f / 2) % 2;
  const rb = pop(f, CUE.pop5, 8, 200), zoom = ramp(f, CUE.zoom5, 495, EASE.expoIn);
  const stack = (i: number): [number, number, number] => [150 + (i % 2 ? 26 : -18) + (i % 3) * 8, 1478 - i * 30, (i % 2 ? 7 : -9) + (i % 3) * 2];   // where the results pile up
  return (
    <Move zoom={1 + 11 * zoom} at={lid}>
      <div style={{ position: "absolute", left: -100, top: -100, width: W + 200, height: H + 200, background: BLUE }} />
      <Cutout name="junior_laptop" x={540} y={TOP + c.anchors.desk[1] * S + mix(500, 0, Math.min(1, inn)) + (f > 400 ? tap * 2 : 0)} anchor="desk" scale={S} rot={mix(-16, 0, inn)} />
      {/* keys */}
      {f > 400 ? <Burst x={hand[0] - 40 + tap * 50} y={hand[1] - 70} size={70} n={2} spread={50} tone="white" r={tap ? 20 : -25} /> : null}
      {/* every click: another result */}
      {CUE.clicks5.map((t, i) => {
        const p = ramp(f, t, t + 13, EASE.out), s = stack(i), land = pop(f, t + 13, 9, 260);
        return f < t ? null : <Card key={i} x={mix(lid[0] - 40, s[0], p)} y={mix(lid[1] - 120, s[1], p * p) - Math.sin(p * Math.PI) * 560} w={210} kind={i % 3 === 1 ? "doc" : "ok"} s={(0.3 + 0.7 * Math.min(1, p * 2.5)) * (1 + 0.08 * (land > 0 && land < 1.2 ? 1.1 - land : 0))} r={mix(-260 + 90 * rnd(i), s[2], p)} />;
      })}
      {CUE.clicks5.map((t, i) => (f >= t && f < t + 5 ? <Sparkle key={i} x={lid[0] - 60 + 120 * rnd(i + 5)} y={lid[1] - 170 - 60 * rnd(i + 9)} size={70} s={1 - (f - t) / 5} r={f * 9} /> : null))}
      {/* the AI itself jumps out */}
      <Cutout name="robot" x={mix(lid[0], 196, rb)} y={mix(lid[1], 780, rb) - Math.sin(Math.min(1, rb) * Math.PI) * 240 + Math.sin(f * 0.22) * 9} anchor="centre" scale={0.44 * Math.min(1.1, rb)} rot={mix(-40, 0, Math.min(1, rb)) + Math.sin(f * 0.18) * 4} />
    </Move>
  );
};
