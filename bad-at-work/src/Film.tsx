import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { S } from "./data";
import { Dust, winMask } from "./components/Stage";
import { Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8 } from "./Scenes";
import { BG, H, RED, W, WIN, easeInOut, fontCss, hit, mix, ramp } from "./theme";

const MASK = winMask();
/** 일 못하는 사람들의 특징 5가지 — eight pictures on black and red. Every cut is made differently. */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  const s2 = S(2), s3 = S(3), s5 = S(5), s6 = S(6), s7 = S(7), s8 = S(8);
  const slash = ramp(g, s2.from - 6, s2.from + 7, easeInOut);                 // 1 → 2: a red slash
  const snap = hit(g, s3.from, 8);                                            // 2 → 3: out of the freeze with a white snap
  const zoom = ramp(g, s5.from - 5, s5.from) - ramp(g, s5.from, s5.from + 6); // 4 → 5: through the dark
  const dropIn = hit(g, s6.from, 9);                                          // 5 → 6: the collapse lands in red
  const black = g >= s7.from - 0 && g < s7.from + 4 ? 1 : g >= s8.from && g < s8.cues.result ? 1 : 0; // 6 → 7, 7 → 8: black
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Scene1 g={g} /><Scene2 g={g} /><Scene3 g={g} /><Scene4 g={g} /><Scene5 g={g} /><Scene6 g={g} /><Scene7 g={g} /><Scene8 g={g} />
      {g < s7.from ? <Dust t={g} amount={0.5} n={18} /> : null}
      {slash > 0 && slash < 1 ? <div style={{ position: "absolute", left: 0, top: WIN[0], width: W, height: WIN[1] - WIN[0], overflow: "hidden" }}><div style={{ position: "absolute", left: mix(-2300, 1200, slash), top: -200, width: 2100, height: 1400, background: RED, transform: "skewX(-32deg)" }} /></div> : null}
      {snap > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: MASK, maskImage: MASK, background: "#fff", opacity: 0.7 * snap }} /> : null}
      {zoom > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: MASK, maskImage: MASK, background: "#000", opacity: zoom }} /> : null}
      {dropIn > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: MASK, maskImage: MASK, background: RED, opacity: 0.75 * dropIn }} /> : null}
      {black ? <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: BG }} /> : null}
    </AbsoluteFill>
  );
};
