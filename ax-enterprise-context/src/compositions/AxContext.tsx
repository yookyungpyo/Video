import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { Plate, place } from "../components/Stage";
import { Caption, Head } from "../components/Type";
import { CFG } from "../config/scenes";
import { IMAGES, SCENE_T, TIMING, cue, pages, sceneAt, topTone } from "../data";
import { BAND, CAP_Y, CX, DARK, H, LIME, SHEET_Y, W, WHITE, easeExpo, easeInOut, easeOut, fontCss, hit, mix, ramp } from "../theme";

export const Fonts: React.FC = () => <style>{fontCss}</style>;

/** One scene, everything above the sheet: the picture (or its objects) on its own backdrop, and the emphasis text. */
const SceneView: React.FC<{ n: number; g: number }> = ({ n, g }) => {
  const cfg = CFG[n];
  if (cfg.kind === "stage") {
    return (
      <AbsoluteFill style={{ background: "#8C867F" }}>
        <Img src={staticFile(cfg.bg!)} style={{ position: "absolute", left: -40, top: -30, width: W + 80, height: 1360, maxWidth: "none" }} />
        {cfg.stage!(g)}
        {cfg.front?.(g)}
      </AbsoluteFill>
    );
  }
  const img = IMAGES[n], pose = cfg.cam!(g), p = place(n, pose, W, BAND.h), tone = topTone(n);
  // the colours of the picture's own top and bottom edge, column by column, follow the camera
  const grad = (cols: string[]) => `linear-gradient(to right, ${cols.map((c, i) => `${c} ${(p.ox + ((i + 0.5) / cols.length) * p.wi).toFixed(0)}px`).join(", ")})`;
  return (
    <AbsoluteFill style={{ background: tone }}>
      {/* above the picture its own backdrop goes on (the colours of its top edge), melting into one tone further up */}
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: BAND.y + 90, background: grad(img.top) }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: BAND.y + 30, background: `linear-gradient(to bottom, ${tone} 0%, ${tone} 42%, transparent 100%)` }} />
      {/* behind the rounded corners of the sheet */}
      <div style={{ position: "absolute", left: 0, top: BAND.y + BAND.h - 6, width: W, height: 80, background: grad(img.bottom) }} />
      <Plate n={n} box={BAND} pose={pose} src={cfg.src} fadeTop={70} fadeBottom={0}>{cfg.under ? (q) => cfg.under!(g, q) : undefined}</Plate>
      {cfg.front?.(g)}
    </AbsoluteFill>
  );
};

/** Scene 6 → 7, chaos becomes order: the tangled lines straighten and settle where the layers are. */
const OrderLines: React.FC<{ g: number }> = ({ g }) => {
  const f = SCENE_T[7].from;
  if (g < f - 12 || g > f + 22) return null;
  const t = ramp(g, f - 4, f + 13, easeInOut), a = ramp(g, f - 12, f - 4) * (1 - ramp(g, f + 13, f + 22));
  const rows = [1083, 958, 833, 702];
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: a, filter: "drop-shadow(0 0 8px rgba(226,240,40,0.9))" }}>
      {rows.map((yr, i) => {
        const d = Array.from({ length: 61 }, (_, j) => {
          const s = j / 60, env = Math.sin(Math.PI * s) ** 0.6;
          const out = 0.35 + 0.65 * ramp(g, f - 12, f - 3, easeOut);              // they grow out of the knot
          const xt = 560 + (250 * Math.sin(2 * Math.PI * (1.5 + i * 0.5) * s + i * 1.3 + g * 0.05) * env + (s - 0.5) * 430) * out;
          const yt = 922 + (150 * Math.sin(2 * Math.PI * (2 + i * 0.5) * s + i * 2.1) * env + (i - 1.5) * 14) * out;
          const xs = 520 + s * 440, ys = yr;
          return `${j ? "L" : "M"}${mix(xt, xs, t).toFixed(1)} ${mix(yt, ys, t).toFixed(1)}`;
        }).join(" ");
        return <path key={i} d={d} fill="none" stroke={LIME} strokeWidth={mix(3, 7, t)} strokeLinecap="round" strokeLinejoin="round" />;
      })}
    </svg>
  );
};

