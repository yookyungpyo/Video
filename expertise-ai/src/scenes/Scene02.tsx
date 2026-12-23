import React from "react";
import { H, INK, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Book, Burst, Check, Mark, RobotIcon, Sheet } from "../components/AnimatedObjects";
import { Figure, act, blinks, step, sweating } from "../components/Character";
import { Move } from "../components/Transitions";
import { EASE, drop, hit, mix, pop, ramp, shake, squash } from "../components/motion";
import { approach } from "../kit/motion";

/** 02 — EXPERTISE.  The senior at his desk, writing: books land on the pile one by one, the sheet gets its tick —
 *  calm, exact work. Then the AI appears beside him. He looks up, his hand goes to his chin, and everything stops:
 *  he does not know what to do with it. The pile of books then fills the frame (match cut into scene 3). */
export const Scene02: React.FC<{ f: number }> = ({ f }) => {
  const live = f < CUE.stop2, g = live ? f : CUE.stop2 + (f - CUE.stop2) * 0.6;   // after the stop everything slows right down — but nothing dies
  const sh = shake(f, 9 * hit(f, CUE.stop2, 5), 2);
  const zoom = ramp(f, CUE.zoom2, 195, EASE.expoIn);
  const DESK = 1500, X = 640, Y = 1572, S = 0.92;
  const seen = step(f - (CUE.robot2 + 1), 3);                              // he notices the AI
  const write = Math.sin(g * 0.9) * 26 * (1 - seen), nod = Math.sin(g * 0.45 + 1) * 2.2 * (1 - seen);
  const me = act(f, "senior", [
    { at: 90, facing: -1, legs: false, hip: 112, lean: 10, handF: [292, -112], handB: [-90, -100], bendF: -1, bendB: -1, head: { tilt: 8 }, look: [0.7, 0.8], expr: "focus" },
    { at: CUE.robot2 + 1, hl: 3.6, z: 0.75, lean: 1, head: { tilt: -12 }, look: [0.9, -0.7], expr: "worried", handF: [250, -150] },
    { at: CUE.stop2 - 6, hl: 3.2, handF: [96, -402], bendF: 1 },
    { at: CUE.stop2, hl: 3, expr: "lost", head: { tilt: -15 } },
    { at: CUE.stop2 + 12, hl: 3, look: [0.8, 0.7], head: { tilt: -4 } },                 // down at his own sheet …
    { at: CUE.stop2 + 24, hl: 3.5, look: [0.9, -0.7], head: { tilt: -14 } },             // … and up at the thing again
  ]);
  const rb = pop(f, CUE.robot2, 9, 220), bob = Math.sin(g * 0.3) * 10;
  const books = [{ w: 330, x: 196, spine: "blue" as const }, { w: 290, x: 184, spine: "ink" as const }, { w: 310, x: 204, spine: "blue" as const }, { w: 280, x: 190, spine: "ink" as const }];
  return (
    <Move zoom={1 + 7 * zoom} at={[200, 1330]} dx={sh[0]} dy={sh[1]}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: WHITE }} />
      <Figure {...me} x={X} y={Y + 46 * (1 - approach(f, 90, 2.6))} s={S} t={f} handF={[me.handF![0] + write, me.handF![1] - Math.abs(write) * 0.12]} head={{ ...me.head, tilt: (me.head?.tilt ?? 0) + nod }}
        blink={live && blinks(f, 3)} sweat={live ? 0 : sweating(Math.min(f, CUE.stop2 + 12), CUE.stop2 + 2, 30)} />
      {/* the desk */}
      <div style={{ position: "absolute", left: -40, top: DESK, width: W + 80, height: 600, background: WHITE }} />
      <div style={{ position: "absolute", left: -40, top: DESK - 8, width: W + 80, height: 18, background: INK }} />
      {/* his sheet: finished, approved */}
      <Sheet x={372} y={mix(1700, 1392, pop(f, 93, 14, 200))} w={160} r={-7} />
      <Check x={428} y={1322} size={112} s={pop(f, CUE.check, 8, 260)} draw={ramp(f, CUE.check + 1, CUE.check + 6)} />
      <Burst x={428} y={1256} size={130} n={3} tone="ink" grow={ramp(f, CUE.check, CUE.check + 5)} o={hit(f, CUE.check, 14) > 0.05 ? 1 : 0} />
      {/* the books he has read */}
      <Book x={200} y={DESK - 46} w={340} spine="ink" />
      {books.map((b, i) => {
        const land = i < 3 ? CUE.books[i] : CUE.check + 8, [qx, qy] = squash(f, land, 0.12);
        return f < land - 10 ? null : <Book key={i} x={b.x} y={DESK - 46 - (i + 1) * 74 + drop(f, land, 1000, 8)} w={b.w} spine={b.spine} sx={qx} sy={qy} r={(i % 2 ? 1 : -1) * 1.2} />;
      })}
      {/* the AI arrives — and he stops */}
      <RobotIcon x={250} y={mix(700, 870, rb) + bob} size={210} face="ink" s={rb} r={Math.sin(g * 0.25) * 5} />
      <Mark ch="?" x={470} y={900} size={150} tone="blue" s={pop(f, CUE.stop2 + 2, 7, 260)} r={12 + Math.sin(f * 0.16) * 5} />
    </Move>
  );
};
