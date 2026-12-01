import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Grain } from "../components/Grain";
import { Look, Stage } from "../components/Stage";
import { CAM, CUT_IN, LOOK, PANEL, TEXT } from "../config/scenes";
import { SCENE_T, TIMING } from "../data";
import { BLACK, H, ORANGE, PANEL_CY, W, WHITE, easeIn, easeInOut, easeOut, fontCss, ramp } from "../theme";

export const Fonts: React.FC = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const done = () => continueRender(h);
    const fonts = (document as any).fonts;
    Promise.all([700, 800, 900].map((w) => fonts.load(`${w} 40px "Pretendard"`, "가A?"))).then(() => fonts.ready).then(done).catch(done);
  }, [h]);
  return <style dangerouslySetInnerHTML={{ __html: fontCss }} />;
};

/** When a scene is on screen and what the cut does to it. */
const cutLook = (n: number, g: number): { alpha: number; look: Look } => {
  const { from, to } = SCENE_T[n];
  const kin = CUT_IN[n], kout = CUT_IN[n + 1];
  let alpha = g >= from && g < to ? 1 : 0;
  const look: Look = {};
  // in
  if ((kin === "push" || kin === "through" || kin === "impact") && g >= from && g < from + 7) {
    const t = ramp(g, from, from + 7, easeOut);
    look.boost = 1 + (kin === "impact" ? 0.22 : 0.14) * (1 - t); alpha = ramp(g, from - 1, from + 2); look.blur = (1 - t) * 8;
  }
  if (kin === "tilt" && g >= from - 4 && g < from + 5) { const t = ramp(g, from - 4, from + 5, easeInOut); alpha = 1; look.shiftY = -(1 - t) * 900; look.blur = Math.sin(Math.PI * t) * 12; }
  if (kin === "whip" && g >= from - 4 && g < from + 4) { const t = ramp(g, from - 4, from + 4, easeInOut); alpha = 1; look.shiftX = (1 - t) * W; look.blur = Math.sin(Math.PI * t) * 20; }
  if (kin === "dissolve") alpha = g >= to ? 0 : ramp(g, from - 5, from + 7);
  if (kin === "bloom") alpha = g >= to ? 0 : ramp(g, from - 3, from + 5);
  // out
  if ((kout === "push" || kout === "through") && g >= to - 5 && g < to) { const t = ramp(g, to - 5, to, easeIn); look.boost = 1 + (kout === "through" ? 0.5 : 0.2) * t; look.blur = t * 10; alpha = 1 - 0.6 * t; }
  if (kout === "tilt" && g >= to - 4 && g < to + 5) { const t = ramp(g, to - 4, to + 5, easeInOut); alpha = 1; look.shiftY = t * 900; look.blur = Math.sin(Math.PI * t) * 12; }
  if (kout === "whip" && g >= to - 4 && g < to + 4) { const t = ramp(g, to - 4, to + 4, easeInOut); alpha = 1; look.shiftX = -t * W; look.blur = Math.sin(Math.PI * t) * 20; }
  if (kout === "dissolve" && g >= to - 5 && g < to + 7) alpha = 1;
  if (kout === "bloom" && g >= to - 3 && g < to + 5) alpha = 1;
  return { alpha, look };
};
const merge = (a: Look, b: Look): Look => ({
  ...a,
  boost: (a.boost ?? 1) * (b.boost ?? 1), blur: Math.max(a.blur ?? 0, b.blur ?? 0), shiftX: (a.shiftX ?? 0) + (b.shiftX ?? 0), shiftY: (a.shiftY ?? 0) + (b.shiftY ?? 0),
  light: a.light === undefined && b.light === undefined ? undefined : (a.light ?? 1) * (b.light ?? 1),
});

/** Light that belongs to a cut rather than to a scene — only over the picture area. */
const CutLight: React.FC<{ g: number }> = ({ g }) => {
  const T = SCENE_T;
  const flash = (at: number, len: number, peak: number) => (g >= at && g < at + len ? peak * (1 - ramp(g, at, at + len, easeOut)) : 0);
  const white = Math.max(flash(T[4].from, 5, 0.5), flash(0, 4, 0.14));
  const orange = Math.max(flash(T[9].from, 7, 0.5), flash(T[10].from + 4, 6, 0.3), flash(T[11].from + 2, 12, 0.6), g < T[11].from + 2 ? ramp(g, T[11].from - 5, T[11].from + 2, easeIn) * 0.6 : 0, flash(T[7].from, 6, 0.35));
  const sweep = ramp(g, T[8].from - 2, T[8].from + 9);            // a bar of light crosses the picture
  const box: React.CSSProperties = { position: "absolute", left: 0, top: PANEL_CY - 440, width: W, height: 880, WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 12%, #000 86%, transparent 100%)", maskImage: "linear-gradient(to bottom, transparent 0%, #000 12%, #000 86%, transparent 100%)" };
  return (
    <>
      {white > 0 && <div style={{ ...box, background: WHITE, opacity: white, mixBlendMode: "screen" }} />}
      {orange > 0 && <div style={{ ...box, background: `radial-gradient(ellipse 80% 70% at 50% 50%, ${ORANGE} 0%, ${ORANGE}88 45%, transparent 100%)`, opacity: orange, mixBlendMode: "screen" }} />}
      {sweep > 0 && sweep < 1 && <div style={{ ...box, background: `linear-gradient(100deg, transparent ${sweep * 130 - 34}%, ${ORANGE}cc ${sweep * 130 - 12}%, #fff ${sweep * 130 - 8}%, ${ORANGE}cc ${sweep * 130 - 4}%, transparent ${sweep * 130 + 12}%)`, mixBlendMode: "screen", opacity: 0.8 }} />}
    </>
  );
};

/** The room: black, a faint warm haze low in the frame, darker corners. */
export const Room: React.FC = () => (
  <>
    <AbsoluteFill style={{ background: BLACK }} />
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: `radial-gradient(ellipse 90% 34% at 46% 76%, rgba(255,138,0,0.075) 0%, transparent 70%)` }} />
  </>
);

export const MakerSeller: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      <Room />
      {TIMING.scenes.map(({ n }) => {
        const { alpha, look } = cutLook(n, g);
        if (alpha <= 0) return null;
        return <Stage key={n} n={n} pose={CAM[n](g)} panel={PANEL(n, g)} alpha={alpha} look={merge(LOOK[n](g), look)} />;
      })}
      <CutLight g={g} />
      {TIMING.scenes.map(({ n, from, to }) => (g >= from && g < to ? <React.Fragment key={n}>{TEXT[n](g)}</React.Fragment> : null))}
      <Grain g={g} strength={0.16} />
      <Audio src={staticFile("audio/track.mp4")} />
    </AbsoluteFill>
  );
};
