import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { S } from "./data";
import { Caption } from "./components/Type";
import { windowMask } from "./components/Stage";
import { Scene1, Scene2, Scene3, Scene4, Scene5 } from "./Scenes";
import { CANVAS, LIME_RGB, SAFE, WIN, easeInOut, fontCss, hit, mix, ramp } from "./theme";

/** AI 시대, 영업의 가치 — five scenes on one warm white stage, cut and moved on the beat (120 BPM, 15 frames a beat). */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  const a = S(2).from, d = S(4).cues.drop, sales = S(4).cues.sales, e = S(5);
  const through = g < a ? ramp(g, a - 5, a) * 0.92 : 0.92 * (1 - ramp(g, a, a + 8));           // S01 → S02: through the light
  const drop = hit(g, d, 6) * 0.85 + hit(g, sales, 5) * 0.4;                                    // the beat drop
  const sp = ramp(g, e.cues.spread, e.cues.spread + 50, easeInOut);                              // lime light over the whole screen
  const win = windowMask(WIN), all = windowMask({ top: SAFE.top, bottom: SAFE.bottom });
  return (
    <AbsoluteFill style={{ background: CANVAS, overflow: "hidden" }}>
      <style>{fontCss}</style>
      {/* lime light grows in from the edges of the screen, behind the picture: the middle stays warm white */}
      {sp > 0.003 ? <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse ${mix(1500, 640, sp)}px ${mix(2200, 830, sp)}px at 50% 46%, rgba(${LIME_RGB},0) 0%, rgba(${LIME_RGB},0) 66%, rgba(226,246,70,${0.5 * sp}) 85%, rgba(${LIME_RGB},${0.95 * sp}) 100%)` }} /> : null}
      {[0, 8, 16].map((dly) => { const t = e.cues.final + dly, u = ramp(g, t, t + 34); return u > 0 && u < 1 ? <div key={dly} style={{ position: "absolute", left: 540 - 1500 * u, top: 880 - 1500 * u, width: 3000 * u, height: 3000 * u, borderRadius: "50%", border: `${mix(40, 8, u)}px solid rgba(${LIME_RGB},${0.55 * (1 - u)})`, boxSizing: "border-box", filter: "blur(16px)" }} /> : null; })}
      <Scene1 g={g} />
      <Scene2 g={g} />
      <Scene3 g={g} />
      <Scene4 g={g} />
      <Scene5 g={g} />
      {through > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: win, maskImage: win, background: "radial-gradient(ellipse 70% 30% at 50% 47%, rgba(253,255,220,1) 0%, rgba(240,252,120,0.95) 45%, rgba(232,248,90,0) 100%)", opacity: through }} /> : null}
      {drop > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: all, maskImage: all, background: "radial-gradient(ellipse 80% 40% at 50% 62%, rgba(255,255,235,1) 0%, rgba(240,252,120,0.9) 55%, rgba(232,248,90,0) 100%)", opacity: drop }} /> : null}
      <Caption n={1} g={g} />
      <Caption n={2} g={g} />
      <Caption n={3} g={g} y={1446} />
      <Caption n={5} g={g} hold lh={92} y={1404} />
    </AbsoluteFill>
  );
};
