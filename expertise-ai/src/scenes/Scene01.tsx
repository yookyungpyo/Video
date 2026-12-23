import React from "react";
import { BLUE, H, INK, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Dust } from "../components/AnimatedObjects";
import { Figure, act, blinks, step, stride, sweating, swell, walk } from "../components/Character";
import { Flash, Move } from "../components/Transitions";
import { EASE, drop, hit, mix, ramp, shake } from "../components/motion";
import { approach } from "../kit/motion";

/** 01 — THE HOOK.  The two run at each other from both sides; a black bar slams down between them at the last
 *  moment — they skid, stare, and turn their backs. When the word "danger" lands, both look back over the shoulder:
 *  neither of them is smiling. The bar then swallows the screen. */
export const Scene01: React.FC<{ f: number }> = ({ f }) => {
  const G = 1640, S = 0.8;
  const xs = mix(-70, 300, approach(f, 0, 2.6)), xj = mix(W + 70, 782, approach(f, 0, 2.6));        // they arrive running and slide to a stop
  const running = 1 - step(f - 6, 2.2);
  const bar = ramp(f, CUE.divider, CUE.divider + 3, EASE.expoOut), cover = ramp(f, CUE.cover, CUE.cover + 8, EASE.expoIn);
  const sh = shake(f, 12 * hit(f, CUE.divider + 1, 9) + 9 * hit(f, CUE.danger, 10), 1);
  const slabY = drop(f, 15, 900, 5);
  const jolt = swell(f, CUE.danger, 3);
  const senior = stride(act(f, "senior", [
    { at: 0, lean: 16, expr: "focus", look: [0.5, 0] },
    { at: 7, hl: 2.4, z: 0.7, lean: -17, footF: [150, 0], footB: [-96, 0], handF: [230, -560], handB: [-170, -430], expr: "shock", open: true, look: [0.9, 0], head: { tilt: -8 } },
    { at: 15, hl: 4.5, lean: 0, footF: [50, 0], footB: [-58, 0], handF: "rest", handB: "rest", open: false, head: { tilt: 0 } },
    { at: 22, hl: 2.6, facing: -1, expr: "stern", look: [0.3, 0.1] },
    { at: 25, hl: 4.5, handF: [-76, -486], handB: [124, -452], bendF: -1 },
    { at: CUE.danger + 1, hl: 2.6, z: 0.7, head: { turn: -1, tilt: 5 }, look: [0.8, 0.2], expr: "worried", lean: -4 },
    { at: 73, hl: 3.5, head: { turn: 1, tilt: 0 }, look: [0.3, 0.1], expr: "stern", lean: 0 },
  ]), running, walk(f * 0.13, 200, 90));
  const junior = stride(act(f, "junior", [
    { at: 0, facing: -1, lean: 16, expr: "focus", look: [0.5, 0] },
    { at: 7, hl: 2.4, z: 0.7, lean: -17, footF: [150, 0], footB: [-96, 0], handF: [210, -600], handB: [-170, -430], expr: "shock", open: true, look: [0.9, 0], head: { tilt: -8 } },
    { at: 15, hl: 4.5, lean: 0, footF: [50, 0], footB: [-58, 0], handF: "rest", handB: "rest", open: false, head: { tilt: 0 } },
    { at: 25, hl: 2.6, facing: 1, expr: "worried", look: [0.2, 0.2] },
    { at: 28, hl: 4.5, handF: [40, -470], bendF: -1 },
    { at: CUE.danger + 3, hl: 2.6, z: 0.7, head: { turn: -1, tilt: 5 }, look: [0.8, 0.1], expr: "shock", lean: -4 },
    { at: 74, hl: 3.5, head: { turn: 1, tilt: 0 }, look: [0.2, 0.2], expr: "worried", lean: 0 },
  ]), running, walk(f * 0.13 + 0.4, 200, 90));
  return (
    <Move zoom={1 + 0.08 * swell(f, CUE.divider, 2.5) + 0.045 * swell(f, CUE.danger, 3)} at={[540, 1280]} dx={sh[0]} dy={sh[1]}>
      <div style={{ position: "absolute", left: -60, top: -60, width: 600, height: H + 120, background: BLUE }} />
      <div style={{ position: "absolute", left: 540, top: -60, width: 600, height: H + 120, background: WHITE }} />
      <div style={{ position: "absolute", left: -60, top: G - 4, width: W + 120, height: 400, background: INK }} />
      <Dust x={xs + 60} y={G - 6} p={ramp(f, 7, 22)} size={40} tone="white" dir={1} />
      <Dust x={xj - 60} y={G - 6} p={ramp(f, 7, 22)} size={40} tone="ink" dir={-1} />
      <Figure {...senior} x={xs} y={G} s={S} t={f} dy={(senior.dy ?? 0) + 20 * jolt} blink={blinks(f, 1)} sweat={sweating(f, CUE.danger + 4, 22)} />
      <Figure {...junior} x={xj} y={G} s={S} t={f} dy={(junior.dy ?? 0) + 24 * swell(f, CUE.danger + 2, 3)} blink={blinks(f, 2)} sweat={sweating(f, 31, 24)} />
      {/* the divider: slams down the middle, later swallows everything */}
      <div style={{ position: "absolute", left: 540 - mix(19, 640, cover), top: H / 2 - (H / 2 + 80) * bar, width: mix(38, 1280, cover), height: (H + 160) * bar, background: INK }} />
      {/* the slab the line stands on */}
      <div style={{ position: "absolute", left: -60, top: -700 + slabY, width: W + 120, height: 1500, background: INK }} />
      <Flash a={f === CUE.divider + 1 ? 0.55 : f === CUE.divider + 2 ? 0.25 : 0} />
      <Flash a={f === CUE.danger ? 0.5 : f === CUE.danger + 1 ? 0.25 : 0} tone="blue" />
    </Move>
  );
};
