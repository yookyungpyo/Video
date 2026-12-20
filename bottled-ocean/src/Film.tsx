import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { S, TL } from "./data";
import { Cap } from "./components/Type";
import { Flash, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8, Sweep, capY } from "./Scenes";
import { BG, FOAM_RGB, GOLD_RGB, fontCss } from "./theme";

/** 가능성을 가두지 마라 — the sea in a bottle. Eight pictures on deep navy, told by a narrator; every word and every
 *  cue follows his voice. Shut in and dark until the bottle breaks (frame 675), wide and bright after it; the last
 *  question stands in the middle of the screen. Never black, never empty. */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Scene1 g={g} /><Scene2 g={g} /><Scene3 g={g} /><Scene4 g={g} /><Scene5 g={g} /><Scene6 g={g} /><Scene7 g={g} /><Scene8 g={g} />
      <Flash g={g} at={S(6).from} len={12} colour={FOAM_RGB} amount={0.7} /><Sweep g={g} at={S(7).from} colour={GOLD_RGB} />
      {TL.scenes.flatMap((s) => s.caps.map((b, i) => (b.own ? null : <Cap key={`${s.n}-${i}`} n={s.n} i={i} b={b} g={g} yc={capY(g)} />)))}
    </AbsoluteFill>
  );
};
