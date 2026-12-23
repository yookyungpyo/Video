import React from "react";
import { H, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Belt, Burst, Card } from "../components/AnimatedObjects";
import { Cutout } from "../components/Character";
import { drop, hit, pop, ramp, squash } from "../components/motion";
import { FIELD, order, slot } from "./cards";

/** 06 — THE JUNIOR'S TRAP.  The AI at the head of a conveyor: card after card, faster and faster. She is
 *  delighted — until the output starts to bury the whole screen (object wipe into scene 7). */
export const Scene06: React.FC<{ f: number }> = ({ f }) => {
  const l = f - 495, run = 9 * l + 0.34 * l * l;                               // the belt accelerates
  const A: [number, number] = [1180, 1075], B: [number, number] = [-140, 1385], len = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const ux = (B[0] - A[0]) / len, uy = (B[1] - A[1]) / len, ang = (Math.atan2(A[1] - B[1], A[0] - B[0]) * 180) / Math.PI;
  const beat = Math.max(hit(f, 510, 8), hit(f, 525, 8), hit(f, 540, 8), hit(f, 555, 8));
  const born = pop(f, 497, 10, 200);
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: WHITE }} />
      <Cutout name="junior_stand" x={790} y={1990 - 34 * beat} scale={0.52} sy={1 + 0.03 * beat} />
      <Burst x={800} y={1195} size={150} n={3} tone="blue" grow={beat} o={beat > 0.05 ? 1 : 0} />
      <Belt x0={B[0]} y0={B[1]} x1={A[0]} y1={A[1]} run={-run} />
      {Array.from({ length: 34 }, (_, i) => {
        const s = run - i * 205 + 120;                                           // how far this card has travelled from the robot
        if (s < 0 || s > len + 200) return null;
        const k = Math.min(1, s / 90);
        return <Card key={i} x={A[0] - 150 + ux * s} y={A[1] - 152 + uy * s - 40 * (1 - k)} w={205} kind={i % 4 === 2 ? "doc" : "ok"} r={ang + (i % 2 ? 3 : -2)} s={0.4 + 0.6 * k} />;
      })}
      <Cutout name="robot" x={882} y={870 + Math.sin(f * 0.5) * 5 * (1 + l / 30) + 300 * (1 - Math.min(1, born))} anchor="centre" scale={0.52 * Math.min(1.08, born)} rot={Math.sin(f * 0.37) * (2 + l / 22)} />
      {/* the flood: the output buries the screen */}
      {Array.from({ length: FIELD }, (_, i) => {
        const land = CUE.flood6 + 4 + order(i), s = slot(i), [qx, qy] = squash(f, land, 0.1);
        return f < land - 9 ? null : <Card key={`f${i}`} x={s.x} y={s.y + drop(f, land, 1300 + s.y, 9)} w={s.w} kind={s.kind} r={s.r} sx={qx} sy={qy} />;
      })}
    </>
  );
};
