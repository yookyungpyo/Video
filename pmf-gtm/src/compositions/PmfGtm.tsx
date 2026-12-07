import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { Box, Burst, Halftone, K, Page, Panel, Sticker } from "../components/Comic";
import { CFG } from "../config/scenes";
import { END, LAST, SCENE_T, TIMING, sceneAt } from "../data";
import { CAPTION, CREAM, INK, ORANGE, PANEL, PAPER, SANS, TEAL, TEAL_LIGHT, W, easeBack, easeExpo, easeIn, easeOut, fontCss, hit, pop, ramp } from "../theme";

export const Fonts: React.FC = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const done = () => continueRender(h);
    const fonts = (document as any).fonts;
    Promise.all([700, 800].map((w) => fonts.load(`${w} 40px "Pretendard"`, "가A?×✓"))).then(() => fonts.ready).then(done).catch(done);
  }, [h]);
  return <style dangerouslySetInnerHTML={{ __html: fontCss }} />;
};

const IN = 9;      // frames a panel takes to arrive

/** The caption box: the narration, one unit of meaning at a time, exactly when it is spoken. */
const Caption: React.FC<{ n: number; g: number }> = ({ n, g }) => {
  const ch = SCENE_T[n].chunks.filter((c) => g >= c.from).pop();
  if (!ch) return null;
  const s = 0.9 + 0.1 * ramp(g, ch.from, ch.from + 4, easeBack);
  return (
    <div style={{ position: "absolute", left: CAPTION.x, top: CAPTION.y, maxWidth: CAPTION.maxW, transform: `scale(${s.toFixed(4)})`, transformOrigin: "left center", opacity: ramp(g, ch.from, ch.from + 2) }}>
      <div style={{ position: "relative", display: "inline-block", background: PAPER, border: `6px solid ${INK}`, boxShadow: `9px 9px 0 ${INK}`, padding: "16px 28px", fontFamily: SANS, fontWeight: 800, fontSize: 50, lineHeight: 1.26, letterSpacing: "-0.025em", color: INK, wordBreak: "keep-all" }}>{ch.text}</div>
    </div>
  );
};

/** One scene: its panel (with the way it arrives), its keywords and its caption. g may be frozen for a scene that is leaving. */
const SceneView: React.FC<{ n: number; g: number; panelOnly?: boolean }> = ({ n, g, panelOnly }) => {
  const s = SCENE_T[n];
  const cfg = CFG[n];
  const k = g - s.from;
  const own = cfg.box?.(g) ?? {};
  let box: Box = { ...PANEL, rot: n % 2 ? -0.8 : 0.8, ...own };
  let alpha = 1, blur = 0;
  if (k < IN + 4) {
    if (s.enter === "punch") { const t = ramp(g, s.from, s.from + 7, easeExpo); box = { ...box, scale: (box.scale ?? 1) * (1.4 - 0.4 * t) }; blur = (1 - t) * 6; }
    if (s.enter === "slide") { const t = ramp(g, s.from, s.from + IN, easeBack); box = { ...box, x: box.x + (n % 2 ? 1 : -1) * 1120 * (1 - t), rot: (box.rot ?? 0) + (n % 2 ? 5 : -5) * (1 - t) }; blur = t < 1 ? 3 * (1 - t) : 0; }
    if (s.enter === "pop") { const t = pop(g, s.from, 1.5); box = { ...box, scale: (box.scale ?? 1) * (0.25 + 0.75 * t), rot: (box.rot ?? 0) - 9 * (1 - Math.min(1, t)) }; alpha = ramp(g, s.from, s.from + 2); }
  }
  // Instagram covers the top 350 px: however the panel arrives (scaled up, tilted), its top corners stay below y 358
  const tilt = Math.abs(((box.rot ?? 0) * Math.PI) / 180);
  const half = (box.scale ?? 1) * ((box.h / 2) * Math.cos(tilt) + (box.w / 2) * Math.sin(tilt));
  const over = 358 - (box.y + box.h / 2 - half);
  if (over > 0) box = { ...box, y: box.y + over };
  const next = SCENE_T[n + 1];
  return (
    <>
      <Panel n={n} box={box} pose={cfg.cam(g)} shadow={cfg.shadow} alpha={alpha} blur={blur} filter={cfg.filter?.(g)} fx={cfg.fx ? (p) => cfg.fx!(g, p) : undefined} />
      {s.enter === "halftone" && <Halftone box={PANEL} t={1 - ramp(g, s.from, s.from + 8)} color={n === 3 ? INK : ORANGE} />}
      {next?.enter === "halftone" && <Halftone box={PANEL} t={ramp(g, s.to - 6, s.to)} color={n + 1 === 3 ? INK : ORANGE} />}
      {cfg.tag && <div style={{ position: "absolute", left: PANEL.x + PANEL.w - 168, top: PANEL.y + PANEL.h - 46 }}><Sticker size={40} bg={cfg.tag === "PMF" ? TEAL : ORANGE} color={cfg.tag === "PMF" ? PAPER : INK} rot={3} pad="6px 18px" scale={pop(g, s.from + 8, 1.4)}>{cfg.tag}</Sticker></div>}
      {!panelOnly && cfg.keys(g)}
      {!panelOnly && <Caption n={n} g={g} />}
    </>
  );
};

