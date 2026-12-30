import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { captions } from "./components/KineticText";
import { WHITE } from "./config/colors";
import { H, W } from "./config/timeline";
import { fontCss } from "./config/typography";
import { Scene01 } from "./scenes/Scene01";
import { Scene02 } from "./scenes/Scene02";
import { Scene03 } from "./scenes/Scene03";
import { Scene04 } from "./scenes/Scene04";
import { Scene05 } from "./scenes/Scene05";
import { Scene06 } from "./scenes/Scene06";
import { Scene07 } from "./scenes/Scene07";
import { Scene08 } from "./scenes/Scene08";
import { Scene09 } from "./scenes/Scene09";
import { Scene10 } from "./scenes/Scene10";

export const Film: React.FC<{ sound?: boolean; captions?: boolean; bg?: string }> = ({ sound = true, captions: show = true, bg = WHITE }) => {
  const f = useCurrentFrame();
  captions.on = show;
  return (
    <AbsoluteFill style={{ background: bg }}>
      <style>{fontCss}</style>
      {sound ? <Audio src={staticFile("audio/sfx.m4a")} /> : null}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <Scene01 f={f} />
        <Scene02 f={f} />
        <Scene03 f={f} />
        <Scene05 f={f} />
        <Scene06 f={f} />
        <Scene07 f={f} />
        <Scene08 f={f} />
        <Scene09 f={f} />
        <Scene10 f={f} />
        <Scene04 f={f} />
        {/* Reels: the top 350 px stay empty, whatever the camera does */}
        <rect x={0} y={0} width={W} height={350} fill={bg} />
      </svg>
    </AbsoluteFill>
  );
};
