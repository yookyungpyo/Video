import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { PaperTexture } from "./components/PaperTexture";
import { TravelingBlueLine } from "./components/TravelingBlueLine";
import { captions } from "./components/KineticText";
import { BG } from "./design/colors";
import { H, W } from "./design/layout";
import { fontCss } from "./design/typography";
import { Captions } from "./scenes/Captions";
import { Scene01Mattress } from "./scenes/Scene01Mattress";
import { Scene02Morning } from "./scenes/Scene02Morning";
import { Scene03Shoes } from "./scenes/Scene03Shoes";
import { Scene04Running } from "./scenes/Scene04Running";
import { Scene05Camera } from "./scenes/Scene05Camera";
import { Scene06Memory } from "./scenes/Scene06Memory";
import { Scene07Difference } from "./scenes/Scene07Difference";
import { Scene08Connection } from "./scenes/Scene08Connection";
import { cameraAt } from "./utils/timeline";

export const MarketingFilm: React.FC<{ sound?: boolean; type?: boolean; bg?: string }> = ({ sound = true, type = true, bg = BG }) => {
  const f = useCurrentFrame();
  captions.on = type;
  return (
    <AbsoluteFill style={{ background: bg }}>
      <style>{fontCss}</style>
      {sound ? <Audio src={staticFile("audio/soundtrack.m4a")} /> : null}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <g transform={cameraAt(f).transform}>
          <Scene01Mattress f={f} />
          <Scene02Morning f={f} />
          <Scene03Shoes f={f} />
          <Scene04Running f={f} />
          <Scene05Camera f={f} />
          <Scene06Memory f={f} />
          <Scene07Difference f={f} />
          <Scene08Connection f={f} />
          <TravelingBlueLine f={f} />
        </g>
        {/* Reels: the top 350 px stay empty, whatever the camera does */}
        <rect x={0} y={0} width={W} height={350} fill={bg} />
        <Captions f={f} />
      </svg>
      <PaperTexture />
    </AbsoluteFill>
  );
};
