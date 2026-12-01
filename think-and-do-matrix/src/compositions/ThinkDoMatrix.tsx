import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Captions, Hook } from "../components/Captions";
import { Flow } from "../components/Flow";
import { Matrix } from "../components/Matrix";
import { Acters } from "../quadrants/Acters";
import { Doers } from "../quadrants/Doers";
import { Thinkers } from "../quadrants/Thinkers";
import { Watchers } from "../quadrants/Watchers";
import { dockAt, matrixTransform } from "../config/layout";
import { StageCard } from "../stage/StageCard";
import { BLACK, H, W, fontCss } from "../theme";

const Fonts: React.FC = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const done = () => continueRender(h);
    const fonts = (document as any).fonts;
    Promise.all([700, 800].map((w) => fonts.load(`${w} 40px "Pretendard"`, "가A?%"))).then(() => fonts.ready).then(done).catch(done);
  }, [h]);
  return <style dangerouslySetInnerHTML={{ __html: fontCss }} />;
};

// Layers, bottom to top:
//   the matrix group   Matrix (static — card, axes, dividers, axis labels: no props, no frame), the four quadrant
//                      components (each clipped to its own cell) and Flow (light along the lines). The group is
//                      moved and scaled as ONE piece: centred for hook and ending, docked in the upper half while
//                      the types are explained. Inside the group nothing ever changes place.
//   StageCard          the lower half while docked: a pictogram acts out the type
//   Hook / Captions    words above and below
export const ThinkDoMatrix: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: matrixTransform(dockAt(g)) }}>
        <Matrix />
        <Acters g={g} />
        <Doers g={g} />
        <Watchers g={g} />
        <Thinkers g={g} />
        <Flow g={g} />
      </div>
      <StageCard g={g} />
      <Hook g={g} />
      <Captions g={g} />
      <Audio src={staticFile("audio/track.mp4")} />
    </AbsoluteFill>
  );
};
