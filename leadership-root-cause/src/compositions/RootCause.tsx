import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Img, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Captions } from "../components/Captions";
import { Hud } from "../components/Hud";
import { PixelBox, Px, Sparkles } from "../components/Pixel";
import { Extra, Stage } from "../components/Stage";
import { CUES, FX, hudAt } from "../config/game";
import { MOTION, keysOf } from "../config/motion";
import { IMAGES, SCENE_T, TIMING, VOICE_SYNCED, sceneAt } from "../data";
import { BG, GOLD, GOLD_LIGHT, H, INK, MINT, PANEL, SAFE, SANS, TICKER, W, clamp, easeBack, fontCss } from "../theme";

const FontLoader: React.FC = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const done = () => continueRender(h);
    const fonts = (document as any).fonts;
    Promise.all([...[800, 900].map((w) => fonts.load(`${w} 40px "Pretendard"`, "가A")), fonts.load(`400 20px "Press Start 2P"`, "A0▶!")]).then(() => fonts.ready).then(done).catch(done);
  }, [h]);
  return <style dangerouslySetInnerHTML={{ __html: fontCss }} />;
};

// Pixel dissolve: the next picture appears block by block, in a scattered order, straight over the old one —
// the picture window is never covered or dark in between. The blocks that have just switched flash in the mode colour.
const GRID = { cols: 18, rows: 8 };
const BLOCKS = Array.from({ length: GRID.cols * GRID.rows }, (_, i) => ({ c: i % GRID.cols, r: Math.floor(i / GRID.cols), order: Math.abs((Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1) * 0.84 }));
const [CW, CH] = [PANEL.w / GRID.cols, PANEL.h / GRID.rows];
/** CSS mask (frame coordinates) made of the blocks that already show the next picture; null = none yet */
const dissolveMask = (p: number): React.CSSProperties | null => {
  const on = BLOCKS.filter((b) => p >= b.order);
  if (!on.length) return null;
  const image = on.map(() => "linear-gradient(#000,#000)").join(",");
  const position = on.map((b) => `${Math.floor(b.c * CW)}px ${PANEL.y + Math.floor(b.r * CH)}px`).join(",");
  const size = `${Math.ceil(CW) + 1}px ${Math.ceil(CH) + 1}px`;
  return { WebkitMaskImage: image, maskImage: image, WebkitMaskPosition: position, maskPosition: position, WebkitMaskSize: size, maskSize: size, WebkitMaskRepeat: "no-repeat", maskRepeat: "no-repeat" };
};
const PixelDissolve: React.FC<{ p: number; color: string }> = ({ p, color }) => {
  if (p <= 0 || p >= 1) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: PANEL.y, width: W, height: PANEL.h, overflow: "hidden" }}>
      {BLOCKS.filter((b) => p >= b.order && p - b.order < 0.1).map((b) => (
        <div key={`${b.c}-${b.r}`} style={{ position: "absolute", left: Math.floor(b.c * CW), top: Math.floor(b.r * CH), width: Math.ceil(CW) + 1, height: Math.ceil(CH) + 1, background: color, opacity: 0.85 * (1 - (p - b.order) / 0.1) }} />
      ))}
    </div>
  );
};

/** Game mode change: mint bars close over the screen (inside the safe area), the mode's name flashes, they open again. */
const ModeWipe: React.FC<{ p: number; g: number }> = ({ p, g }) => {
  if (p <= 0 || p >= 1) return null;
  const rows = 14;
  const h = (SAFE.bottom - SAFE.top) / rows;
  const k = p < 0.5 ? p * 2 : (1 - p) * 2;
  return (
    <div style={{ position: "absolute", left: 0, top: SAFE.top, width: W, height: SAFE.bottom - SAFE.top, overflow: "hidden" }}>
      {Array.from({ length: rows }, (_, i) => {
        const wFrac = interpolate(k, [(i % 7) * 0.05, (i % 7) * 0.05 + 0.6], [0, 1], clamp);
        return <div key={i} style={{ position: "absolute", top: i * h - 1, height: h + 2, width: W * wFrac, [(i % 2 === 0) === (p < 0.5) ? "left" : "right"]: 0, background: i % 2 ? MINT : "#2FBF94" } as React.CSSProperties} />;
      })}
      {k > 0.8 && (
        <div style={{ position: "absolute", left: 0, width: W - 90, top: (SAFE.bottom - SAFE.top) / 2 - 60, textAlign: "center", opacity: Math.floor(g / 3) % 2 ? 1 : 0.75 }}>
          <Px size={46} color={INK} style={{ textShadow: "none" }}>CAUSE MODE</Px>
        </div>
      )}
    </div>
  );
};