/** The ending on black: four lines in rhythm, then PMF and GTM come from both sides and join. */
const Ending: React.FC<{ g: number }> = ({ g }) => {
  if (g < END.from - 4) return null;
  const sizes = [58, 78, 78, 86], cols = [CREAM, TEAL_LIGHT, ORANGE, CREAM];
  const gone = ramp(g, END.clear, END.clear + 7, easeIn);
  const j = END.join;
  const meet = ramp(g, j - 8, j, easeIn);
  const bang = hit(g, j, 12);
  return (
    <AbsoluteFill style={{ background: INK, opacity: ramp(g, END.from - 4, END.from + 3) }}>
      <div style={{ position: "absolute", inset: -40, backgroundImage: "radial-gradient(circle, rgba(246,236,210,0.07) 3px, transparent 3.6px)", backgroundSize: "22px 22px", transform: `translate(${((g * 0.25) % 22).toFixed(2)}px, 0) rotate(-8deg)` }} />
      <div style={{ position: "absolute", left: 489 - 430, top: 716 - 90 * gone, width: 860, display: "flex", flexDirection: "column", alignItems: "center", opacity: 1 - gone }}>
        {END.lines.map((l, i) => g >= l.frame && (
          <div key={i} style={{ fontFamily: SANS, fontWeight: 800, fontSize: sizes[i], lineHeight: 1.22, letterSpacing: "-0.025em", color: cols[i], whiteSpace: "pre", marginTop: i ? 14 : 0,
            transform: `scale(${(1.6 - 0.6 * ramp(g, l.frame, l.frame + 5, easeExpo)).toFixed(4)})`, opacity: ramp(g, l.frame, l.frame + 2) }}>{l.text}</div>
        ))}
      </div>
      {g >= j - 8 && (
        <div style={{ position: "absolute", inset: 0, transform: `translate(${(14 * bang * Math.sin(g * 2.4)).toFixed(1)}px, ${(10 * bang * Math.cos(g * 3.1)).toFixed(1)}px)` }}>
          <Burst cx={489} cy={880} r={150} fill={PAPER} stroke={PAPER} sw={0} scale={pop(g, j, 1.4) * (1 - 0.3 * ramp(g, j + 6, j + 20))} rot={g * 0.5} points={16} alpha={0.18 + 0.5 * bang} />
          <div style={{ position: "absolute", left: 84 - 760 * (1 - meet), top: 796 }}><K size={156} fill={TEAL_LIGHT} stroke={PAPER} sw={6} shadow={0} spacing="0.01em">PMF</K></div>
          <div style={{ position: "absolute", left: 578 + 760 * (1 - meet), top: 796 }}><K size={156} fill={ORANGE} stroke={PAPER} sw={6} shadow={0} spacing="0.01em">GTM</K></div>
          <div style={{ position: "absolute", left: 442, top: 818 }}><K size={116} fill={PAPER} stroke={INK} sw={0} shadow={0} scale={pop(g, j, 1.5)}>×</K></div>
          <div style={{ position: "absolute", left: 489 - 80 * ramp(g, j + 6, j + 16, easeExpo), top: 1010, width: 160 * ramp(g, j + 6, j + 16, easeExpo), height: 6, background: PAPER }} />
          <div style={{ position: "absolute", left: 489 - 430, top: 1044, width: 860, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 46, color: PAPER, whiteSpace: "pre", opacity: ramp(g, j + 8, j + 14),
            letterSpacing: `${(0.14 + 0.4 * (1 - ramp(g, j + 8, j + 22, easeOut))).toFixed(3)}em` }}>PLANNING × SELLING</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const PmfGtm: React.FC = () => {
  const g = useCurrentFrame();
  const n = sceneAt(g);
  const s = SCENE_T[n];
  const prev = n > 1 ? SCENE_T[n - 1] : null;
  const k = g - s.from;
  const turning = prev && s.enter === "page" && k < 14;            // the old page turns away over the new one (its free edge swings back, so it never grows into the top of the screen)
  const flip = turning ? ramp(g, s.from, s.from + 14, easeIn) : 0;
  const dots = n >= 8 && n <= 10 ? "rgba(255,122,26,0.2)" : "rgba(14,110,108,0.16)";
  return (
    <AbsoluteFill style={{ background: CREAM, overflow: "hidden" }}>
      <Fonts />
      <Page g={g} dot={dots} />
      {prev && !turning && s.enter !== "halftone" && k < IN && <SceneView n={prev.n} g={prev.to - 1} panelOnly />}
      <SceneView n={n} g={g} />
      {turning && (
        <div style={{ position: "absolute", inset: 0, transformOrigin: "0% 50%", transform: `perspective(2400px) rotateY(${(flip * 104).toFixed(2)}deg)`, backfaceVisibility: "hidden", overflow: "hidden", boxShadow: "30px 0 60px rgba(0,0,0,0.5)" }}>
          <Page g={prev!.to - 1} />
          <SceneView n={prev!.n} g={prev!.to - 1} />
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to right, rgba(23,19,15,${(0.5 * flip).toFixed(3)}), rgba(23,19,15,${(0.15 * flip).toFixed(3)}))` }} />
        </div>
      )}
      <Ending g={g} />
      <Audio src={staticFile("audio/track.mp4")} />
    </AbsoluteFill>
  );
};
export { LAST, TIMING };
