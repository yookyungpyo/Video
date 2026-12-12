// The film: six scenes on one timeline (22 s at 60 fps, 120 bpm — a beat is 30 frames), upright (9:16) or wide (16:9).
// Scenes overlap where one
// hands its last element to the next:
//   1 → 2   the figures become a window onto scene 2 and grow until the window is the screen
//   2 → 3   the line the sentence stood on parts and opens onto the tunnel
//   3 → 4   the full stop of the sentence becomes the point of light
//   4 → 5   everything stops — and falls back into the dark
//   5 → 6   the lock-up is pressed into a line of light, the line into a point; a line of light then draws 2027
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BlurDefs, Grain, Light, Rule } from "./components/Kit";
import { Figures, RUSH, S01, figureColor } from "./scenes/S01";
import { S02 } from "./scenes/S02";
import { S03 } from "./scenes/S03";
import { S04 } from "./scenes/S04";
import { S05, c5 } from "./scenes/S05";
import { S06 } from "./scenes/S06";
import { BLACK, CX, CY, Format, SCENES, fontCss, inCubic, inExpo, ramp, setFormat } from "./theme";

export const Film: React.FC<{ format?: Format }> = ({ format = "tall" }) => {
  setFormat(format);                                          // before anything is drawn: the screen this film is made for
  const g = useCurrentFrame(), C5 = c5();
  const { s1, s2, s3, s4, s5, s6 } = SCENES;
  const sink = ramp(g, s5 + 15, s5 + 30, inCubic);              // scene 4, frozen, falls back into the dark
  const flat = ramp(g, s5 + 282, s5 + 296, inExpo), point = ramp(g, s5 + 296, s5 + 308, inExpo);
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <BlurDefs />
      {g >= s2 - 36 && g < s3 + 2 && <AbsoluteFill><S02 f={g - s2} /></AbsoluteFill>}
      {/* the charge of scene 1: the figures are a window — white on black, multiplied over scene 2 */}
      {g >= s1 + RUSH && g < s2 && <AbsoluteFill style={{ background: "#000", mixBlendMode: "multiply" }}><Figures f={g - s1} color={figureColor(g - s1)} /></AbsoluteFill>}
      {g < s2 && <AbsoluteFill style={{ background: g < s1 + RUSH ? BLACK : undefined }}><S01 f={g - s1} figures={g < s1 + RUSH} /></AbsoluteFill>}
      {g >= s3 && g < s4 + 2 && <AbsoluteFill><S03 f={g - s3} /></AbsoluteFill>}
      {g >= s4 && g < s5 + 30 && (
        <AbsoluteFill style={{ transformOrigin: `${CX}px ${CY}px`, transform: sink > 0 ? `scale(${(1 - 0.12 * sink).toFixed(4)})` : undefined, opacity: 1 - sink, filter: sink > 0.02 ? `blur(${(sink * 10).toFixed(1)}px)` : undefined }}><S04 f={g - s4} /></AbsoluteFill>
      )}
      {g >= s5 + 18 && g < s5 + 308 && (
        <AbsoluteFill style={{ transformOrigin: `${C5.x}px ${C5.y}px`, transform: flat > 0 ? `scale(${(1 - 0.92 * point).toFixed(4)}, ${(1 - 0.996 * flat).toFixed(5)})` : undefined, filter: flat > 0.5 ? "brightness(1.6)" : undefined }}><S05 f={g - s5} /></AbsoluteFill>
      )}
      {/* scene 5 → 6: what is left is a line of light, then a point, then nothing */}
      {g >= s5 + 290 && g < s5 + 316 && (
        <>
          <Light x={C5.x} y={C5.y} r={260 * (1 - point) + 60} squash={0.35} opacity={0.8 * ramp(g, s5 + 290, s5 + 296) * (1 - ramp(g, s5 + 306, s5 + 316))} />
          <Rule x={C5.x - (format === "wide" ? 800 : 420) * (1 - point)} y={C5.y - 1.5} w={(format === "wide" ? 1600 : 840) * (1 - point)} h={3} glow={18} opacity={ramp(g, s5 + 292, s5 + 296) * (1 - ramp(g, s5 + 306, s5 + 314))} />
        </>
      )}
      {g >= s6 + 6 && <AbsoluteFill><S06 f={g - s6} /></AbsoluteFill>}
      <Grain f={g} />
    </AbsoluteFill>
  );
};
