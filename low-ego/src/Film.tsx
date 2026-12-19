import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { S, TL } from "./data";
import { Air } from "./components/Stage";
import { Cap } from "./components/Type";
import { Flash, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8, Sweep, Wipe } from "./Scenes";
import { BG, CAP_C, LIME_RGB, fontCss } from "./theme";

/** LOW EGO — HIGH GROWTH: eight pictures on white, told by a narrator; every word and every cue follows his voice.
 *  The cuts take turns: a lime band, a cut on the crown itself, a sweep of light, a lime flash. Never black, never empty. */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Air t={g} amount={0.45} />
      <Scene1 g={g} /><Scene2 g={g} /><Scene3 g={g} /><Scene4 g={g} /><Scene5 g={g} /><Scene6 g={g} /><Scene7 g={g} /><Scene8 g={g} />
      <Wipe g={g} at={S(2).from} /><Flash g={g} at={S(3).from} y={470} /><Sweep g={g} at={S(4).from} /><Wipe g={g} at={S(5).from} dir={-1} />
      <Flash g={g} at={S(6).from} colour={LIME_RGB} y={760} /><Sweep g={g} at={S(7).from} /><Wipe g={g} at={S(8).from} />
      {TL.scenes.flatMap((s) => s.caps.map((b, i) => (b.own ? null : <Cap key={`${s.n}-${i}`} n={s.n} i={i} b={b} g={g} yc={CAP_C} />)))}
    </AbsoluteFill>
  );
};
