import React from "react";
import { H, INK, W } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Card, Sparkle, Trash } from "../components/AnimatedObjects";
import { BigWord } from "../components/KineticText";
import { Flash, Move } from "../components/Transitions";
import { EASE, hit, mix, pop, ramp, rnd, shake } from "../components/motion";

/** 08 — AI SLOP.  On black: the results, neat and sparkling, for one last moment. Then they go down like
 *  dominoes, AI SLOP slams over everything — and crumples, letter by letter, into the bin. */
export const Scene08: React.FC<{ f: number }> = ({ f }) => {
  const fall = CUE.fall8, slam = CUE.slop8, cr = CUE.crumple8, clear = ramp(f, CUE.clear8, 915, EASE.in);
  const v = ramp(f, slam, slam + 4, EASE.expoOut);
  const sh = shake(f, 22 * hit(f, slam + 3, 10) + 6 * hit(f, cr, 20), 8);
  const bin: [number, number] = [540, 1500];
  const letter = (word: number) => (i: number, n: number) => {
    const k = word * 2 + i, t0 = cr + k * 2.2, p = ramp(f, t0, t0 + 5, EASE.out), g = Math.max(0, f - t0 - 4);
    const hx = (word ? (i - 1.5) * 200 : (i - 0.5) * 180), tx = -hx * ramp(f, t0 + 4, t0 + 14) * 0.86 + (rnd(k) - 0.5) * 60 * ramp(f, t0 + 4, t0 + 14);
    const floor = bin[1] - (word ? 1040 : 770) - 60 + rnd(k + 5) * 40, y = Math.min(floor, g * g * 2.4);
    return { x: tx, y, r: p * (rnd(k * 3) - 0.5) * 70 + g * (rnd(k) - 0.5) * 6, sx: mix(1, 0.34, ramp(f, t0, t0 + 14)) * (1 + 0.25 * p * (1 - ramp(f, t0 + 5, t0 + 10))), sy: mix(1, 0.26, ramp(f, t0, t0 + 14)) * (1 - 0.35 * p * (1 - ramp(f, t0 + 5, t0 + 10))) };
  };
  return (
    <Move dx={sh[0]} dy={sh[1] + clear * 900}>
      <div style={{ position: "absolute", left: -100, top: -1000, width: W + 200, height: H + 1200, background: INK }} />
      {/* the showcase … and its fall */}
      {Array.from({ length: 9 }, (_, i) => {
        const col = i % 3, row = Math.floor(i / 3), x0 = 250 + col * 245, y0 = 760 + row * 190, inn = pop(f, 813 + i * 1.5, 11, 220);
        const t0 = fall + (2 - row) * 3 + col * 2, g = Math.max(0, f - t0), dir = col - 1 + (rnd(i) - 0.5);
        const y = y0 + g * g * 2.1, land = y > bin[1] - 120;
        return inn <= 0 || f > slam + 22 ? null : <Card key={i} x={mix(x0, bin[0] + dir * 40, ramp(f, t0, t0 + 14)) + dir * g * 3} y={land ? bin[1] - 120 : y} w={225} kind={i % 4 === 1 ? "doc" : "ok"} r={(g > 0 ? dir * g * 9 + g * 4 : 0) + (rnd(i + 3) - 0.5) * 6} s={Math.min(1.05, inn) * (land ? Math.max(0, 1 - (f - t0 - 14) / 6) : 1)} />;
      })}
      {f < fall ? [[170, 700, 90], [900, 760, 70], [860, 1260, 100], [190, 1230, 64], [540, 640, 56]].map(([x, y, s], i) => <Sparkle key={i} x={x} y={y} size={s} s={0.6 + 0.4 * Math.sin(f * 0.5 + i * 1.7)} r={f * 3 + i * 30} />) : null}
      <Trash x={bin[0]} y={bin[1]} w={250} lid={mix(0, 22, ramp(f, fall - 4, fall + 3, EASE.back))} sy={1 + 0.05 * hit(f, cr + 14, 6)} />
      {/* AI SLOP */}
      {f >= slam ? (
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "495px 900px", transform: `scale(${mix(2.3, 1, v)})`, opacity: ramp(f, slam, slam + 2) }}>
          <BigWord text="AI" x={495} y={770} size={290} tone="white" letter={letter(0)} />
          <BigWord text="SLOP" x={495} y={1040} size={290} tone="blue" letter={letter(1)} />
        </div>
      ) : null}
      <Flash a={f === slam + 3 ? 0.9 : f === slam + 4 ? 0.45 : f === slam + 5 ? 0.15 : 0} />
    </Move>
  );
};
