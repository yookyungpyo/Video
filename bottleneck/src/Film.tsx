import React from "react";
import { AbsoluteFill, getInputProps, useCurrentFrame } from "remotion";
import { Effects, Type } from "./Overlay";
import { World } from "./world/World";
import { T, camSpeed, rewinding } from "./world/script";
import { BG, H, W, fontCss, hit } from "./theme";

/** BOTTLENECK — a company as one production line. A real 3D line (Three.js) is the world of the film: six gates, a
 *  belt, boxes; the storyboard's pictures hang over it as monitors, one per process. Time is counted in thirtieths
 *  of a second (g) and the film runs at 60 fps, so every motion is computed at half steps.
 *  Rendered with --props='{"only":"type"}' the film shows its type alone, on black (scripts/check_safe.py uses that). */
export const Film: React.FC = () => {
  const g = useCurrentFrame() / 2, only = (getInputProps() as { only?: string }).only === "type";
  const split = 9 * hit(g, T.stop, 7) + 12 * hit(g, T.shock, 12) + 9 * hit(g, T.fix, 9) + 7 * rewinding(g);      // the colours come apart on a hit
  const blur = Math.min(12, Math.max(0, camSpeed(g) - 0.45) * 5), jolt = rewinding(g) * 14 * Math.sin(g * 9.7);
  return (
    <AbsoluteFill style={{ background: only ? "#000" : BG, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="split" x="-3%" y="-3%" width="106%" height="106%" colorInterpolationFilters="sRGB">
          <feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r" />
          <feOffset in="r" dx={split} dy={0} result="r2" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="gg" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b" />
          <feOffset in="b" dx={-split} dy={0} result="b2" />
          <feBlend in="r2" in2="gg" mode="screen" result="rg" />
          <feBlend in="rg" in2="b2" mode="screen" />
        </filter>
      </svg>
      {only ? null : <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, filter: split > 0.4 ? "url(#split)" : undefined, transform: jolt ? `translateX(${jolt}px)` : undefined }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
          <World g={g} />
        </div>
        <Effects g={g} />
      </div>}
      <Type g={g} only={only} />
    </AbsoluteFill>
  );
};
