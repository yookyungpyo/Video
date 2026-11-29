import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Grain } from "../components/Grain";
import { Look, Stage } from "../components/Stage";
import { CAM, CUT_IN, LOOK, TEXT } from "../config/scenes";
import { CUE } from "../config/cues";
import { SCENE_T, TIMING } from "../data";
import { BLACK, IVORY, ORANGE, PANEL, W, easeIn, easeInOut, easeOut, fontCss, ramp } from "../theme";

const Fonts: React.FC = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const done = () => continueRender(h);
    const fonts = (document as any).fonts;
    Promise.all([700, 800, 900].map((w) => fonts.load(`${w} 40px "Pretendard"`, "가A?"))).then(() => fonts.ready).then(done).catch(done);
  }, [h]);
  return <style dangerouslySetInnerHTML={{ __html: fontCss }} />;
};

const WHIP = 4;       // frames on each side of a whip cut
const MIX = 12;       // frames of a dissolve

/** When a scene is on screen and what the cut does to it. */
const cutLook = (n: number, g: number): { alpha: number; look: Look } => {
  const { from, to } = SCENE_T[n];
  const kin = CUT_IN[n], kout = CUT_IN[n + 1];
  let alpha = g >= from && g < to ? 1 : 0;
  const look: Look = {};
  if (kin === "whip" && g >= from - WHIP && g < from + WHIP) { const t = ramp(g, from - WHIP, from + WHIP, easeInOut); alpha = 1; look.shiftX = (1 - t) * W; look.blur = Math.sin(Math.PI * t) * 26; }
  if (kin === "dissolve") alpha = g >= to ? 0 : ramp(g, from, from + MIX);
  if (kin === "black" && g >= from) look.light = ramp(g, from, from + 16, easeOut);
  if (kin === "impact" && g >= from) look.boost = 1 + 0.16 * (1 - ramp(g, from, from + 7, easeOut));
  if (kin === "flash" && g >= from) look.boost = 1 + 0.07 * (1 - ramp(g, from, from + 6, easeOut));
  if (kin === "slip" && g >= from && g < from + 4) look.shiftY = [-120, 64, -22, 6][g - from];      // the film jumps in the gate
  if (kin === "burn" && g >= from) look.light = 1 + 0.5 * (1 - ramp(g, from, from + 8, easeOut));
  if (kout === "whip" && g >= to - WHIP && g < to + WHIP) { const t = ramp(g, to - WHIP, to + WHIP, easeInOut); alpha = 1; look.shiftX = -t * W; look.blur = Math.sin(Math.PI * t) * 26; }
  if (kout === "dissolve" && g >= to && g < to + MIX) alpha = 1;
  if (kout === "black" && g >= to - 10) look.light = 1 - ramp(g, to - 10, to - 1, easeIn);
  if (kout === "burn" && g >= to - 4) look.light = 1 + 0.35 * ramp(g, to - 4, to);
  return { alpha, look };
};
const merge = (a: Look, b: Look): Look => ({
  ...a,
  boost: (a.boost ?? 1) * (b.boost ?? 1), blur: Math.max(a.blur ?? 0, b.blur ?? 0), shiftX: (a.shiftX ?? 0) + (b.shiftX ?? 0), shiftY: (a.shiftY ?? 0) + (b.shiftY ?? 0),
  light: a.light === undefined && b.light === undefined ? undefined : (a.light ?? 1) * (b.light ?? 1),
});

/** Light that belongs to a moment rather than to a scene — only inside the picture window. */
const Flashes: React.FC<{ g: number }> = ({ g }) => {
  const T = SCENE_T;
  const land = CUE.impact1 + 6;
  const flash = (at: number, len: number, peak: number) => (g >= at && g < at + len ? peak * (1 - ramp(g, at, at + len, easeOut)) : 0);
  const orange = Math.max(flash(land, 7, 0.85), flash(T[2].from, 5, 0.8), flash(T[7].from, 6, 0.9), flash(CUE.glitch7 + 3, 5, 0.5), flash(CUE.stop5, 4, 0.16));
  const ivory = Math.max(flash(CUE.freeze2, 4, 0.6), flash(CUE.freeze4, 4, 0.55), flash(CUE.hits4[0], 3, 0.25), flash(CUE.hits4[1], 3, 0.25), flash(CUE.hits4[2], 3, 0.25));
  const burn = g >= T[3].from - 5 && g < T[3].from + 9 ? (g < T[3].from ? ramp(g, T[3].from - 5, T[3].from, easeIn) : 1 - ramp(g, T[3].from, T[3].from + 9, easeOut)) : 0;
  const box: React.CSSProperties = { position: "absolute", left: PANEL.x, top: PANEL.y, width: PANEL.w, height: PANEL.h };
  return (
    <>
      {orange > 0 && <div style={{ ...box, background: ORANGE, opacity: orange, mixBlendMode: "screen" }} />}
      {ivory > 0 && <div style={{ ...box, background: IVORY, opacity: ivory }} />}
      {burn > 0 && <div style={{ ...box, opacity: burn, mixBlendMode: "screen", background: `radial-gradient(ellipse 90% 70% at 100% 35%, ${IVORY} 0%, ${ORANGE} 38%, transparent 78%)` }} />}
    </>
  );
};

export const PeopleProblem: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      {TIMING.scenes.map(({ n }) => {
        const { alpha, look } = cutLook(n, g);
        if (alpha <= 0) return null;
        return <Stage key={n} n={n} pose={CAM[n](g)} alpha={alpha} look={merge(LOOK[n](g), look)} />;
      })}
      {/* film edge: the window darkens towards its corners */}
      <div style={{ position: "absolute", left: PANEL.x, top: PANEL.y, width: PANEL.w, height: PANEL.h, background: "radial-gradient(ellipse 78% 68% at 50% 50%, transparent 55%, rgba(16,16,16,0.5) 100%)" }} />
      <Flashes g={g} />
      {TIMING.scenes.map(({ n, from, to }) => (g >= from && g < to ? <React.Fragment key={n}>{TEXT[n](g)}</React.Fragment> : null))}
      <Grain g={g} />
      <Audio src={staticFile("audio/track.mp4")} />
    </AbsoluteFill>
  );
};
