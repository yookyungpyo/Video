import React from "react";
import { H, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Belt, Card, RobotIcon } from "../components/AnimatedObjects";
import { Figure, act, blinks, sweating } from "../components/Character";
import { drop, pop, squash } from "../components/motion";
import { FIELD, order, slot } from "./cards";

/** 06 — THE JUNIOR'S TRAP.  The AI at the head of a conveyor: card after card, faster and faster. She cheers each
 *  one on — until the output starts to bury the whole screen and the cheering stops (object wipe into scene 7). */
export const Scene06: React.FC<{ f: number }> = ({ f }) => {
  const l = f - 495, run = 9 * l + 0.34 * l * l;                               // the belt accelerates
  const A: [number, number] = [1180, 1075], B: [number, number] = [-140, 1385], len = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len, ang = (Math.atan2(A[1] - B[1], A[0] - B[0]) * 180) / Math.PI;
  const flood = f >= CUE.flood6;
  // she watches the output come: interested, reaching for it — then it is too much, and then it is everywhere
  const me = act(f, "junior", [
    { at: 495, facing: -1, head: { tilt: -6 }, look: [0.8, -0.5], expr: "calm" },
    { at: 507, hl: 4, handF: [170, -720], bendF: -1, open: true, head: { tilt: -10 }, look: [0.9, -0.6], expr: "focus" },
    { at: 530, hl: 5, x: 0, handF: [120, -560], lean: -5, footB: [-110, 0], expr: "worried", look: [0.7, -0.8] },
    { at: CUE.flood6 - 3, hl: 2.6, z: 0.7, handF: [70, -900], handB: [-60, -880], bendB: 1, lean: -9, hip: 372, head: { tilt: -15 }, look: [0.2, -1], expr: "shock" },
  ]);
  const born = pop(f, 497, 10, 200);
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: WHITE }} />
      <Figure {...me} x={760} y={1760} s={0.52} t={f} blink={blinks(f, 6)} sweat={sweating(f, 538, 20)} />
      <Belt x0={B[0]} y0={B[1]} x1={A[0]} y1={A[1]} run={-run} />
      {Array.from({ length: 34 }, (_, i) => {
        const s = run - i * 205 + 120;                                           // how far this card has travelled from the robot
        if (s < 0 || s > len + 200) return null;
        const k = Math.min(1, s / 90);
        return <Card key={i} x={A[0] - 150 + ux * s} y={A[1] - 152 + uy * s - 40 * (1 - k)} w={205} kind={i % 4 === 2 ? "doc" : "ok"} r={ang + (i % 2 ? 3 : -2)} s={0.4 + 0.6 * k} />;
      })}
      <RobotIcon x={882} y={850 + Math.sin(f * 0.5) * 5 * (1 + l / 30) + 300 * (1 - Math.min(1, born))} size={270} face="ink" s={Math.min(1.08, born)} r={Math.sin(f * 0.37) * (2 + l / 22)} />
      {/* the flood: the output buries the screen */}
      {Array.from({ length: FIELD }, (_, i) => {
        const land = CUE.flood6 + 4 + order(i), s = slot(i), [qx, qy] = squash(f, land, 0.1);
        return f < land - 9 ? null : <Card key={`f${i}`} x={s.x} y={s.y + drop(f, land, 1300 + s.y, 9)} w={s.w} kind={s.kind} r={s.r} sx={qx} sy={qy} />;
      })}
    </>
  );
};
