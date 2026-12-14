import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { S, TL } from "./data";
import { Cap } from "./components/Type";
import { Dust, winMask } from "./components/Stage";
import { Ending, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8 } from "./Scenes";
import { BG, LIME_RGB, PY, fontCss, hit, ramp } from "./theme";

const MASK = winMask();

/** AI REDESIGN — eight scenes on black, told by a narrator; every caption word and every cue follows his voice. */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  const s3 = S(3), s8 = S(8);
  const white = 0.55 * hit(g, s3.from, 7);                                                        // the hard cut to Waymo
  const light = g < s8.from ? ramp(g, s8.from - 12, s8.from) : hit(g, s8.from, 14);              // S07 → S08 through the light
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Scene1 g={g} />
      <Scene2 g={g} />
      <Scene3 g={g} />
      <Scene4 g={g} />
      <Scene5 g={g} />
      <Scene6 g={g} />
      <Scene7 g={g} />
      <Scene8 g={g} />
      {g < s8.to - 10 ? <Dust t={g} amount={0.6} n={20} /> : null}
      {white > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: MASK, maskImage: MASK, background: "#fff", opacity: white }} /> : null}
      {light > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: MASK, maskImage: MASK, background: `radial-gradient(ellipse 90% 60% at 50% ${PY}px, rgba(255,255,240,1) 0%, rgba(${LIME_RGB},0.85) 55%, rgba(${LIME_RGB},0.3) 100%)`, opacity: Math.min(1, light) }} /> : null}
      {TL.scenes.flatMap((s) => s.caps.map((b, i) => (b.own ? null : <Cap key={`${s.n}-${i}`} n={s.n} i={i} b={b} g={g} />)))}
      <Ending g={g} />
    </AbsoluteFill>
  );
};
