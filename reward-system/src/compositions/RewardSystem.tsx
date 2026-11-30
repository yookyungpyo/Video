import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Grain } from "../components/Grain";
import { Look, Stage } from "../components/Stage";
import { CAM, CUT_IN, IRIS, LOOK, TEXT } from "../config/scenes";
import { CUE } from "../config/cues";
import { SCENE_T, TIMING } from "../data";
import { BLACK, IVORY, PANEL, STRIP, W, WHITE, easeIn, easeInOut, easeOut, fontCss, ramp, rand, twos } from "../theme";

const Fonts: React.FC = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const done = () => continueRender(h);
    const fonts = (document as any).fonts;
    Promise.all([700, 800, 900].map((w) => fonts.load(`${w} 40px "Pretendard"`, "가A?"))).then(() => fonts.ready).then(done).catch(done);
  }, [h]);
  return <style dangerouslySetInnerHTML={{ __html: fontCss }} />;
};

const SLIDE = 3;      // frames on each side of a film advance
const WHIP = 4;
const IRIS_F = 5;
const WIPE = 8;

/** When a scene is on screen and what the cut does to it. */
const cutLook = (n: number, g: number): { alpha: number; look: Look } => {
  const { from, to } = SCENE_T[n];
  const kin = CUT_IN[n], kout = CUT_IN[n + 1];
  let alpha = g >= from && g < to ? 1 : 0;
  const look: Look = {};
  const k = g - from;
  const rubber = (amp: number): [number, number] => {            // the frame lands like rubber
    const s = amp * Math.exp(-0.32 * k) * Math.cos(0.9 * k);
    return [1 + s * 0.5, 1 - s];
  };
  for (const [kind, half] of [["advance", SLIDE], ["whip", WHIP]] as const) {
    if (kin === kind && g >= from - half && g < from + half) { const t = ramp(g, from - half, from + half, easeInOut); alpha = 1; look.shiftX = (1 - t) * W; look.blur = kind === "whip" ? Math.sin(Math.PI * t) * 22 : 0; }
    if (kout === kind && g >= to - half && g < to + half) { const t = ramp(g, to - half, to + half, easeInOut); alpha = 1; look.shiftX = -t * W; look.blur = kind === "whip" ? Math.sin(Math.PI * t) * 22 : 0; }
  }
  if (kin === "iris" && g >= from) { const [x, y] = IRIS[n][1]; look.clip = `circle(${(ramp(g, from, from + IRIS_F + 2, easeOut) * 115).toFixed(1)}% at ${x * 100}% ${y * 100}%)`; }
  if (kout === "iris" && g >= to - IRIS_F) { const [x, y] = IRIS[n + 1][0]; look.clip = `circle(${((1 - ramp(g, to - IRIS_F, to, easeIn)) * 115).toFixed(1)}% at ${x * 100}% ${y * 100}%)`; }
  if (kin === "flash" && k >= 0 && k < 14) look.squash = rubber(0.09);
  if (kin === "slip" && k >= 0 && k < 5) look.shiftY = [-130, 70, -30, 10, 0][k];
  if (kin === "smash" && k >= 0 && k < 14) look.squash = rubber(0.13);
  if (kin === "wipe" && k >= 0 && k < WIPE) { const t = ramp(g, from, from + WIPE, easeOut); look.clip = `polygon(0 0, ${(t * 130).toFixed(1)}% 0, ${(t * 130 - 22).toFixed(1)}% 100%, 0 100%)`; }
  if (kout === "wipe" && g >= to && g < to + WIPE) alpha = 1;
  return { alpha, look };
};
const merge = (a: Look, b: Look): Look => ({
  ...a,
  boost: (a.boost ?? 1) * (b.boost ?? 1), blur: Math.max(a.blur ?? 0, b.blur ?? 0), shiftX: (a.shiftX ?? 0) + (b.shiftX ?? 0), shiftY: (a.shiftY ?? 0) + (b.shiftY ?? 0),
  light: a.light === undefined && b.light === undefined ? undefined : (a.light ?? 1) * (b.light ?? 1), clip: b.clip ?? a.clip, squash: b.squash ?? a.squash,
});

