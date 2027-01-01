import React from "react";
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from "remotion";
import { FONT, INK, IVORY, RED } from "./config";
import { Scene01 } from "./scenes/Scene01Thought";
import { Scene02 } from "./scenes/Scene02Ripple";
import { Scene03 } from "./scenes/Scene03Decision";
import { Scene04 } from "./scenes/Scene04Movement";
import { Scene05 } from "./scenes/Scene05Choice";
import { Scene06 } from "./scenes/Scene06Scale";
import { Scene07 } from "./scenes/Scene07Bridge";
import { Scene09 } from "./scenes/Scene09Weight";
import { Subtitles } from "./Subtitles";

export const LeadershipReel: React.FC<{ sound?: boolean; text?: boolean; cover?: boolean }> = ({ sound = true, text = true, cover = false }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: IVORY, overflow: "hidden" }}>
      {sound ? <Audio src={staticFile("audio/mix.m4a")} /> : null}
      <Scene09 f={f} />
      <Scene07 f={f} />
      <Scene06 f={f} />
      <Scene05 f={f} />
      <Scene04 f={f} />
      <Scene03 f={f} />
      <Scene02 f={f} />
      <Scene01 f={f} />
      <Img src={staticFile("textures/paper.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, mixBlendMode: "multiply", opacity: 0.9 }} />
      {/* the full stop of the last sentence: the red line, come to rest */}
      {f >= 846 ? <div style={{ position: "absolute", left: 846 - 16, top: 952 - 16, width: 32, height: 32, borderRadius: 16, background: RED }} /> : null}
      {text && !cover ? <Subtitles f={f} /> : null}
      {cover ? <div style={{ position: "absolute", left: 80, top: 372, fontFamily: FONT, fontWeight: 900, fontSize: 168, lineHeight: "190px", letterSpacing: "-0.055em", color: INK, whiteSpace: "nowrap" }}>한 사람의 <span style={{ color: RED }}>힘</span></div> : null}
    </AbsoluteFill>
  );
};
