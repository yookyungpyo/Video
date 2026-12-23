import React from "react";
import { H, INK, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Block, Dust } from "../components/AnimatedObjects";
import { SeniorWalk } from "../components/Character";
import { BigWord } from "../components/KineticText";
import { Flash, Move } from "../components/Transitions";
import { EASE, drop, hit, ramp, shake, squash } from "../components/motion";

/** 04 — NO LEVERAGE.  The same man now pushes a block of finished work with nothing but his own weight: every
 *  heave moves it a hand's width. Then the verdict falls out of the sky — NO LEVERAGE — and lands like a weight. */
export const Scene04: React.FC<{ f: number }> = ({ f }) => {
  const heave = CUE.pushes.reduce((a, p) => a + ramp(f, p, p + 7, EASE.out), 0), strain = Math.max(...CUE.pushes.map((p) => hit(f, p - 4, 11)));
  const bx = 474 + heave * 24;
  const lean = 8 + 5 * strain, rad = (lean * Math.PI) / 180, S = 0.6;
  const hx = 131 * Math.cos(rad) + 850 * Math.sin(rad);              // where his hand is, measured from his feet
  const land = CUE.slam4, y = drop(f, land, 1750, 9), [qx, qy] = squash(f, land, 0.16);
  const sh = shake(f, 20 * hit(f, land, 10) + 4 * strain, 4);
  const jump = hit(f, land + 1, 10);
  return (
    <Move dx={sh[0]} dy={sh[1]}>
      <div style={{ position: "absolute", left: -100, top: -100, width: W + 200, height: H + 200, background: WHITE }} />
      <div style={{ position: "absolute", left: -100, top: 1493, width: W + 200, height: 15, background: INK }} />
      <Block x={bx} y={1496} w={570} h={905} sy={1 - 0.03 * hit(f, land, 8)} r={-0.8 * strain} />
      {CUE.pushes.map((p, i) => <Dust key={i} x={bx + 20} y={1490} p={ramp(f, p + 2, p + 16)} size={46} />)}
      <SeniorWalk x={bx - hx - 6 * S} y={1500 - 46 * jump} scale={S} stride={0.55 + 0.45 * strain} lean={lean - 9 * jump} bob={-6 * strain} sx={1 + 0.04 * strain} sy={1 - 0.04 * strain} />
      {/* sweat */}
      {CUE.pushes.map((p, i) => { const k = ramp(f, p, p + 12); return k <= 0 || k >= 1 ? null : [0, 1].map((j) => <div key={`${i}${j}`} style={{ position: "absolute", left: bx - hx - 150 - k * (60 + 40 * j), top: 760 - k * (90 - 150 * k) + j * 46, width: 22, height: 30, borderRadius: "50% 50% 50% 50% / 62% 62% 38% 38%", background: "#2455FF", border: `5px solid ${INK}`, opacity: 1 - k * k }} />); })}
      {/* the verdict */}
      {f >= land - 10 ? (
        <div style={{ position: "absolute", left: 0, top: y, width: W, height: H, transformOrigin: "495px 1500px", transform: `scale(${qx}, ${qy})` }}>
          <BigWord text="NO" x={495} y={1255} size={176} tone="ink" stroke="white" strokeW={22} />
          <BigWord text="LEVERAGE" x={495} y={1410} size={142} tone="ink" stroke="white" strokeW={22} />
        </div>
      ) : null}
      <Dust x={150} y={1492} p={ramp(f, land, land + 16)} size={80} dir={-1} />
      <Dust x={850} y={1492} p={ramp(f, land, land + 16)} size={80} dir={1} />
      <Flash a={f === land ? 0.7 : f === land + 1 ? 0.3 : 0} tone="blue" />
    </Move>
  );
};
