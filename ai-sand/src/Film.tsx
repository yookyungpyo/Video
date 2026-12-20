import React from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { S, TL } from "./data";
import { Cap } from "./components/Type";
import { Shots } from "./Shots";
import { BG, BG_RGB, CAP_Y, H, W, fontCss, ramp } from "./theme";

/** 우리가 지금 사용하고 있는 AI — a beach, its sand, one grain. The film is one camera move through scales: down from
 *  the horizon into the sand, to one grain, out to the whole beach, and in again until a single crystal fills the
 *  screen. Told by a narrator; every word comes up when he says it.
 *  Rendered with --props='{"only":"type"}' the film shows its type alone, on black (scripts/check_safe.py uses that). */
export const Film: React.FC = () => {
  const g = useCurrentFrame(), only = (getInputProps() as { only?: string }).only === "type";
  const low = !(g >= S(5).from - 4 && g < S(5).to) && g < S(12).caps[1].from;      // captions on the lower part of the picture
  return (
    <AbsoluteFill style={{ background: only ? "#000" : BG, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, visibility: only ? "hidden" : "visible" }}>
        <Shots g={g} />
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, zIndex: 90, opacity: low ? 1 : 0, background: `linear-gradient(to bottom, rgba(${BG_RGB},0) 54%, rgba(${BG_RGB},0.4) 67%, rgba(${BG_RGB},0.52) 82%, rgba(${BG_RGB},0.2) 100%)` }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, zIndex: 91, background: `radial-gradient(ellipse 78% 62% at 50% 50%, rgba(${BG_RGB},0) 62%, rgba(${BG_RGB},0.42) 100%)` }} />
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, zIndex: 92, opacity: 0.075, mixBlendMode: "overlay" }}>
          <filter id="film"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={1} seed={g % 97} /><feColorMatrix type="saturate" values="0" /></filter>
          <rect width={W} height={H} filter="url(#film)" />
        </svg>
      </div>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, zIndex: 95 }}>
        {TL.scenes.flatMap((s) => s.caps.map((b, i) => (b.own ? null : <Cap key={`${s.n}-${i}`} n={s.n} i={i} b={b} g={g} yc={CAP_Y} />)))}
      </div>
      {only ? <OwnType g={g} /> : null}
      <AbsoluteFill style={{ background: "#000", zIndex: 99, opacity: ramp(g, TL.fade, TL.totalFrames - 1) }} />
    </AbsoluteFill>
  );
};

/** the type the scenes draw themselves (scene 5, scene 12), at the places they draw it — for the type-only pass */
const OwnType: React.FC<{ g: number }> = ({ g }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, zIndex: 96 }}>
    <Cap n={5} i={0} b={S(5).caps[0]} g={g} yc={900} />
    {g < S(12).caps[1].from ? <Cap n={12} i={0} b={S(12).caps[0]} g={g} yc={1372} /> : null}
    <Cap n={12} i={1} b={S(12).caps[1]} g={g} yc={1096} />
  </div>
);
