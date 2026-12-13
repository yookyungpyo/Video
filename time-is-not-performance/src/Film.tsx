import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { S, TL } from "./data";
import { Cap } from "./components/Type";
import { Deco, Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8, Scene9 } from "./Scenes";
import { BG, H, LIME, SAFE, W, easeExpo, easeIn, easeInOut, easeOut, fontCss, hit, mix, ramp } from "./theme";

const BAND = `linear-gradient(to bottom, transparent ${SAFE.top - 4}px, #000 ${SAFE.top + 10}px, #000 ${SAFE.bottom - 12}px, transparent ${SAFE.bottom + 2}px)`;

/** 시간은 성과가 아니다 — nine pictures as moving cards on warm white; the end turns to lime on black. */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  const s3 = S(3), s8 = S(8), s9 = S(9);
  // the dark comes up from below: first under the caption, then slowly over everything
  const tide = g < s9.from ? H + 300 : mix(mix(H + 300, 1190, ramp(g, s9.cues.tide, s9.cues.tide + 14, easeOut)), -320, ramp(g, s9.cues.tide + 14, s9.cues.night, easeInOut));
  const wipe = g < s8.to ? ramp(g, s8.to - 8, s8.to, easeIn) : 1 - ramp(g, s8.to, s8.to + 9, easeOut);        // S08 → S09 through lime
  const flash = 0.4 * hit(g, s3.cues.shock, 6);
  const thud = 14 * hit(g, s9.cues.last, 10) * Math.cos((g - s9.cues.last) * 1.9);                        // the last line lands
  const shockKey = { transform: `scale(${1 + 0.45 * hit(g, s3.cues.shock, 10)})`, transformOrigin: "50% 60%" };
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Deco g={g} opacity={1 - ramp(g, s9.from, s9.from + 20)} />
      {tide < H ? <div style={{ position: "absolute", left: 0, top: tide, width: W, height: H + 700, background: "linear-gradient(to bottom, rgba(11,11,12,0) 0px, rgba(11,11,12,1) 110px)" }} /> : null}
      {/* everything that is picture or graphic stays inside the safe area, also while it flies in or out */}
      <div style={{ position: "absolute", inset: 0, WebkitMaskImage: BAND, maskImage: BAND, transform: `translateY(${thud}px)` }}>
      <Scene1 g={g} />
      <Scene2 g={g} />
      <Scene3 g={g} />
      <Scene4 g={g} />
      <Scene5 g={g} />
      <Scene6 g={g} />
      <Scene7 g={g} />
      <Scene8 g={g} />
      <Scene9 g={g} />
      {wipe > 0.002 ? <div style={{ position: "absolute", left: 0, top: SAFE.top, width: W, height: SAFE.bottom - SAFE.top, background: LIME, transformOrigin: "50% 50%", transform: `scaleY(${wipe})` }} /> : null}
      {flash > 0.004 ? <div style={{ position: "absolute", left: 0, top: SAFE.top, width: W, height: SAFE.bottom - SAFE.top, background: "#fff", opacity: flash }} /> : null}
      </div>
      {TL.scenes.flatMap((s) => s.caps.filter((b) => !b.own).map((b, i) => <Cap key={`${s.n}-${i}`} b={b} g={g} keyStyle={s.n === 3 ? shockKey : undefined} />))}
    </AbsoluteFill>
  );
};
