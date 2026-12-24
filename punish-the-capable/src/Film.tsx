import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { Captions } from "./components/Type";
import { H, SCENES, W, WHITE, fontCss } from "./config/tokens";
import { S01, S02, S03 } from "./scenes/Act1";
import { S04, S05, S06, S07 } from "./scenes/Act2";
import { S08, S09, S10 } from "./scenes/Act3";

const ALL = [S01, S02, S03, S04, S05, S06, S07, S08, S09, S10];

/** only: "type" → the captions alone, white on black (for scripts/check_safe.py) · "art" → the drawings alone */
export const Film: React.FC<{ music?: boolean; sfx?: boolean; only?: string }> = ({ music = true, sfx = true, only = "" }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: only === "type" ? "#000" : WHITE }}>
      <style>{fontCss}</style>
      {only !== "type" ? (
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
          <defs>
            <linearGradient id="toWhiteDown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={WHITE} stopOpacity="0" /><stop offset="1" stopColor={WHITE} stopOpacity="1" /></linearGradient>
            <linearGradient id="toWhiteUp" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={WHITE} stopOpacity="0" /><stop offset="1" stopColor={WHITE} stopOpacity="1" /></linearGradient>
          </defs>
          {ALL.map((Scene, i) => (f >= SCENES[i][0] && f < SCENES[i][1] ? <Scene key={i} f={f} /> : null))}
          {/* nothing is ever drawn into the zones Instagram covers */}
          <rect x={0} y={0} width={W} height={352} fill={WHITE} /><rect x={0} y={1592} width={W} height={H - 1592} fill={WHITE} />
        </svg>
      ) : null}
      {only !== "art" ? <Captions frame={f} invert={only === "type"} /> : null}
      {music ? <Audio src={staticFile("audio/music.m4a")} /> : null}
      {sfx ? <Audio src={staticFile("audio/sfx.m4a")} /> : null}
    </AbsoluteFill>
  );
};
