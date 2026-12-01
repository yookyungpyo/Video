import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Grain } from "../components/Grain";
import { Backdrop, Look, Stage, panelOf } from "../components/Stage";
import { CUT_IN, DUST, PANEL, SHOTS } from "../config/camera";
import { CUE } from "../config/cues";
import { TEXT } from "../config/subtitles";
import { SCENE_T, TIMING, sceneAt } from "../data";
import { AMBER, BLACK, H, W, easeIn, easeInOut, easeOut, fontCss, ramp, rand } from "../theme";

export const Fonts: React.FC = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const done = () => continueRender(h);
    const fonts = (document as any).fonts;
    Promise.all([700, 800].map((w) => fonts.load(`${w} 40px "Pretendard"`, "가A?"))).then(() => fonts.ready).then(done).catch(done);
  }, [h]);
  return <style dangerouslySetInnerHTML={{ __html: fontCss }} />;
};

/** When a scene is on screen and what the cut does to it. */
const cutLook = (n: number, g: number): { alpha: number; look: Look } => {
  const { from, to } = SCENE_T[n];
  const kin = CUT_IN[n], kout = CUT_IN[n + 1];
  const slow = n === 8 ? 1.6 : 1;                          // the dissolve into the head is slower
  let alpha = g >= from && g < to ? 1 : 0;
  const look: Look = {};
  // in
  if (kin === "bloom") alpha = g >= to ? 0 : ramp(g, from - 4, from + 8);
  if (kin === "dissolve") alpha = g >= to ? 0 : ramp(g, from - 5 * slow, from + 7 * slow);
  if (kin === "page" && g >= from - 6 && g < to) { const t = ramp(g, from - 6, from + 7, easeInOut); alpha = 1; if (t < 1) look.clip = `inset(0 0 0 ${((1 - t) * 100).toFixed(2)}%)`; }
  if (kin === "through" && g >= from && g < from + 9) { const t = ramp(g, from, from + 9, easeOut); look.boost = 1 + 0.16 * (1 - t); look.blur = (1 - t) * 8; alpha = ramp(g, from - 1, from + 3); }
  if (kin === "rise" && g >= from - 5 && g < from + 6) { const t = ramp(g, from - 5, from + 6, easeInOut); alpha = 1; look.shiftY = -(1 - t) * 700; look.blur = Math.sin(Math.PI * t) * 10; }
  if (kin === "dip" && g >= from && g < from + 14) look.light = ramp(g, from, from + 14, easeOut);
  // out
  const slowOut = n + 1 === 8 ? 1.6 : 1;
  if (kout === "bloom" && g >= to - 4 && g < to + 8) alpha = 1;
  if (kout === "dissolve" && g >= to - 5 * slowOut && g < to + 7 * slowOut) alpha = 1;
  if (kout === "page" && g >= to - 6 && g < to + 7) alpha = 1;
  if (kout === "through" && g >= to - 6 && g < to) { const t = ramp(g, to - 6, to, easeIn); look.boost = 1 + 0.34 * t; look.blur = t * 10; alpha = 1 - 0.5 * t; }
  if (kout === "rise" && g >= to - 5 && g < to + 6) { const t = ramp(g, to - 5, to + 6, easeInOut); alpha = 1; look.shiftY = t * 700; look.blur = Math.sin(Math.PI * t) * 10; }
  if (kout === "dip" && g >= to - 9 && g < to) look.light = 1 - ramp(g, to - 9, to, easeIn);
  return { alpha, look };
};
const merge = (a: Look, b: Look): Look => ({
  ...a,
  boost: (a.boost ?? 1) * (b.boost ?? 1), blur: Math.max(a.blur ?? 0, b.blur ?? 0), shiftX: (a.shiftX ?? 0) + (b.shiftX ?? 0), shiftY: (a.shiftY ?? 0) + (b.shiftY ?? 0),
  light: a.light === undefined && b.light === undefined ? undefined : (a.light ?? 1) * (b.light ?? 1),
  clip: b.clip ?? a.clip,
});

