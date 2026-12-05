import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Grain } from "../components/Grain";
import { Backdrop, Look, Stage } from "../components/Stage";
import { CAM, CUT_IN, DUST, LOOK, PANEL } from "../config/camera";
import { EndCard, TEXT } from "../config/subtitles";
import { END, SCENE_T, TIMING, sceneAt } from "../data";
import { BLACK, H, ORANGE, W, easeIn, easeInOut, easeOut, fontCss, ramp, rand } from "../theme";

export const Fonts: React.FC = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const done = () => continueRender(h);
    const fonts = (document as any).fonts;
    Promise.all([700, 800].map((w) => fonts.load(`${w} 40px "Pretendard"`, "가A?"))).then(() => fonts.ready).then(done).catch(done);
  }, [h]);
  return <style dangerouslySetInnerHTML={{ __html: fontCss }} />;
};

/** When a scene is on screen and what the cut does to it. Every cut takes between 0.2 and 0.4 s. */
const cutLook = (n: number, g: number): { alpha: number; look: Look } => {
  const { from, to } = SCENE_T[n];
  const kin = CUT_IN[n], kout = CUT_IN[n + 1];
  let alpha = g >= from && g < to ? 1 : 0;
  const look: Look = {};
  // in
  if (kin === "through" && g >= from && g < from + 8) { const t = ramp(g, from, from + 8, easeOut); look.boost = 1 + 0.2 * (1 - t); look.blur = (1 - t) * 10; alpha = ramp(g, from - 1, from + 2); }
  if (kin === "whip" && g >= from - 4 && g < from + 5) { const t = ramp(g, from - 4, from + 5, easeInOut); alpha = 1; look.shiftX = (1 - t) * W; look.blur = Math.sin(Math.PI * t) * 20; }
  if (kin === "rise" && g >= from - 4 && g < from + 6) { const t = ramp(g, from - 4, from + 6, easeInOut); alpha = 1; look.shiftY = (1 - t) * 820; look.blur = Math.sin(Math.PI * t) * 12; }
  if (kin === "bloom") alpha = g >= to ? 0 : ramp(g, from - 3, from + 6);
  if (kin === "flash" && g >= from && g < from + 7) { const t = ramp(g, from, from + 7, easeOut); look.boost = 1 + 0.08 * (1 - t); }
  // out
  if (kout === "through" && g >= to - 6 && g < to) { const t = ramp(g, to - 6, to, easeIn); look.boost = 1 + 0.5 * t; look.blur = t * 12; alpha = 1 - 0.5 * t; }
  if (kout === "whip" && g >= to - 4 && g < to + 5) { const t = ramp(g, to - 4, to + 5, easeInOut); alpha = 1; look.shiftX = -t * W; look.blur = Math.sin(Math.PI * t) * 20; }
  if (kout === "rise" && g >= to - 4 && g < to + 6) { const t = ramp(g, to - 4, to + 6, easeInOut); alpha = 1; look.shiftY = -t * 820; look.blur = Math.sin(Math.PI * t) * 12; }
  if (kout === "bloom" && g >= to - 3 && g < to + 6) alpha = 1;
  if (n === 6 && g >= END.from - 3) alpha = 1 - ramp(g, END.from - 3, END.from + 5);      // to the black of the last card
  return { alpha, look };
};
const merge = (a: Look, b: Look): Look => ({
  ...a,
  boost: (a.boost ?? 1) * (b.boost ?? 1), blur: Math.max(a.blur ?? 0, b.blur ?? 0), shiftX: (a.shiftX ?? 0) + (b.shiftX ?? 0), shiftY: (a.shiftY ?? 0) + (b.shiftY ?? 0),
  light: a.light === undefined && b.light === undefined ? undefined : (a.light ?? 1) * (b.light ?? 1),
  clip: b.clip ?? a.clip,
});

