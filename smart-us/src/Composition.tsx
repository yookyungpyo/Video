import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { captions } from "./components/KineticText";
import { PAPER } from "./config/colors";
import { H, W } from "./config/timing";
import { fontCss } from "./config/typography";
import { Scene01 } from "./scenes/Scene01";
import { Scene02 } from "./scenes/Scene02";
import { Scene03 } from "./scenes/Scene03";
import { Scene04 } from "./scenes/Scene04";
import { Scene05, RING5 } from "./scenes/Scene05";
import { Scene06, Scene06Plane } from "./scenes/Scene06";
import { Scene07 } from "./scenes/Scene07";
import { Scene08 } from "./scenes/Scene08";
import { Scene09, Scene09Hands } from "./scenes/Scene09";
import { Scene10, Scene10Back } from "./scenes/Scene10";
import { BLUE } from "./config/colors";
import { inExpo, seg } from "./config/motion";

export const Film: React.FC<{ sound?: boolean; type?: boolean; bg?: string }> = ({ sound = true, type = true, bg = PAPER }) => {
  const f = useCurrentFrame();
  captions.on = type;
  const ring = RING5[2] + 2400 * inExpo(seg(f, 276, 290));
  return (
    <AbsoluteFill style={{ background: bg }}>
      <style>{fontCss}</style>
      {sound ? <Audio src={staticFile("sfx/mix.m4a")} /> : null}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        {/* Reels: nothing but background in the top 350 px — everything else is cut off there */}
        <defs><clipPath id="below"><rect x={0} y={350} width={W} height={H - 350} /></clipPath></defs>
        <Scene10Back f={f} />
        <g clipPath="url(#below)">
        <Scene01 f={f} />
        <Scene02 f={f} />
        <Scene03 f={f} />
        <Scene04 f={f} />
        <Scene05 f={f} />
        {/* 05 → 06: a blue ring opens from his lens; the next scene is inside it */}
        <defs><clipPath id="ring56"><circle cx={RING5[0]} cy={RING5[1]} r={ring} /></clipPath></defs>
        <g clipPath={f < 290 ? "url(#ring56)" : undefined}>{f < 290 && f >= 277 ? <rect x={0} y={0} width={W} height={H} fill={bg} /> : null}<Scene06 f={f} /></g>
        {f >= 275 && f < 290 ? <circle cx={RING5[0]} cy={RING5[1]} r={ring} fill="none" stroke={BLUE} strokeWidth={22 + ring * 0.03} /> : null}
        <Scene07 f={f} />
        <Scene08 f={f} />
        <Scene09 f={f} />
        </g>
        {/* full-frame pictures: the plane that covers the lens, the hands, the last scene */}
        <Scene06Plane f={f} />
        <Scene09Hands f={f} />
        <Scene10 f={f} />
      </svg>
    </AbsoluteFill>
  );
};
