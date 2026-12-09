import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Plate, place } from "../components/Stage";
import { CFG } from "../config/scenes";
import { IMAGES, SCENE_T, sceneAt } from "../data";
import { BG, CHAR, H, W, easeExpo, easeInOut, easeOut, fontCss, ramp } from "../theme";

export const Fonts: React.FC = () => <style>{fontCss}</style>;
const SHEET = 30;               // how far the sheet reaches up over the picture

/** One scene, complete: the backdrop of the picture continued over the whole screen, the picture, the typography. */
const SceneView: React.FC<{ n: number; g: number }> = ({ n, g }) => {
  const cfg = CFG[n], img = IMAGES[n], pose = cfg.cam(g), box = cfg.box;
  const p = place(n, pose, W, box.h);
  // the colours of the picture's own top and bottom edge, column by column, follow the camera
  const grad = (cols: string[]) => `linear-gradient(to right, ${cols.map((c, i) => `${c} ${(p.ox + ((i + 0.5) / cols.length) * p.wi).toFixed(0)}px`).join(", ")})`;
  const s = cfg.pulse?.(g) ?? 1;
  return (
    <AbsoluteFill style={{ background: BG }}>
      {/* above the picture its own backdrop goes on (the colours of its top edge, column by column), melting into the page colour */}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: box.y + 90, background: grad(img.top) }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: box.y + 20, background: `linear-gradient(to bottom, ${BG} 0%, ${BG} 30%, rgba(229,224,223,0) 100%)` }} />
      <div style={{ position: "absolute", inset: 0, transformOrigin: `50% ${box.y + box.h * 0.6}px`, transform: s !== 1 ? `scale(${s.toFixed(4)})` : undefined }}>
        <Plate n={n} box={box} pose={pose} src={cfg.src} fadeTop={80} fadeBottom={0}>{cfg.under ? (q) => cfg.under!(g, q) : undefined}</Plate>
      </div>
      {/* below it a cream sheet carries the words — the picture is cut by its edge, nothing is smeared or faded */}
      <div style={{ position: "absolute", left: 0, top: box.y + box.h - SHEET, width: W, bottom: 0, background: CHAR, borderRadius: "48px 48px 0 0", boxShadow: "0 -14px 44px rgba(60,50,40,0.10)" }} />
      {cfg.front(g)}
    </AbsoluteFill>
  );
};

/** a wash of warm light over the cut */
const Light: React.FC<{ a: number }> = ({ a }) => a <= 0.004 ? null : <AbsoluteFill style={{ background: "radial-gradient(circle at 55% 46%, #FFFFF2 0%, #FBFFC4 45%, rgba(251,255,196,0.55) 100%)", opacity: a }} />;

export const HumanVsAi: React.FC = () => {
  const g = useCurrentFrame();
  const n = sceneAt(g);
  const s = SCENE_T[n], prev = SCENE_T[n - 1], next = SCENE_T[n + 1], k = g - s.from;
  const D = 11;
  let cur: React.CSSProperties = {}, old: React.CSSProperties | null = null, oldOnTop = false, light = 0;
  if (prev && k < D) {
    const t = ramp(g, s.from, s.from + D, easeExpo);
    if (s.enter === "slide") { old = { transform: `translateX(${(-t * W).toFixed(1)}px)` }; cur = { transform: `translateX(${((1 - t) * W).toFixed(1)}px)` }; }
    if (s.enter === "slideUp") { old = { transform: `translateY(${(-t * H).toFixed(1)}px)` }; cur = { transform: `translateY(${((1 - t) * H).toFixed(1)}px)` }; }
    if (s.enter === "zoom") {                                  // through the old picture into the new one
      const u = ramp(g, s.from, s.from + 8, easeOut);
      old = { transform: `scale(${(1 + 0.4 * u).toFixed(4)})`, opacity: 1 - u, filter: `blur(${(u * 8).toFixed(1)}px)` }; oldOnTop = true;
      cur = { transform: `scale(${(0.84 + 0.16 * t).toFixed(4)})` };
    }
    if (s.enter === "scale") {                                 // the new scene opens out of the middle of the old one
      const u = ramp(g, s.from, s.from + D, easeInOut);
      old = {}; cur = { clipPath: `circle(${(60 + u * 1200).toFixed(0)}px at 50% 48%)`, transform: `scale(${(1.08 - 0.08 * u).toFixed(4)})` };
    }
    if (s.enter === "light") light = 1 - ramp(g, s.from, s.from + 10, easeOut);
  }
  if (next?.enter === "light" && g >= s.to - 5) light = ramp(g, s.to - 5, s.to);
  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <Fonts />
      {old && !oldOnTop && <AbsoluteFill style={old}><SceneView n={prev.n} g={prev.to - 1} /></AbsoluteFill>}
      <AbsoluteFill style={cur}><SceneView n={n} g={g} /></AbsoluteFill>
      {old && oldOnTop && <AbsoluteFill style={old}><SceneView n={prev.n} g={prev.to - 1} /></AbsoluteFill>}
      <Light a={light} />
    </AbsoluteFill>
  );
};
