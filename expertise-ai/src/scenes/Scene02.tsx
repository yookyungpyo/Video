import React from "react";
import { H, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Book, Burst, Check, Mark, RobotIcon, Sheet } from "../components/AnimatedObjects";
import { Cutout } from "../components/Character";
import { Move } from "../components/Transitions";
import { EASE, drop, hit, mix, pop, ramp, shake, squash } from "../components/motion";

/** 02 — EXPERTISE.  The senior at his desk: books land on the pile one by one, a finished sheet gets its tick —
 *  steady, sure work. Then the AI shows up beside him, and everything simply stops: he does not know what to do
 *  with it. The pile of books then fills the frame (match cut into the stripes of scene 3). */
export const Scene02: React.FC<{ f: number }> = ({ f }) => {
  const live = f < CUE.stop2;                                     // after the stop nothing idles any more
  const g = live ? f : CUE.stop2;
  const rise = mix(60, 0, ramp(f, 90, 100, EASE.expoOut));
  const sh = shake(f, 9 * hit(f, CUE.stop2, 5), 2);
  const zoom = ramp(f, CUE.zoom2, 195, EASE.expoIn);
  const TOP = 700, S = 0.846;
  const books = [{ w: 430, x: 226, spine: "blue" as const }, { w: 380, x: 210, spine: "ink" as const }, { w: 410, x: 236, spine: "blue" as const }];
  const bob = live ? Math.sin(f * 0.3) * 10 : Math.sin(CUE.stop2 * 0.3) * 10;
  const rb = pop(f, CUE.robot2, 9, 220);
  return (
    <Move zoom={1 + 7 * zoom} at={[232, 1230]} dx={sh[0]} dy={sh[1]}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: WHITE }} />
      <Cutout name="senior_desk" x={0} y={TOP + rise} anchor={[0, 0]} scale={S} rot={live ? Math.sin(g * 0.12) * 0.35 : 0} />
      {books.map((b, i) => {
        const land = CUE.books[i], [qx, qy] = squash(f, land, 0.12);
        return f < land - 10 ? null : <Book key={i} x={b.x} y={1282 - i * 76 + drop(f, land, 900, 8)} w={b.w} spine={b.spine} sx={qx} sy={qy} r={(i - 1) * 1.2} />;
      })}
      {/* a finished sheet, approved */}
      <Sheet x={800} y={mix(1760, 1330, pop(f, CUE.check - 9, 14, 200))} w={200} r={mix(20, 6, ramp(f, CUE.check - 9, CUE.check))} />
      <Check x={872} y={1238} size={132} s={pop(f, CUE.check, 8, 260)} draw={ramp(f, CUE.check + 1, CUE.check + 6)} />
      <Burst x={872} y={1160} size={150} n={3} tone="ink" grow={ramp(f, CUE.check, CUE.check + 5)} o={hit(f, CUE.check, 14) > 0.05 ? 1 : 0} />
      {/* the AI arrives — and he stops */}
      <RobotIcon x={872} y={mix(760, 850, rb) + bob} size={176} s={rb} r={live ? Math.sin(f * 0.25) * 5 : 0} />
      <Mark ch="?" x={880} y={700} size={130} tone="blue" s={pop(f, CUE.stop2 + 2, 7, 260)} r={10} />
    </Move>
  );
};
