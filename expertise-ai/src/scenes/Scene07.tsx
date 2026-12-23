import React from "react";
import { H, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Card, Cross, Mark, Scribble } from "../components/AnimatedObjects";
import { Figure, act, blinks, step, sweating, swell } from "../components/Character";
import { Flash, Move } from "../components/Transitions";
import { EASE, hit, mix, pop, ramp, rnd, shake } from "../components/motion";
import { approach } from "../kit/motion";
import { FIELD, slot } from "./cards";

/** 07 — THE JUDGMENT GAP (the turn of the film).
 *  a  the output multiplies explosively — making is fast.
 *  b  everything stops. In the middle of it all she scratches her head, looks left, looks right: which one?
 *  c  three results come close: upside down, halves that do not meet, a mess. She did not see it — the X does.
 *  d  she grabs her head; every fix tangles it further. The knot grows until nothing moves. Black.
 *  The pictures are not ugly: what is missing is somebody who can judge them. */
export const Scene07: React.FC<{ f: number }> = ({ f: real }) => {
  const f = Math.min(real, CUE.freeze7);                                  // the freeze: after this frame nothing moves
  const halt = CUE.halt7, e = CUE.errors7, tg = CUE.tangle7;
  const out = ramp(f, halt, halt + 5, EASE.expoOut);                      // the field is flung to the rim and stops dead
  const pulse = Math.max(hit(f, 585, 9), hit(f, 600, 9), hit(f, 615, 9));
  const c3 = step(f - 685, 3.4), dz = ramp(f, tg, CUE.freeze7);
  const sh = shake(f, 5 * pulse + 12 * Math.max(...e.map((t) => hit(f, t, 6))) + 10 * hit(f, CUE.dunno7, 6), 7);
  const jUp = pop(f, halt + 2, 12, 170);
  const flinch = Math.max(...e.map((t) => swell(f, t, 2.4)));
  const me = act(f, "junior", [
    { at: halt + 2, facing: -1, handF: [34, -930], bendF: -1, head: { tilt: -4 }, look: [0.9, 0.1], expr: "lost" },
    { at: CUE.look7[0], hl: 2.6, facing: 1, head: { tilt: 5 } },                                  // b: looks the other way …
    { at: CUE.look7[1], hl: 2.6, facing: -1, head: { tilt: -5 } },                                // … and back
    { at: 686, hl: 4, handF: "rest", head: { tilt: 6 }, look: [0.9, -0.2], expr: "worried" },      // c: three results come close
    { at: tg, hl: 3.4, z: 0.75, handF: [70, -905], handB: [-70, -900], bendB: 1, lean: 6, head: { tilt: 10 }, expr: "strain" },   // d: hands on her head
    { at: CUE.dunno7 - 2, hl: 3, lean: 10, head: { tilt: 15, dy: 10 }, handF: [64, -880], handB: [-64, -876], look: [0.6, 0.8], expr: "sad" },
  ]);
  const big: { x: number; y: number; w: number; r: number; kind: "flip" | "split" | "mess" }[] = [{ x: 292, y: 800, w: 400, r: -6, kind: "flip" }, { x: 672, y: 905, w: 400, r: 5, kind: "split" }, { x: 388, y: 1130, w: 400, r: -3, kind: "mess" }];
  const fixes = [756, 768, 780].filter((t) => f >= t).length;
  const scratch = Math.sin(f * 1.1) * 16;
  return (
    <Move dx={sh[0]} dy={sh[1]} zoom={1 + 0.05 * ramp(f, 585, halt) * (1 - out) + 0.05 * ramp(f, 690, 750, EASE.out) + 0.04 * dz}>
      <div style={{ position: "absolute", left: -100, top: -100, width: W + 200, height: H + 200, background: WHITE }} />
      {/* the field */}
      {Array.from({ length: FIELD }, (_, i) => {
        const s = slot(i), ang = Math.atan2(s.y - 1000, s.x - 540), far = 300 + 520 * rnd(i * 3 + 7);
        const keep = i % 3 === 0;                                           // a third of them stays in view, at the rim
        return <Card key={i} x={s.x + Math.cos(ang) * out * (keep ? 0.42 : 1.6) * far} y={s.y + Math.sin(ang) * out * (keep ? 0.3 : 1.6) * far} w={s.w} kind={s.kind} r={s.r + out * (rnd(i) - 0.5) * 40} s={1 + 0.1 * pulse * (i % 2 ? 1 : 0.5)} />;
      })}
      {/* a: more, and more */}
      {[600, 615].flatMap((t, g) => Array.from({ length: 26 }, (_, i) => {
        const k = g * 100 + i, p = pop(f, t + rnd(k) * 6, 9, 240), ang = rnd(k * 3 + 1) * 6.283, far = 700 + 500 * rnd(k * 3 + 2);
        return p <= 0 ? null : <Card key={`m${k}`} x={90 + rnd(k * 3 + 3) * 900 + Math.cos(ang) * out * far} y={380 + rnd(k * 3 + 4) * 1350 + Math.sin(ang) * out * far} w={190 + 60 * rnd(k)} kind={k % 3 ? "ok" : "doc"} r={(rnd(k * 3 + 5) - 0.5) * 50} s={Math.min(1.1, p)} />;
      }))}
      {/* b–d: she stands in the middle of it */}
      {f >= halt + 2 ? (
        <Figure {...me} x={mix(540, 812, c3)} y={mix(1790, 1760, c3) + 720 * (1 - approach(f, halt + 2, 2.6))} s={mix(0.74, 0.52, c3)} t={f}
          dy={-14 * flinch} lean={(me.lean ?? 0) - 8 * flinch} handF={[me.handF![0] + scratch * (1 - c3), me.handF![1]]}
          head={{ ...me.head, tilt: (me.head?.tilt ?? 0) + 8 * flinch }} expr={flinch > 0.35 && f < tg ? "shock" : me.expr} blink={blinks(f, 7)} sweat={sweating(f, halt + 12, 22)} />
      ) : null}
      {f < 690 ? [0, 1].map((i) => <Mark key={i} ch="?" x={i ? 800 : 270} y={i ? 880 : 940} size={i ? 170 : 210} tone="blue" r={i ? 14 : -16} s={pop(f, CUE.look7[i] + 1, 7, 260)} />) : null}
      {/* c: what is wrong with them */}
      {big.map((b, i) => {
        const p = pop(f, 690 + i * 5, 11, 200), wob = f >= tg ? Math.sin(f * 0.9 + i * 2) * 7 * dz : 0;
        const kinds = ["flip", "split", "mess"] as const, kind = kinds[(i + fixes) % 3];
        return p <= 0 ? null : <Card key={`b${i}`} x={mix(i === 1 ? W + 300 : -300, b.x, Math.min(1, p)) + wob * 2} y={b.y + wob} w={b.w} kind={f >= tg ? kind : b.kind} r={b.r + (1 - Math.min(1, p)) * 30 + wob * 1.4} s={Math.min(1.04, p) + 0.06 * Math.max(...[756, 768, 780].map((t) => hit(f, t, 5)))} />;
      })}
      {big.map((b, i) => (f < e[i] ? null : <Cross key={`x${i}`} x={b.x} y={b.y} size={250} r={b.r + 4} s={mix(2.6, 1, ramp(f, e[i], e[i] + 3, EASE.expoOut))} />))}
      {/* d: every fix makes the knot bigger */}
      {f >= tg ? <Scribble x={470} y={950} size={mix(560, 900, dz)} draw={ramp(f, tg, CUE.dunno7 + 2)} turns={11} weight={0.022} r={dz * 30} /> : null}
      {f >= tg ? <Scribble x={520} y={980} size={mix(300, 620, dz)} tone="blue" draw={ramp(f, tg + 14, CUE.dunno7 + 2)} seed={4} turns={7} weight={0.03} r={-dz * 40} /> : null}
      <Flash a={real >= CUE.black7 ? 1 : 0} tone="ink" />
    </Move>
  );
};
