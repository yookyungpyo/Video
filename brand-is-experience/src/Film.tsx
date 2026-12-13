import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { S } from "./data";
import { Caption } from "./components/Type";
import { SAFE_MASK } from "./components/Stage";
import { Scene1, Scene10, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8, Scene9 } from "./Scenes";
import { BG, LIME_RGB, PY, TX, fontCss, hit, ramp } from "./theme";

/** Brand is Experience — ten scenes on charcoal black, cut and moved on the beat (120 BPM, 15 frames a beat). */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  const s6 = S(6), s7 = S(7), s8 = S(8), s10 = S(10);
  const warm = ramp(g, s6.from - 8, s6.from + 10) * (1 - ramp(g, s6.to - 8, s6.to + 6));          // the light turns warm for S06
  const band = 1 - ramp(g, s7.from - 4, s7.from + 4) * (1 - ramp(g, s8.cues.flash, s8.cues.flash + 8)) - ramp(g, s10.from - 6, s10.from + 6);
  const flash = (at: number, len: number, a: number) => hit(g, at, len) * a;
  const white = flash(S(5).from, 7, 0.5);                                                         // the lamps flare into S05
  const lime = flash(S(2).from, 7, 0.35) + flash(S(9).from, 9, 0.5) + flash(s10.from, 10, 0.4);   // through the lime light
  const leak = ramp(g, s6.from - 9, s6.from + 9);                                                 // a warm leak sweeps over the cut
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <style>{fontCss}</style>
      {/* the lit zone behind the picture: the picture's own backdrop goes on into the charcoal */}
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 980px 560px at 50% ${PY}px, rgba(52,62,78,${0.55 * Math.max(0, band)}) 0%, rgba(34,41,54,${0.3 * Math.max(0, band)}) 55%, rgba(17,19,24,0) 100%)` }} />
      {warm > 0.003 ? <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 1100px 1000px at 50% 46%, rgb(96,92,44) 0%, rgb(54,52,30) 45%, rgb(26,25,18) 100%)", opacity: warm }} /> : null}
      <Scene1 g={g} />
      <Scene2 g={g} />
      <Scene3 g={g} />
      <Scene4 g={g} />
      <Scene5 g={g} />
      <Scene6 g={g} />
      <Scene7 g={g} />
      <Scene8 g={g} />
      <Scene9 g={g} />
      <Scene10 g={g} />
      {leak > 0 && leak < 1 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: SAFE_MASK, maskImage: SAFE_MASK, background: `linear-gradient(100deg, rgba(255,236,190,0) ${leak * 150 - 60}%, rgba(255,236,190,0.75) ${leak * 150 - 25}%, rgba(255,246,220,0) ${leak * 150}%)`, mixBlendMode: "screen" }} /> : null}
      {white > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: SAFE_MASK, maskImage: SAFE_MASK, background: `radial-gradient(ellipse 80% 34% at 50% ${PY}px, rgba(255,252,240,1) 0%, rgba(255,252,240,0) 100%)`, opacity: white }} /> : null}
      {lime > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: SAFE_MASK, maskImage: SAFE_MASK, background: `radial-gradient(ellipse 80% 34% at 50% ${PY}px, rgba(246,255,190,1) 0%, rgba(${LIME_RGB},0.7) 40%, rgba(${LIME_RGB},0) 100%)`, opacity: Math.min(1, lime), mixBlendMode: "screen" }} /> : null}
      <Caption n={1} g={g} y={1262} lh={104} weight={800} />
      {[2, 3, 4].map((n) => <Caption key={n} n={n} g={g} />)}
      <Caption n={5} g={g} y={1352} />
      <Caption n={6} g={g} y={1262} />
      <Caption n={8} g={g} y={1262} />
      <Caption n={9} g={g} y={1262} />
      <Caption n={10} g={g} y={868} lh={72} cx={TX} hold />
    </AbsoluteFill>
  );
};
