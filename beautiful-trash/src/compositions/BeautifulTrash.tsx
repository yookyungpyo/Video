import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Grain, Plate, Sweep } from "../components/Stage";
import { CFG } from "../config/scenes";
import { SCENE_T, sceneAt } from "../data";
import { BLACK, GOLD_LIGHT, PLATE, W, easeExpo, easeOut, fontCss, ramp } from "../theme";

export const Fonts: React.FC = () => <style>{fontCss}</style>;

/** One scene: the picture with the light inside it, light on top of it, the typography. */
const SceneView: React.FC<{ n: number; g: number; text?: boolean }> = ({ n, g, text = true }) => {
  const cfg = CFG[n], pose = cfg.cam(g);
  return (
    <>
      <Plate n={n} box={PLATE} pose={pose} layer="bg" look={cfg.look?.(g)}>{cfg.under ? (p) => cfg.under!(g, p) : undefined}</Plate>
      {cfg.over && <Plate n={n} box={PLATE} pose={pose} layer="fx">{(p) => cfg.over!(g, p)}</Plate>}
      {text && cfg.front(g)}
    </>
  );
};

export const BeautifulTrash: React.FC = () => {
  const g = useCurrentFrame();
  const n = sceneAt(g);
  const s = SCENE_T[n], prev = SCENE_T[n - 1], next = SCENE_T[n + 1], k = g - s.from;
  const a = CFG[n].shake?.(g) ?? 0;
  const style: React.CSSProperties = { position: "absolute", inset: 0, transform: a > 0.05 ? `translate(${(a * Math.sin(g * 2.3)).toFixed(1)}px, ${(a * 0.7 * Math.cos(g * 3.1)).toFixed(1)}px)` : undefined };
  let under: React.ReactNode = null, extra: React.ReactNode = null;
  if (prev && k < 12) {
    if (s.enter === "wipe") {                                    // the new scene opens from one side behind a thin line of gold light
      const t = ramp(g, s.from, s.from + 9, easeExpo), fromRight = n % 2 === 1;
      style.clipPath = fromRight ? `inset(0 0 0 ${((1 - t) * 100).toFixed(2)}%)` : `inset(0 ${((1 - t) * 100).toFixed(2)}% 0 0)`;
      if (t < 1) under = <div style={{ position: "absolute", inset: 0, opacity: 1 - 0.6 * t, clipPath: fromRight ? `inset(0 ${(t * 100).toFixed(2)}% 0 0)` : `inset(0 0 0 ${(t * 100).toFixed(2)}%)` }}><SceneView n={prev.n} g={prev.to - 1} /></div>;
      extra = t < 1 ? <div style={{ position: "absolute", left: (fromRight ? (1 - t) * W : t * W) - 1.5, top: PLATE.y, width: 3, height: 1230, background: GOLD_LIGHT, boxShadow: `0 0 22px 5px ${GOLD_LIGHT}`, opacity: 1 - t * t }} /> : null;
    }
    if (s.enter === "focus") {                                   // the old scene goes soft, the new one comes sharp
      const t = ramp(g, s.from, s.from + 10, easeOut);
      if (t < 1) style.filter = `blur(${((1 - t) * 18).toFixed(1)}px)`;
      style.opacity = ramp(g, s.from, s.from + 5);
      if (k < 5) under = <div style={{ position: "absolute", inset: 0, filter: `blur(${10 + k * 5}px)`, opacity: 1 - ramp(g, s.from, s.from + 5) }}><SceneView n={prev.n} g={prev.to - 1} /></div>;
    }
    if (s.enter === "sweep") extra = <Sweep t={ramp(g, s.from - 3, s.from + 11)} y={PLATE.y - 10} h={PLATE.h + 40} alpha={0.5} width={0.2} />;
    if (s.enter === "cut" && k < 3) extra = <div style={{ position: "absolute", left: 0, top: PLATE.y, width: W, height: PLATE.h, background: "#000", opacity: 0.55 * (1 - k / 3) }} />;   // a shutter blink
  }
  if (next?.enter === "focus" && g >= s.to - 4) style.filter = `blur(${(ramp(g, s.to - 4, s.to) * 10).toFixed(1)}px)`;
  if (next?.enter === "light" && g >= s.to - 6) style.opacity = 1 - ramp(g, s.to - 6, s.to - 1);              // a breath of dark before the spotlight comes back
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      {under}
      <div style={style}><SceneView n={n} g={g} /></div>
      {extra}
      <Grain g={g} />
    </AbsoluteFill>
  );
};
