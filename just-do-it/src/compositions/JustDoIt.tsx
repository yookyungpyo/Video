import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Plate } from "../components/Stage";
import { CFG } from "../config/scenes";
import { HITS, IMAGES, SCENE_T, sceneAt } from "../data";
import { easeExpo, fontCss, ramp, wobble } from "../theme";

export const Fonts: React.FC = () => <style>{fontCss}</style>;

export const JustDoIt: React.FC = () => {
  const g = useCurrentFrame();
  const n = sceneAt(g);
  const s = SCENE_T[n], cfg = CFG[n], img = IMAGES[n];
  const below = cfg.below ?? img.top, split = cfg.box.y + cfg.box.h * 0.72;
  // every "해." makes the whole screen spring once — the signature of the film
  const bounce = HITS.reduce((a, h) => a + (g >= h && g < h + 24 ? wobble(g, h) : 0), 0);
  const arrive = n > 1 ? ramp(g, s.from, s.from + 7, easeExpo) : 1;          // a new scene steps in from below, on the beat
  return (
    <AbsoluteFill style={{ background: img.top, overflow: "hidden" }}>
      <Fonts />
      <div style={{ position: "absolute", left: 0, top: split, width: "100%", bottom: 0, background: below }} />
      <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 50%", transform: `scale(${(1 + 0.03 * bounce).toFixed(4)}) translateY(${((1 - arrive) * 30).toFixed(1)}px)`, opacity: n > 1 ? ramp(g, s.from, s.from + 2) * 0.5 + 0.5 : 1 }}>
        <Plate n={n} box={cfg.box} pose={cfg.cam(g)} src={cfg.src} dy={cfg.dy?.(g) ?? 0}>{cfg.under ? (p) => cfg.under!(g, p) : undefined}</Plate>
        {cfg.front(g)}
      </div>
    </AbsoluteFill>
  );
};