export const RootCause: React.FC = () => {
  const g = useCurrentFrame();
  const total = TIMING.totalFrames;
  const hud = hudAt(g);
  const into = (i: number) => {
    const m = MOTION[i];
    if (!m) return 0;
    const f = SCENE_T[m.n].from;
    return m.enter.frames ? interpolate(g, [f - m.enter.frames / 2, f + m.enter.frames / 2], [0, 1], clamp) : g >= f ? 1 : 0;
  };
  let dissolve = 0, mode = 0;
  const scenes = MOTION.map((m, i) => {
    const t = SCENE_T[m.n];
    const next = MOTION[i + 1];
    if (g < t.from - m.enter.frames / 2 - 1 || g > t.to + (next ? next.enter.frames / 2 : 0) + 1) return null;
    const p = into(i);
    if (p > 0 && p < 1) { if (m.enter.kind === "pixel") dissolve = p; if (m.enter.kind === "mode") mode = p; }
    let extra: Extra | undefined;
    if (m.n === 1) extra = { light: interpolate(g, [0, 3, 5, 8], [0, 1.5, 0.6, 1], clamp) };      // the screen switches on
    if (m.enter.kind === "pixel" && p < 1) {                         // block by block over the scene before
      const mask = dissolveMask(p);
      if (!mask) return null;
      return <AbsoluteFill key={m.n} style={mask}><Stage n={m.n} g={g} keys={keysOf(m.n)} fx={FX[m.n]?.(g)} /></AbsoluteFill>;
    }
    const alpha = m.enter.kind === "mode" ? (p >= 0.5 ? 1 : 0) : p;  // mode change: swapped while the wipe covers the screen
    return <Stage key={m.n} n={m.n} g={g} keys={keysOf(m.n)} alpha={alpha} extra={extra} fx={FX[m.n]?.(g)} />;
  });
  const now = sceneAt(g);
  const bgSwap = interpolate(g, [SCENE_T[now].from, SCENE_T[now].from + 10], [0, 1], clamp);
  const bg = (n: number, a: number) => <Img key={n} src={staticFile(IMAGES[n].file)} style={{ position: "absolute", left: (W - H * IMAGES[n].aspect) / 2, top: 0, width: H * IMAGES[n].aspect, height: H, maxWidth: "none", opacity: a, filter: "blur(46px) brightness(0.3) saturate(1.15)" }} />;
  const clear = CUES.stageClear();
  const banner = interpolate(g, [clear, clear + 9], [0, 1], { ...clamp, easing: easeBack });
  return (
    <AbsoluteFill style={{ background: BG }}>
      <FontLoader />
      {/* background: the current scene, enlarged, blurred and darkened — it is all there is outside the safe area */}
      {now > 1 && bgSwap < 1 && bg(now - 1, 1)}
      {bg(now, now > 1 ? bgSwap : 1)}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 60% at 50% 50%, rgba(11,10,28,0.25), rgba(11,10,28,0.8) 100%)" }} />

      {/* the picture window */}
      <div style={{ position: "absolute", left: 0, top: PANEL.y - 8, width: W, height: PANEL.h + 16, background: INK }} />
      {scenes}
      <PixelDissolve p={dissolve} color={hud.accent} />
      {/* CRT scan lines and a slight vignette — kept faint so the picture stays readable */}
      <div style={{ position: "absolute", left: 0, top: PANEL.y, width: W, height: PANEL.h, pointerEvents: "none", opacity: 0.16, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.9) 0px, rgba(0,0,0,0.9) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 4px)" }} />
      <div style={{ position: "absolute", left: 0, top: PANEL.y, width: W, height: PANEL.h, boxShadow: "inset 0 0 60px rgba(7,6,26,0.55)" }} />
      <div style={{ position: "absolute", left: 0, top: PANEL.y - 8, width: W, height: 6, background: hud.accent, boxShadow: `0 0 14px ${hud.accent}` }} />
      <div style={{ position: "absolute", left: 0, top: PANEL.y + PANEL.h + 2, width: W, height: 6, background: hud.accent, boxShadow: `0 0 14px ${hud.accent}` }} />

      <Hud g={g} s={hud} />
      <Captions g={g} />

      {/* stage clear */}
      {g >= clear && (
        <>
          <PixelBox frame={GOLD} fill="solid" style={{ left: TICKER.x, top: TICKER.y - 14, width: TICKER.w, height: TICKER.h + 28, transform: `scale(${banner})` }} inner={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 22 }}>
            <Px size={28} color={GOLD_LIGHT}>★</Px>
            <Px size={40} color={Math.floor(g / 5) % 2 ? GOLD : GOLD_LIGHT}>STAGE CLEAR!</Px>
            <Px size={28} color={GOLD_LIGHT}>★</Px>
          </PixelBox>
          <Sparkles g={g} x={TICKER.x + TICKER.w / 2} y={TICKER.y + 10} spread={[TICKER.w / 2, 70]} count={22} seed={91} strength={banner} rise={120} />
        </>
      )}
      <ModeWipe p={mode} g={g} />

      <AbsoluteFill style={{ background: "#000", opacity: interpolate(g, [0, 5], [1, 0], clamp) }} />
      <AbsoluteFill style={{ background: "#000", opacity: interpolate(g, [total - 20, total - 2], [0, 1], clamp) }} />
      {!VOICE_SYNCED && (
        <div style={{ position: "absolute", left: 90, top: 460, padding: "10px 18px", borderRadius: 10, background: "rgba(150,30,30,0.92)", color: "#fff", fontFamily: SANS, fontWeight: 700, fontSize: 30 }}>
          무음 미리보기 · 임시 타이밍 (내레이션 필요)
        </div>
      )}
      <Audio src={staticFile("audio/track.mp4")} />
    </AbsoluteFill>
  );
};