/** a wash of lime-white light over a cut */
const Light: React.FC<{ a: number }> = ({ a }) => a <= 0.004 ? null : <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 42%, #FFFFF2 0%, #F6FFB0 45%, rgba(240,250,150,0.6) 100%)", opacity: a }} />;

/** The last card: the sheet has risen over everything; a small mark of the shared context, and the message. */
const Ending: React.FC<{ g: number }> = ({ g }) => {
  const at = cue(9, "end");
  if (g < at + 4) return null;
  const k = g - at, cx = 540, cy = 640;
  const nodes: [number, number][] = [[-92, -52], [92, -52], [-92, 52], [92, 52]];
  return (
    <AbsoluteFill style={{ transformOrigin: "50% 42%", transform: `scale(${(1 + 0.025 * ramp(g, at, TIMING.totalFrames)).toFixed(4)})` }}>
      <div style={{ position: "absolute", left: 0, top: 470, width: W, height: 900, background: "radial-gradient(closest-side, rgba(217,230,0,0.13), transparent)", opacity: ramp(g, at + 6, at + 24) }} />
      <svg width={W} height={860} style={{ position: "absolute", left: 0, top: 0, filter: "drop-shadow(0 0 10px rgba(226,240,40,0.7))" }}>
        {nodes.map(([x, y], i) => {
          const pr = ramp(g, at + 8 + i * 3, at + 18 + i * 3, easeOut);
          const t = ((k * 0.03 + i * 0.25) % 1);
          return (
            <g key={i}>
              <line x1={cx} y1={cy} x2={cx + x * pr} y2={cy + y * pr} stroke={LIME} strokeWidth={4} strokeLinecap="round" />
              {pr >= 1 && <circle cx={cx + x * t} cy={cy + y * t} r={4.5} fill={WHITE} opacity={Math.min(1, t * 6, (1 - t) * 6)} />}
              <circle cx={cx + x * pr} cy={cy + y * pr} r={11 * pr} fill={WHITE} />
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={24 * ramp(g, at + 4, at + 12, easeExpo) * (1 + 0.08 * Math.sin(k * 0.2))} fill={LIME} />
        <circle cx={cx} cy={cy} r={24 + 70 * ((k * 0.02) % 1)} fill="none" stroke={LIME} strokeWidth={2} opacity={0.6 * (1 - ((k * 0.02) % 1)) * ramp(g, at + 12, at + 20)} />
      </svg>
      {TIMING.ending.map((t, i) => <Head key={i} g={g} at={at + 6 + i * 4} kind="rise" y={772 + i * 108} size={i === 2 ? 76 : 80} color={WHITE} keyStyle="lime">{t}</Head>)}
      <div style={{ position: "absolute", left: CX - 60, top: 1112, width: 120 * ramp(g, at + 26, at + 40, easeOut), height: 6, borderRadius: 3, background: LIME, marginLeft: 60 - 60 * ramp(g, at + 26, at + 40, easeOut) }} />
    </AbsoluteFill>
  );
};

export const AxContext: React.FC = () => {
  const g = useCurrentFrame();
  const n = sceneAt(g);
  const s = SCENE_T[n], prev = SCENE_T[n - 1], next = SCENE_T[n + 1], k = g - s.from, cfg = CFG[n];
  const D = 11, UP = SHEET_Y + 60;
  let cur: React.CSSProperties = {}, old: React.CSSProperties | null = null, oldOnTop = false, light = 0;
  if (prev && k < D + 2) {
    const t = ramp(g, s.from, s.from + D, easeExpo);
    if (s.enter === "slide" && k < D) { old = { transform: `translateX(${(-t * W).toFixed(1)}px)` }; cur = { transform: `translateX(${((1 - t) * W).toFixed(1)}px)` }; }
    if (s.enter === "rise" && k < D) {                         // the old scene sinks behind the sheet (nothing passes through the top of the screen)
      const u = ramp(g, s.from, s.from + D, easeInOut);
      old = { transform: `translateY(${(u * UP).toFixed(1)}px)` }; oldOnTop = true;
      cur = { transformOrigin: "50% 0%", transform: `scale(${(1.07 - 0.07 * t).toFixed(4)})` };
    }
    if (s.enter === "zoom" && k < D) {                         // through the old picture into the new one
      const u = ramp(g, s.from, s.from + 8, easeOut);
      old = { transformOrigin: "50% 0%", transform: `scale(${(1 + 0.45 * u).toFixed(4)})`, opacity: 1 - u, filter: `blur(${(u * 8).toFixed(1)}px)` }; oldOnTop = true;   // scaled from the top edge: everything moves down, away from the top of the screen
      cur = { transformOrigin: "50% 0%", transform: `scale(${(1.12 - 0.12 * t).toFixed(4)})` };
    }
    if (s.enter === "iris" && k < D + 2) {                     // the new scene opens out of the middle of the old one
      const u = ramp(g, s.from, s.from + D + 2, easeInOut);
      old = {}; cur = { clipPath: `circle(${(50 + u * 1250).toFixed(0)}px at 56% 48%)`, transformOrigin: "56% 0%", transform: `scale(${(1.08 - 0.08 * u).toFixed(4)})` };
    }
    if (s.enter === "glitch" && k < 5) {                       // a broken cut: strips of the old scene hang on for a few frames
      const strips = [[380, 640], [700, 860], [960, 1120], [470, 540], [1040, 1100]].map(([a, b]) => `inset(${a}px 0 ${H - b}px 0)`), dx = [34, -46, 26, -18, 10];
      old = { clipPath: strips[k], transform: `translateX(${dx[k]}px)` }; oldOnTop = true;
      cur = { transform: `translateX(${[-30, 20, -12, 6, 0][k]}px) scale(1.07)` };            // a little larger, so no edge of the scene shows while it jumps
    }
    if (s.enter === "order" && k < D + 2) { old = {}; cur = { opacity: ramp(g, s.from, s.from + D + 2, easeInOut) }; }
    if (s.enter === "light") light = 1 - ramp(g, s.from, s.from + 10, easeOut);
  }
  if (next?.enter === "light" && g >= s.to - 5) light = ramp(g, s.to - 5, s.to);
  const end = cue(9, "end");
  const sheetY = mix(SHEET_Y, -80, ramp(g, end, end + 14, easeInOut));
  return (
    <AbsoluteFill style={{ background: DARK, overflow: "hidden" }}>
      <Fonts />
      {old && !oldOnTop && <AbsoluteFill style={old}><SceneView n={prev.n} g={prev.to - 1} /></AbsoluteFill>}
      <AbsoluteFill style={cur}><SceneView n={n} g={g} /></AbsoluteFill>
      {old && oldOnTop && <AbsoluteFill style={old}><SceneView n={prev.n} g={prev.to - 1} /></AbsoluteFill>}
      <OrderLines g={g} />
      <Light a={light} />
      {/* the dark sheet carries the narration; the picture is cut by its edge — nothing is smeared or faded */}
      <div style={{ position: "absolute", left: 0, top: sheetY, width: W, height: H + 200, background: DARK, borderRadius: "46px 46px 0 0", boxShadow: "0 -16px 50px rgba(30,25,18,0.28)" }}>
        <div style={{ position: "absolute", left: W / 2 - 34, top: 18, width: 68, height: 6, borderRadius: 3, background: LIME, opacity: 0.9 * (1 - ramp(g, end, end + 8)), transform: `scaleX(${(1 + 0.5 * hit(g, s.from + (s.cues.a ?? 0), 10)).toFixed(3)})` }} />
      </div>
      {g < end && pages(n, cfg.hide).map((pg, i) => <Caption key={`${n}-${i}`} g={g} segs={pg.segs} to={Math.min(pg.to, n === 9 ? end : pg.to)} y={CAP_Y} />)}
      {g < end && cfg.sheet?.(g)}
      <Ending g={g} />
    </AbsoluteFill>
  );
};