const WINDOW = "linear-gradient(to bottom, transparent 0%, #000 12%, #000 84%, transparent 100%)";
/** Light that belongs to a cut rather than to a scene — only over the picture window. */
const CutLight: React.FC<{ g: number }> = ({ g }) => {
  const T = SCENE_T;
  const flash = (at: number, len: number, peak: number) => (g >= at && g < at + len ? peak * (1 - ramp(g, at, at + len, easeOut)) : 0);
  const swell = (at: number, pre: number, len: number, peak: number) => (g < at ? peak * ramp(g, at - pre, at, easeIn) : flash(at, len, peak));
  const warm = Math.max(flash(0, 6, 0.3), swell(T[4].from, 3, 9, 0.75), swell(T[5].hit, 3, 10, 0.85), swell(T[6].from, 4, 12, 0.7), flash(T[2].from, 5, 0.25));
  if (warm <= 0) return null;
  const p = PANEL(sceneAt(g), g);
  return <div style={{ position: "absolute", left: 0, top: p.y, width: W, height: p.h, WebkitMaskImage: WINDOW, maskImage: WINDOW, background: `radial-gradient(ellipse 85% 75% at 55% 48%, #FFE4CC 0%, ${ORANGE}bb 42%, transparent 100%)`, opacity: warm, mixBlendMode: "screen" }} />;
};

/** Fine dust in the light — drawn, not part of the pictures. Only inside the picture window. */
const Dust: React.FC<{ g: number }> = ({ g }) => {
  const n = sceneAt(g);
  const p = PANEL(n, g);
  const amount = DUST[n] * ramp(g, SCENE_T[n].from, SCENE_T[n].from + 10) * (1 - ramp(g, END.from - 4, END.from + 2));
  if (amount <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: p.y, width: W, height: p.h, overflow: "hidden", WebkitMaskImage: WINDOW, maskImage: WINDOW, mixBlendMode: "screen" }}>
      {Array.from({ length: 40 }, (_, i) => {
        const size = 2.5 + 5 * rand(i + 3) ** 2;
        const x = (rand(i) * W + Math.sin(g / (40 + 50 * rand(i + 9)) + i) * (18 + 30 * rand(i + 5))) % W;
        const y = ((((rand(i + 40) * 900 - g * (0.35 + 0.9 * rand(i + 17))) % 900) + 900) % 900) - 50;
        const a = amount * (0.25 + 0.75 * rand(i + 21)) * (0.45 + 0.55 * Math.sin(g / (9 + 14 * rand(i + 31)) + i * 2.3));
        return a <= 0.02 ? null : <div key={i} style={{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: "50%", background: "#FFC9A0", opacity: Math.min(0.85, a), filter: `blur(${(size > 5 ? 2 : 0.7).toFixed(1)}px)` }} />;
      })}
    </div>
  );
};

export const ProposalSuccess: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      {TIMING.scenes.map(({ n }) => {
        const { alpha, look } = cutLook(n, g);
        if (alpha <= 0) return null;
        const pose = CAM[n](g);
        const own = LOOK[n](g);
        return (
          <React.Fragment key={n}>
            <Backdrop n={n} pose={pose} panel={PANEL(n, g)} alpha={alpha} look={{ filter: own.filter, light: look.light }} />
            <Stage n={n} pose={pose} panel={PANEL(n, g)} alpha={alpha} look={merge(own, look)} />
          </React.Fragment>
        );
      })}
      <Dust g={g} />
      <CutLight g={g} />
      {TIMING.scenes.map(({ n, from, to }) => (g >= from && g < (n === 6 ? END.from + 4 : to) ? <React.Fragment key={n}>{TEXT[n](g)}</React.Fragment> : null))}
      <EndCard g={g} />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: "radial-gradient(ellipse 75% 60% at 50% 42%, transparent 55%, rgba(0,0,0,0.4) 100%)" }} />
      <Grain g={g} strength={0.12} />
      <Audio src={staticFile("audio/track.mp4")} />
    </AbsoluteFill>
  );
};
