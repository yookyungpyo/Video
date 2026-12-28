import React from "react";
import { AbsoluteFill, interpolateColors, useCurrentFrame } from "remotion";
import { Building, nightAt } from "./Building";
import { CAPTIONS, COLORS, MUSIC, NOTE, SFX, TYPE, VOICE } from "./config";
import { CaptionLine, Note, Sound, TextShade, plain, useKoreanFont } from "./shared";

const SAMPLE = CAPTIONS.map((c) => plain(c.text)).join("") + NOTE.text;

export const WylieReel: React.FC = () => {
  const ready = useKoreanFont(SAMPLE);
  const n = nightAt(useCurrentFrame());
  const sky = interpolateColors(n, [0, 1], [COLORS.daySky, COLORS.nightSky]);
  const text = interpolateColors(n, [0.3, 0.45], [COLORS.dayText, COLORS.nightText]);
  return (
    <AbsoluteFill style={{ backgroundColor: sky, fontFamily: `"${TYPE.fontFamily}"` }}>
      <Building />
      <TextShade sky={sky} />
      {ready && CAPTIONS.map((c, i) => <CaptionLine key={i} c={c} color={text} />)}
      {ready && <Note note={NOTE} />}
      <Sound voice={VOICE} sfx={SFX} music={MUSIC} />
    </AbsoluteFill>
  );
};
