import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Captions, Hook } from "../components/Captions";
import { Flow } from "../components/Flow";
import { Matrix } from "../components/Matrix";
import { Acters } from "../quadrants/Acters";
import { Doers } from "../quadrants/Doers";
import { Thinkers } from "../quadrants/Thinkers";
import { Watchers } from "../quadrants/Watchers";
import { BLACK, fontCss } from "../theme";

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
//   Matrix      static — card, axes, dividers, axis labels. No props, no frame.
//   quadrants   one component each; every effect is clipped to its own cell
//   Flow        light along the lines (hook, ending)
//   Hook / Captions   words above and below the matrix
export const ThinkDoMatrix: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      <Matrix />
      <Acters g={g} />
      <Doers g={g} />
      <Watchers g={g} />
      <Thinkers g={g} />
      <Flow g={g} />
      <Hook g={g} />
      <Captions g={g} />
      <Audio src={staticFile("audio/track.mp4")} />
    </AbsoluteFill>
  );
};
