import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { H, W, WHITE, fontCss } from "./config/tokens";
import { Captions } from "./scenes/Captions";
import { S01 } from "./scenes/S01";
import { S02 } from "./scenes/S02";
import { S03 } from "./scenes/S03";
import { S04 } from "./scenes/S04";
import { S05 } from "./scenes/S05";
import { S06 } from "./scenes/S06";
import { S07 } from "./scenes/S07";
import { S08 } from "./scenes/S08";
import { S09 } from "./scenes/S09";
import { S10 } from "./scenes/S10";
import { End } from "./scenes/End";

export const Film: React.FC<{ music?: boolean }> = ({ music = true }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: WHITE }}>
      <style>{fontCss}</style>
      {music ? <Audio src={staticFile("audio/soundtrack.m4a")} /> : null}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
        <S01 f={f} />
        <S02 f={f} />
        <S03 f={f} />
        <S04 f={f} />
        <S05 f={f} />
        <S06 f={f} />
        <S07 f={f} />
        <S08 f={f} />
        <S09 f={f} />
        <S10 f={f} />
        <End f={f} />
        <Captions f={f} />
      </svg>
    </AbsoluteFill>
  );
};