const WINDOW = "linear-gradient(to bottom, transparent 0%, #000 14%, #000 82%, transparent 100%)";
/** Light that belongs to a cut rather than to a scene — only over the picture window. */
const CutLight: React.FC<{ g: number }> = ({ g }) => {
  const T = SCENE_T;
  const flash = (at: number, len: number, peak: number) => (g >= at && g < at + len ? peak * (1 - ramp(g, at, at + len, easeOut)) : 0);
  const swell = (at: number, pre: number, len: number, peak: number) => (g < at ? peak * ramp(g, at - pre, at, easeIn) : flash(at, len, peak));
  const warm = Math.max(swell(T[2].from, 5, 12, 0.6), swell(T[10].from, 6, 16, 0.55), flash(T[9].from, 8, 0.4), flash(0, 6, 0.22));
  const page = ramp(g, T[3].from - 6, T[3].from + 7, easeInOut);          // the edge of the turning page
  const p = PANEL(sceneAt(g), g);
  const box: React.CSSProperties = { position: "absolute", left: 0, top: p.y, width: W, height: p.h, WebkitMaskImage: WINDOW, maskImage: WINDOW };
  return (
    <>
      {warm > 0 && <div style={{ ...box, background: `radial-gradient(ellipse 80% 75% at 50% 45%, #FFE2B0 0%, ${AMBER}aa 45%, transparent 100%)`, opacity: warm, mixBlendMode: "screen" }} />}
      {page > 0 && page < 1 && <div style={{ ...box, background: `linear-gradient(to right, transparent ${((1 - page) * 100 - 9).toFixed(1)}%, rgba(0,0,0,0.55) ${((1 - page) * 100 - 1.2).toFixed(1)}%, rgba(255,226,176,0.85) ${((1 - page) * 100).toFixed(1)}%, rgba(255,179,71,0.25) ${((1 - page) * 100 + 3).toFixed(1)}%, transparent ${((1 - page) * 100 + 12).toFixed(1)}%)` }} />}
    </>
  );
};

/** Fine dust drifting up through the light — drawn, not part of the pictures. Only inside the picture window. */
const Dust: React.FC<{ g: number }> = ({ g }) => {
  const n = sceneAt(g);
  const p = PANEL(n, g);
  const { from, to } = SCENE_T[n];
  const amount = DUST[n] * ramp(g, from, from + 10) * (n === 10 ? 1 : 1 - 0.5 * ramp(g, to - 6, to));
  if (amount <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: p.y, width: W, height: p.h, overflow: "hidden", WebkitMaskImage: WINDOW, maskImage: WINDOW, mixBlendMode: "screen" }}>
      {Array.from({ length: 54 }, (_, i) => {
        const size = 2.5 + 6 * rand(i + 3) ** 2;
        const x = (rand(i) * W + Math.sin(g / (40 + 50 * rand(i + 9)) + i) * (18 + 30 * rand(i + 5))) % W;
        const y = ((((rand(i + 40) * 900 - g * (0.35 + 0.9 * rand(i + 17))) % 900) + 900) % 900) - 100;
        const a = amount * (0.25 + 0.75 * rand(i + 21)) * (0.45 + 0.55 * Math.sin(g / (9 + 14 * rand(i + 31)) + i * 2.3));
        return a <= 0.02 ? null : <div key={i} style={{ position: "absolute", left: x, top: y * (p.h / 700), width: size, height: size, borderRadius: "50%", background: "#FFDDA8", opacity: Math.min(0.9, a), filter: `blur(${(size > 5 ? 2 : 0.7).toFixed(1)}px)` }} />;
      })}
    </div>
  );
};

export const OrganizationGrowth: React.FC = () => {
  const g = useCurrentFrame();
  const out = ramp(g, CUE.fade[0], CUE.fade[1], easeInOut);
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      {TIMING.scenes.map(({ n }) => {
        const { alpha, look } = cutLook(n, g);
        if (alpha <= 0) return null;
        const shots = SHOTS(n, g);
        return (
          <React.Fragment key={n}>
            <Backdrop n={n} pose={shots[shots.length - 1].pose} panel={panelOf(n, shots[0].pose)} alpha={alpha} look={{ filter: shots[0].look.filter, light: look.light, clip: look.clip }} />
            {shots.map((s, i) => <Stage key={i} n={n} pose={s.pose} panel={panelOf(n, s.pose)} alpha={alpha} look={merge(s.look, look)} />)}
          </React.Fragment>
        );
      })}
      <Dust g={g} />
      <CutLight g={g} />
      {TIMING.scenes.map(({ n, from, to }) => (g >= from && g < to ? <React.Fragment key={n}>{TEXT[n](g)}</React.Fragment> : null))}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: "radial-gradient(ellipse 75% 60% at 50% 42%, transparent 55%, rgba(0,0,0,0.42) 100%)" }} />
      <Grain g={g} strength={0.13} />
      {out > 0 && <AbsoluteFill style={{ background: BLACK, opacity: out }} />}
      <Audio src={staticFile("audio/track.mp4")} />
    </AbsoluteFill>
  );
};
