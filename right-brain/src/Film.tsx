import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { S, TL } from "./data";
import { Air } from "./components/Stage";
import { Cap } from "./components/Type";
import { Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8, Scene9, Wipe } from "./Scenes";
import { BG, fontCss, ramp } from "./theme";

/** where a caption block stands: lower when large type or labels stand between it and the picture */
const capY = (n: number, i: number) => (n === 2 ? 1372 : n === 6 ? 1392 : n === 7 ? 1452 : n === 8 && i > 0 ? 1502 : 1340);

/** AI 시대, 인간의 경쟁력은 우뇌다 — nine pictures on warm white, told by a narrator; every word and every cue follows his voice. */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  const s7 = S(7), s8 = S(8), s9 = S(9);
  const cuts = [S(2).from, S(3).from, S(4).from, S(5).from, S(6).from, s7.from, s7.caps[1].from, s7.caps[2].from, s8.caps[1].from, s9.from];
  const white = ramp(g, s9.caps[1].from, s9.caps[1].from + 40);
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <AbsoluteFill style={{ background: "#FFFFFF", opacity: white }} />
      <Scene1 g={g} /><Scene2 g={g} /><Scene3 g={g} /><Scene4 g={g} /><Scene5 g={g} /><Scene6 g={g} /><Scene7 g={g} /><Scene8 g={g} /><Scene9 g={g} />
      <Air t={g} amount={0.5} />
      {cuts.map((at, i) => <Wipe key={at} g={g} at={at} dir={i % 2 ? -1 : 1} />)}
      {TL.scenes.flatMap((s) => s.caps.map((b, i) => (b.own ? null : <Cap key={`${s.n}-${i}`} n={s.n} i={i} b={b} g={g} yc={capY(s.n, i)} />)))}
      <AbsoluteFill style={{ background: BG, opacity: 1 - ramp(g, 0, 8) }} />
    </AbsoluteFill>
  );
};
