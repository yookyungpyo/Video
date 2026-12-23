import React from "react";
import { H, INK, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Blueprint, Bolt, Book, Burst, Check, Gear, Laptop, RobotIcon, Sparkle } from "../components/AnimatedObjects";
import { Figure, act, blinks, step, stride, swell, walk } from "../components/Character";
import { Flash } from "../components/Transitions";
import { EASE, hit, mix, pop, ramp } from "../components/motion";

/** 09 — COMBINATION.  Both again, now facing each other: before him the things of expertise, before her the things
 *  of AI — and each of them looks at what the other one has. Neither set is enough. Then they step towards each
 *  other, the two sets lock into one finished result, and they high-five. */
export const Scene09: React.FC<{ f: number }> = ({ f }) => {
  const G = 1640, S = 0.6;
  const join = ramp(f, CUE.join9, CUE.snap9, EASE.backIn), snap = f >= CUE.snap9;
  const inS = 1 - Math.pow(1 - ramp(f, 915, 930), 2), inJ = 1 - Math.pow(1 - ramp(f, 917, 932), 2), stp = step(f - (CUE.join9 - 1), 2.3);
  const xs = mix(-160, 190, inS) + 205 * stp, xj = mix(W + 160, 868, inJ) - 186 * stp;
  const five = step(f - (CUE.snap9 - 2), 1.9, 0.62), hop = swell(f, CUE.snap9 - 1, 3);
  const C: [number, number] = [534, 1180];
  const wS = Math.max(1 - step(f - 926, 2.4), swell(f, CUE.join9 - 2, 3.5) * (f < CUE.snap9 + 6 ? 1 : 0)), wJ = Math.max(1 - step(f - 928, 2.4), swell(f, CUE.join9 - 2, 3.5) * (f < CUE.snap9 + 6 ? 1 : 0));
  // each shows what he or she has, looks at what the other has — and both find it is not enough
  const senior = act(f, "senior", [
    { at: 915, expr: "focus", look: [0.6, 0.3] },
    { at: 930, hl: 4, handF: [200, -560], bendF: -1, open: true, look: [0.9, 0.1], expr: "calm" },
    { at: 956, hl: 4.5, handF: "rest", open: false, head: { tilt: 5 }, look: [0.9, 0.3] },
    { at: CUE.lack9 - 2, hl: 3, z: 0.65, handF: [175, -470], handB: [-175, -480], open: true, head: { tilt: 9, dy: 12 }, torso: [1.03, 0.97], expr: "worried", look: [0.7, 0.5] },
    { at: CUE.join9 - 2, hl: 2.6, handF: "rest", handB: "rest", open: false, head: { tilt: 0, dy: 0 }, torso: [1, 1], expr: "focus", look: [0.9, 0] },
    { at: CUE.snap9 - 2, hl: 2, head: { tilt: -8 }, look: [0.9, -0.6], expr: "happy", open: true, bendF: 1 },
  ]);
  const junior = act(f, "junior", [
    { at: 915, facing: -1, expr: "focus", look: [0.6, 0.3] },
    { at: 932, hl: 4, head: { tilt: 5 }, look: [0.9, 0.3], expr: "calm" },
    { at: 956, hl: 4, handF: [200, -560], bendF: -1, open: true, head: { tilt: 0 }, look: [0.9, 0.1] },
    { at: CUE.lack9, hl: 3, z: 0.65, handF: [175, -470], handB: [-175, -480], open: true, head: { tilt: 9, dy: 12 }, torso: [1.03, 0.97], expr: "worried", look: [0.7, 0.5] },
    { at: CUE.join9 - 2, hl: 2.6, handF: "rest", handB: "rest", open: false, head: { tilt: 0, dy: 0 }, torso: [1, 1], expr: "focus", look: [0.9, 0] },
    { at: CUE.snap9 - 2, hl: 2, head: { tilt: -8 }, look: [0.9, -0.6], expr: "happy", open: true, bendF: 1 },
  ]);
  const pS = stride(senior, wS, walk(f * 0.11, 150, 70)), pJ = stride(junior, wJ, walk(f * 0.11 + 0.5, 150, 70));
  const meet = (p: typeof pS, hx: number): [number, number] => [mix(p.handF![0], hx, five), mix(p.handF![1], -(G - 1050) / S, five)];   // where the two hands meet, in a figure's own space
  const things = [
    { el: (p: object) => <Book {...(p as any)} w={150} h={50} spine="ink" />, x: 478, y: 965, t: 932 },
    { el: (p: object) => <Check {...(p as any)} size={98} fill="ink" />, x: 478, y: 1135, t: 936 },
    { el: (p: object) => <Blueprint {...(p as any)} w={112} />, x: 478, y: 1305, t: 940 },
    { el: (p: object) => <RobotIcon {...(p as any)} size={118} />, x: 590, y: 1048, t: 958 },
    { el: (p: object) => <Gear {...(p as any)} size={104} />, x: 590, y: 1220, t: 962 },
    { el: (p: object) => <Bolt {...(p as any)} size={112} />, x: 590, y: 1390, t: 966 },
  ];
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: WHITE }} />
      <div style={{ position: "absolute", left: 0, top: G - 4, width: W, height: 400, background: INK }} />
      <Figure {...pS} x={xs} y={G} s={S} t={f} dy={(pS.dy ?? 0) + 50 * hop} handF={meet(pS, (540 - xs) / S)} blink={blinks(f, 8)} />
      <Figure {...pJ} x={xj} y={G} s={S} t={f} dy={(pJ.dy ?? 0) + 56 * hop} handF={meet(pJ, (xj - 540) / S)} blink={blinks(f, 9)} />
      {/* the two sets of things */}
      {!snap ? things.map((o, i) => {
        const p = pop(f, o.t, 9, 230), bob = Math.sin(f * 0.2 + i * 1.3) * 9 * (1 - join);
        return p <= 0 ? null : <React.Fragment key={i}>{o.el({ x: mix(o.x, C[0], join), y: mix(o.y, C[1], join) + bob, s: Math.min(1.08, p) * (1 - 0.45 * join), r: join * (i % 2 ? 200 : -200) + Math.sin(f * 0.13 + i) * 5 })}</React.Fragment>;
      }) : null}
      {/* one finished result */}
      {snap ? (
        <>
          <Laptop x={540} y={mix(1050, 700, pop(f, CUE.snap9, 10, 200))} w={360} s={Math.min(1.1, pop(f, CUE.snap9, 9, 240))} r={mix(-14, 0, ramp(f, CUE.snap9, CUE.snap9 + 6))} />
          {[[300, 560, 80], [790, 600, 100], [250, 780, 60], [840, 800, 56]].map(([x, y, s], i) => <Sparkle key={i} x={x} y={y} size={s} tone="blue" s={pop(f, CUE.snap9 + 1 + i, 8, 260)} r={f * 4} />)}
          <Burst x={540} y={990} size={240} n={5} spread={130} tone="ink" grow={ramp(f, CUE.snap9, CUE.snap9 + 4)} />
        </>
      ) : null}
      <Flash a={f === CUE.snap9 ? 0.5 : f === CUE.snap9 + 1 ? 0.22 : 0} tone="blue" />
    </>
  );
};
