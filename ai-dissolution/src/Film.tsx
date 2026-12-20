import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { TL } from "./data";
import { Cap } from "./components/Type";
import { Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8 } from "./Scenes";
import { BG, CAP_Y, fontCss, ramp } from "./theme";

/** AI가 사라지는 시대 — a salt crystal goes into water. Eight pictures as one event: it appears, falls, breaks the
 *  surface, comes apart, spreads, and is gone — and the water is as clear as before. Told by a narrator; every word
 *  comes up when he says it. Out of black at the start; the last 0.8 s fade to black. */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Scene1 g={g} /><Scene2 g={g} /><Scene3 g={g} /><Scene4 g={g} /><Scene5 g={g} /><Scene6 g={g} /><Scene7 g={g} /><Scene8 g={g} />
      {TL.scenes.flatMap((s) => s.caps.map((b, i) => (b.own ? null : <Cap key={`${s.n}-${i}`} n={s.n} i={i} b={b} g={g} yc={CAP_Y} />)))}
      <AbsoluteFill style={{ background: "#000", opacity: ramp(g, TL.fade, TL.totalFrames - 1) }} />
    </AbsoluteFill>
  );
};
