import React from "react";
import { H, INK, W, WHITE } from "../config/designTokens";
import { CUE } from "../config/timeline";
import { Blueprint, Bolt, Book, Burst, Check, Gear, RobotIcon, Sparkle } from "../components/AnimatedObjects";
import { Cutout } from "../components/Character";
import { Flash } from "../components/Transitions";
import { EASE, hit, mix, pop, ramp, squash } from "../components/motion";

/** 09 — COMBINATION.  Both again, now facing each other: around him the things of expertise, around her the things
 *  of AI. Neither set is enough. The two sets fly to the middle, lock — one finished result — and they high-five. */
export const Scene09: React.FC<{ f: number }> = ({ f }) => {
  const join = ramp(f, CUE.join9, CUE.snap9, EASE.backIn), snap = f >= CUE.snap9;
  const inS = ramp(f, 915, 923, EASE.expoOut), inJ = ramp(f, 918, 926, EASE.expoOut);
  const [sqx, sqy] = squash(f, 923, 0.09), [jqx, jqy] = squash(f, 926, 0.09), [hx, hy] = squash(f, CUE.snap9, 0.12);
  const lack = hit(f, CUE.lack9, 10);
  const C: [number, number] = [534, 1180];
  const things = [
    { el: (p: object) => <Book {...(p as any)} w={150} h={50} spine="ink" />, x: 478, y: 965, t: 928 },
    { el: (p: object) => <Check {...(p as any)} size={98} fill="ink" />, x: 478, y: 1135, t: 932 },
    { el: (p: object) => <Blueprint {...(p as any)} w={112} />, x: 478, y: 1305, t: 936 },
    { el: (p: object) => <RobotIcon {...(p as any)} size={118} />, x: 590, y: 1048, t: 958 },
    { el: (p: object) => <Gear {...(p as any)} size={104} />, x: 590, y: 1220, t: 962 },
    { el: (p: object) => <Bolt {...(p as any)} size={112} />, x: 590, y: 1390, t: 966 },
  ];
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: WHITE }} />
      {!snap ? (
        <>
          <Cutout name="senior_stand" x={mix(-400, 196, inS) - 10 * lack} y={1725} scale={0.56} flip sx={sqx} sy={sqy} rot={-2 * lack} smear={f < 924 ? 60 * (1 - inS) : 0} />
          <Cutout name="junior_stand" x={mix(W + 400, 812, inJ) + 10 * lack} y={1730} scale={0.56} flip sx={jqx} sy={jqy} rot={2 * lack} smear={f < 927 ? -60 * (1 - inJ) : 0} />
        </>
      ) : (
        <Cutout name="highfive" x={540} y={1690} anchor="feet" scale={0.62} sx={hx} sy={hy} />
      )}
      {/* the two sets of things */}
      {!snap ? things.map((o, i) => {
        const p = pop(f, o.t, 9, 230), bob = Math.sin(f * 0.2 + i * 1.3) * 9 * (1 - join);
        return p <= 0 ? null : <React.Fragment key={i}>{o.el({ x: mix(o.x, C[0], join), y: mix(o.y, C[1], join) + bob, s: Math.min(1.08, p) * (1 - 0.45 * join), r: join * (i % 2 ? 200 : -200) + Math.sin(f * 0.13 + i) * 5 })}</React.Fragment>;
      }) : null}
      {/* one finished result */}
      {snap ? (
        <>
          <Cutout name="laptop" x={540} y={mix(900, 568, pop(f, CUE.snap9, 10, 200))} anchor="screen" scale={0.36 * Math.min(1.1, pop(f, CUE.snap9, 9, 240))} rot={mix(-14, 0, ramp(f, CUE.snap9, CUE.snap9 + 6))} />
          {[[300, 470, 80], [790, 520, 100], [240, 690, 60], [845, 700, 56]].map(([x, y, s], i) => <Sparkle key={i} x={x} y={y} size={s} tone="blue" s={pop(f, CUE.snap9 + 1 + i, 8, 260)} r={f * 4} />)}
          <Burst x={540} y={800} size={260} n={5} spread={130} tone="ink" grow={ramp(f, CUE.snap9, CUE.snap9 + 4)} />
        </>
      ) : null}
      {/* the floor hides where the storyboard figures end */}
      {!snap ? <div style={{ position: "absolute", left: 0, top: 1650, width: W, height: 300, background: INK }} /> : <div style={{ position: "absolute", left: 0, top: 1690, width: W, height: 300, background: INK }} />}
      <Flash a={f === CUE.snap9 ? 0.9 : f === CUE.snap9 + 1 ? 0.4 : 0} tone="blue" />
    </>
  );
};