/** Film perforations above and below the picture; the strip jumps along when the film advances. */
const Perforations: React.FC<{ g: number }> = ({ g }) => {
  const p = twos(g);
  let x = -p * 1.5;
  for (const s of TIMING.scenes) {
    const kind = CUT_IN[s.n];
    if (kind === "advance" || kind === "whip") x -= ramp(g, s.from - 4, s.from + 4, easeInOut) * 540;
  }
  const fall = ramp(g, CUE.fall10 + 3, CUE.fall10 + 15, easeIn);
  if (fall >= 1) return null;
  const pitch = 90;
  const off = ((x % pitch) + pitch) % pitch;
  const holes = Array.from({ length: 14 }, (_, i) => i * pitch + off - pitch);
  const jit = (rand(p * 0.77) - 0.5) * 2;
  return (
    <div style={{ opacity: 1 - fall, transform: `translateY(${(fall * 300 + jit).toFixed(1)}px)` }}>
      {[STRIP.top, STRIP.bottom].map((y) => (
        <React.Fragment key={y}>
          {holes.map((hx, i) => <div key={i} style={{ position: "absolute", left: hx + 22, top: y + 4, width: 46, height: STRIP.h - 8, borderRadius: 7, background: IVORY, opacity: 0.2 }} />)}
        </React.Fragment>
      ))}
      <div style={{ position: "absolute", left: 0, top: PANEL.y - 4, width: W, height: 4, background: IVORY, opacity: 0.55 }} />
      <div style={{ position: "absolute", left: 0, top: PANEL.y + PANEL.h, width: W, height: 4, background: IVORY, opacity: 0.55 }} />
    </div>
  );
};

/** Light that belongs to a moment: a splice flash, the dust of the collapse. Only inside the picture window. */
const Flashes: React.FC<{ g: number }> = ({ g }) => {
  const T = SCENE_T;
  const flash = (at: number, len: number, peak: number) => (g >= at && g < at + len ? peak * (1 - ramp(g, at, at + len, easeOut)) : 0);
  const white = Math.max(flash(T[4].from, 4, 0.75), flash(T[8].from, 4, 0.8), flash(CUE.why1 + 3, 4, 0.4), flash(CUE.ask5, 4, 0.45), flash(CUE.fall10, 5, 0.8));
  if (white <= 0) return null;
  return <div style={{ position: "absolute", left: PANEL.x, top: PANEL.y, width: PANEL.w, height: PANEL.h, background: WHITE, opacity: white }} />;
};

export const RewardSystem: React.FC = () => {
  const g = useCurrentFrame();
  const p = twos(g);                       // the picture is animated on twos, like a 12 fps cartoon
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      {TIMING.scenes.map(({ n }) => {
        const { alpha, look } = cutLook(n, g);
        if (alpha <= 0) return null;
        return <Stage key={n} n={n} pose={CAM[n](p)} alpha={alpha} look={merge(LOOK[n](p), look)} />;
      })}
      {/* the corners of the picture are darker, as in an old print */}
      {g < CUE.fall10 + 4 && <div style={{ position: "absolute", left: PANEL.x, top: PANEL.y, width: PANEL.w, height: PANEL.h, background: "radial-gradient(ellipse 80% 90% at 50% 50%, transparent 55%, rgba(13,12,11,0.5) 100%)" }} />}
      <Flashes g={g} />
      <Perforations g={g} />
      {TIMING.scenes.map(({ n, from, to }) => (g >= from && g < to ? <React.Fragment key={n}>{TEXT[n](g)}</React.Fragment> : null))}
      <Grain g={g} />
      <Audio src={staticFile("audio/track.mp4")} />
    </AbsoluteFill>
  );
};
