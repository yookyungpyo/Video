import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { Glow, Grain } from "../components/Stage";
import { Tx } from "../components/Type";
import { BLACK, BLUE, DEEP, KR, WHITE } from "../theme";
import { Fonts } from "./PmfGtmBlue";

// Reel cover (1080×1920): black, the marble figure in a blue spotlight, PMF × GTM, one line underneath.
// Instagram shows the middle of the cover in the profile grid, so everything sits inside y 300–1620.
export const Cover: React.FC = () => {
  const m = "linear-gradient(to bottom, #000 0%, #000 62%, transparent 96%)";
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, filter: "blur(46px)", mixBlendMode: "screen" }}>
        <div style={{ position: "absolute", left: 300, top: -260, width: 620, height: 1500, background: "linear-gradient(to bottom, rgba(0,157,255,0.55), rgba(0,87,217,0.0) 86%)", clipPath: "polygon(38% 0, 62% 0, 100% 100%, 0 100%)", transform: "rotate(-14deg)" }} />
      </div>
      <Glow x={700} y={640} r={560} color={DEEP} alpha={0.85} />
      <Glow x={760} y={560} r={300} color={BLUE} alpha={0.55} />
      <div style={{ position: "absolute", left: 0, top: 300, width: 1080, height: 900, overflow: "hidden", WebkitMaskImage: m, maskImage: m }}>
        <Img src={staticFile("scenes/scene_01_fg.png")} style={{ position: "absolute", left: -70, top: 0, width: 1200, maxWidth: "none" }} />
      </div>
      <Tx g={1} at={0} kind="cut" x={56} y={960} size={250} weight={900} spacing={-0.02}>PMF</Tx>
      <Tx g={1} at={0} kind="cut" x={64} y={1160} size={116} weight={800} color={BLUE}>×</Tx>
      <Tx g={1} at={0} kind="cut" x={56} y={1250} size={250} weight={900} spacing={-0.02}>GTM</Tx>
      <div style={{ position: "absolute", left: 64, top: 1530, width: 120, height: 4, background: BLUE }} />
      <Tx g={1} at={0} kind="cut" x={64} y={1552} size={52} weight={600} font={KR} color={WHITE} spacing={0.02}>AI 시대의 경쟁력</Tx>
      <Grain g={3} />
    </AbsoluteFill>
  );
};
