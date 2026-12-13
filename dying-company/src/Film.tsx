import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { S, TL, warp } from "./data";
import { Caption } from "./components/Type";
import { Cracks } from "./components/Cracks";
import { Dust, winMask } from "./components/Stage";
import { Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, WIN7 } from "./Scenes";
import { BG, LIME_RGB, PY, WIN, easeExpo, fontCss, hit, ramp, rgbMix } from "./theme";

/** 이런 회사는 망한다 — seven scenes; the cracks on the screen add up from scene to scene and never heal. */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  const s1 = S(1), s5 = S(5), s6 = S(6), s7 = S(7);
  const last = g >= s7.from;
  const lime = 0.6 * hit(g, s1.to, 9) + 0.6 * hit(g, S(4).to, 10);                               // through the lit door, through the chart
  const white = 0.22 * hit(g, s1.cues.slam, 5) + 0.18 * hit(g, TL.freeze[0], 4) + (g < s7.from ? 0.55 * ramp(g, s7.from - 4, s7.from - 1, easeExpo) : 0);
  const edge = 0.3 + 0.35 * ramp(g, 0, s6.to);                                                   // the dark closes in
  const slam = 1 + 1.4 * (1 - ramp(g, s1.cues.slam, s1.cues.slam + 7, easeExpo));
  const cold = ramp(g, s5.cues.cold, s5.to - 8);
  const end = 1 - ramp(g, s7.cues.out, s7.to - 2);
  const m = winMask(last ? WIN7 : WIN);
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
      {!last ? <Dust t={warp(g)} amount={0.55 + 0.45 * ramp(g, 0, s6.to)} /> : null}
      {!last ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: m, maskImage: m, background: `radial-gradient(ellipse 760px 640px at 50% ${PY}px, rgba(0,0,0,0) 45%, rgba(0,0,0,${edge}) 100%)` }} /> : null}
      {lime > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: m, maskImage: m, background: `radial-gradient(ellipse 80% 40% at 50% ${PY}px, rgba(246,255,190,1) 0%, rgba(${LIME_RGB},0.75) 45%, rgba(${LIME_RGB},0) 100%)`, opacity: Math.min(1, lime), mixBlendMode: "screen" }} /> : null}
      {white > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: m, maskImage: m, background: "#fff", opacity: Math.min(1, white) }} /> : null}
      <Cracks g={g} opacity={last ? (0.42 - 0.2 * ramp(g, s7.caption[0].at - 10, s7.caption[1].at + 20)) * end : 1} />
      {/* the last sentence stands in the middle of the screen: the picture goes dark behind it */}
      {last ? <div style={{ position: "absolute", left: 0, right: 0, top: 700, height: 520, background: "linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.62) 30%, rgba(0,0,0,0.62) 70%, rgba(0,0,0,0) 100%)", opacity: ramp(g, s7.caption[0].at - 8, s7.caption[0].at + 10) * end }} /> : null}
      <Caption n={1} g={g} keyStyle={{ transform: `scale(${slam})`, transformOrigin: "50% 58%", textShadow: `0 0 ${46 * hit(g, s1.cues.slam, 26)}px rgba(${LIME_RGB},0.9), 0 3px 18px rgba(0,0,0,0.85)` }} />
      {[2, 3, 4, 6].map((n) => <Caption key={n} n={n} g={g} />)}
      <Caption n={5} g={g} keyStyle={{ color: rgbMix([204, 255, 0], [70, 73, 78], cold), textShadow: `0 0 ${26 * (1 - cold)}px rgba(${LIME_RGB},${0.6 * (1 - cold)}), 0 3px 18px rgba(0,0,0,0.85)` }} />
      <Caption n={7} g={g} yc={960} cx={513} lh={124} out={[s7.cues.out, s7.to - 2]} keyStyle={{ textShadow: `0 0 28px rgba(${LIME_RGB},0.55), 0 3px 18px rgba(0,0,0,0.85)` }} />
    </AbsoluteFill>
  );
};
