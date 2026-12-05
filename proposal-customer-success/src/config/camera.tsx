import React from "react";
import { SCENE_T } from "../data";
import { Look, Panel, Placement, Pose, panelOf, track } from "../components/Stage";
import { ORANGE, easeExpo, easeIn, easeInOut, easeOut, easeSine, linear, ramp, rand } from "../theme";
import { CUE, HIT } from "./cues";

// One entry per scene: where the camera is (CAM) and what happens to the picture (LOOK). g is the global frame.
// The words are in subtitles.tsx.
//
// The idea of the film is in the light: what is ours (capabilities, methods, tasks) is grey — the picture is
// drained of colour until the key sentence lands (HIT); then the orange comes on.
const S = SCENE_T;
/** camera pose: zoom (1 = the whole picture across the full width) and the point of the picture at the centre */
const P = (z: number, x: number, y: number): Pose => ({ z, x, y });

// ------------------------------------------------------------------ camera ----
export const CAM: Record<number, (g: number) => Pose> = {
  // a fast push in on the question mark, then it keeps creeping
  1: (g) => track(g, [[0, P(1.0, 0.5, 0.5)], [11, P(1.2, 0.54, 0.43), easeExpo], [S[1].to, P(1.3, 0.54, 0.4), linear]]),
  // from the grey blocks along the arrow to the door, then fast in on the summit
  2: (g) => track(g, [[S[2].from, P(1.72, 0.29, 0.6)], [HIT[2] - 16, P(1.8, 0.29, 0.58), linear], [HIT[2] + 3, P(1.42, 0.7, 0.52), easeInOut], [HIT[2] + 20, P(1.86, 0.8, 0.36), easeExpo], [S[2].to, P(1.96, 0.8, 0.35), linear]]),
  // close on the checklist, a fast pan to the gift, then slowly closer
  3: (g) => track(g, [[S[3].from, P(1.84, 0.27, 0.5)], [HIT[3] - 7, P(1.74, 0.28, 0.56), easeSine], [HIT[3] + 5, P(1.5, 0.75, 0.47), easeInOut], [S[3].to, P(1.7, 0.75, 0.45), easeOut]]),
  // the gears, then forward along the road and into the city
  4: (g) => track(g, [[S[4].from, P(1.76, 0.28, 0.62)], [CUE.road4, P(1.84, 0.28, 0.62), linear], [HIT[4] + 4, P(1.5, 0.66, 0.62), easeInOut], [HIT[4] + 30, P(1.9, 0.78, 0.42), easeOut], [S[4].to, P(1.98, 0.78, 0.4), linear]]),
  // close on the puzzle; with the flash, the trophy
  5: (g) => g < HIT[5]
    ? track(g, [[S[5].from, P(1.7, 0.29, 0.5)], [HIT[5], P(1.9, 0.3, 0.52), linear]])
    : track(g, [[HIT[5], P(1.75, 0.75, 0.4)], [HIT[5] + 12, P(1.45, 0.75, 0.42), easeExpo], [S[5].to, P(1.6, 0.75, 0.4), linear]]),
  // from his back slowly out to the whole city
  6: (g) => track(g, [[S[6].from, P(1.6, 0.52, 0.42)], [S[6].to - 6, P(1.0, 0.5, 0.5), easeSine]]),
};
export const PANEL = (n: number, g: number): Panel => panelOf(n, CAM[n](g));

// ------------------------------------------------------------------ light ----
/** a soft light at a point of the picture */
const glow = (p: Placement, x: number, y: number, r: number, a: number, color = ORANGE) => {
  if (a <= 0.003) return null;
  const [cx, cy] = p.P(x, y);
  const rr = r * p.wi;
  return <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", mixBlendMode: "screen", opacity: Math.min(1, a),
    background: `radial-gradient(circle, ${color} 0%, ${color}66 35%, transparent 70%)` }} />;
};
/** a lit frame around a box of the picture (x0, y0, x1, y1) */
const frame = (p: Placement, box: number[], a: number, rx = 10) => {
  if (a <= 0.003) return null;
  const [l, t] = p.P(box[0], box[1]), [r, b] = p.P(box[2], box[3]);
  return <div style={{ position: "absolute", left: l, top: t, width: r - l, height: b - t, borderRadius: rx, mixBlendMode: "screen", opacity: Math.min(1, a), border: `3px solid ${ORANGE}`, boxShadow: `0 0 26px 4px ${ORANGE}aa, inset 0 0 22px 0 ${ORANGE}66` }} />;
};
/** a band of light that crosses the picture once (t 0 → 1) */
const sweep = (p: Placement, t: number, a = 0.8) => {
  if (t <= 0 || t >= 1) return null;
  const c = t * 150 - 25;
  return <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: p.hi, mixBlendMode: "screen", opacity: a,
    background: `linear-gradient(105deg, transparent ${(c - 22).toFixed(1)}%, ${ORANGE}99 ${(c - 6).toFixed(1)}%, #FFE9D6 ${c.toFixed(1)}%, ${ORANGE}99 ${(c + 6).toFixed(1)}%, transparent ${(c + 22).toFixed(1)}%)` }} />;
};
/** light that climbs the picture from the floor: everything above the line is still dark (t 0 → 1) */
const climb = (p: Placement, t: number) => {
  if (t >= 1) return null;
  const y = (1 - t) * 118 - 12;                             // % of the picture height, from below the floor to above the top
  return <div style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, background: `linear-gradient(to bottom, rgba(10,10,10,0.94) 0%, rgba(10,10,10,0.9) ${(y - 14).toFixed(1)}%, rgba(10,10,10,0) ${(y + 12).toFixed(1)}%)` }} />;
};
/** a glint that travels round a wheel — the gear seems to turn (the picture itself is not redrawn) */
const turn = (p: Placement, x: number, y: number, r: number, deg: number, a: number) => {
  const [cx, cy] = p.P(x, y);
  const rr = r * p.wi;
  const m = "radial-gradient(circle, transparent 0%, transparent 34%, #000 46%, #000 86%, transparent 100%)";
  return <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", mixBlendMode: "screen", opacity: a, transform: `rotate(${deg.toFixed(2)}deg)`, WebkitMaskImage: m, maskImage: m,
    background: "conic-gradient(from 0deg, rgba(255,255,255,0) 0deg, rgba(255,236,214,0.5) 22deg, rgba(255,255,255,0) 50deg, rgba(255,255,255,0) 120deg, rgba(255,236,214,0.34) 142deg, rgba(255,255,255,0) 170deg, rgba(255,255,255,0) 240deg, rgba(255,236,214,0.42) 262deg, rgba(255,255,255,0) 290deg)" }} />;
};
/** a few sparks drifting up around a point — held back */
const sparks = (p: Placement, x: number, y: number, r: number, g: number, a: number) => {
  if (a <= 0.01) return null;
  const [cx, cy] = p.P(x, y);
  return (
    <>
      {Array.from({ length: 22 }, (_, i) => {
        const ang = rand(i + 5) * Math.PI * 2;
        const life = ((g * (0.012 + 0.016 * rand(i + 11)) + rand(i + 2)) % 1);
        const d = (0.35 + 0.65 * rand(i + 7)) * r * p.wi * (0.55 + 0.6 * life);
        const size = 3 + 5 * rand(i + 23);
        return <div key={i} style={{ position: "absolute", left: cx + Math.cos(ang) * d - size / 2, top: cy + Math.sin(ang) * d * 0.8 - life * 70 - size / 2, width: size, height: size, borderRadius: "50%", background: "#FFD2A6",
          opacity: a * Math.sin(Math.PI * life) * (0.4 + 0.6 * rand(i + 31)), filter: "blur(1px)", mixBlendMode: "screen" }} />;
      })}
    </>
  );
};
/** grey before the key sentence, colour on it (with a short over-shoot of light) */
const turnOn = (g: number, n: number, grey = 0.22, dim = 0.8) => {
  const t = ramp(g, HIT[n] - 2, HIT[n] + 6, easeOut);
  const flash = g >= HIT[n] ? 1 - ramp(g, HIT[n], HIT[n] + 16, easeOut) : 0;
  return { t, flash, filter: `saturate(${(grey + (1.12 - grey) * t).toFixed(3)}) brightness(${(dim + (1.04 - dim) * t + 0.24 * flash).toFixed(3)})` };
};
/** a pulse of light every two beats, counted from `from` */
const beatPulse = (g: number, from: number) => Math.exp(-((((g - from) % 30) + 30) % 30) / 9);

const BLOCKS2 = [[0.16, 0.3, 0.37, 0.5], [0.1, 0.47, 0.42, 0.67], [0.06, 0.66, 0.43, 0.88]];
const CHECKS3 = [[0.145, 0.375, 0.205, 0.455], [0.155, 0.5, 0.215, 0.58], [0.165, 0.62, 0.225, 0.705]];

export const LOOK: Record<number, (g: number) => Look> = {
  // the orange light comes on from the floor upwards; a hit of light with "무엇일까?"
  1: (g) => {
    const hit = Math.max(1 - ramp(g, 0, 14, easeOut), g >= CUE.ask1 ? 1 - ramp(g, CUE.ask1, CUE.ask1 + 16, easeOut) : 0);
    const pulse = 0.5 + 0.5 * Math.sin(g / 7);
    return { boost: 1 + 0.05 * hit, blur: (1 - ramp(g, 0, 8)) * 7, pivot: [0.62, 0.45], filter: `brightness(${(0.96 + 0.26 * hit).toFixed(3)}) saturate(${(0.9 + 0.25 * ramp(g, 8, 40)).toFixed(3)})`,
      overlay: (p) => <>{climb(p, ramp(g, 2, 34, easeInOut))}{glow(p, 0.63, 0.82, 0.2, 0.2 + 0.2 * pulse + 0.5 * hit)}{glow(p, 0.62, 0.36, 0.36, ramp(g, 22, 44) * (0.12 + 0.1 * pulse) + 0.3 * hit)}{sweep(p, (g - 64) / 24, 0.45)}</> };
  },
  // the blocks one by one, grey; on the hit the door and the mountain light up
  2: (g) => {
    const on = turnOn(g, 2);
    return { filter: on.filter, boost: 1 + 0.04 * on.flash, pivot: [0.8, 0.4],
      blur: g > HIT[2] - 14 && g < HIT[2] + 4 ? 7 * Math.sin(Math.PI * ramp(g, HIT[2] - 14, HIT[2] + 4)) : g < HIT[2] + 20 ? 5 * (1 - ramp(g, HIT[2] + 4, HIT[2] + 20)) : 0,
      overlay: (p) => (
        <>
          {BLOCKS2.map((b, i) => { const k = g - CUE.blocks2[i]; return <React.Fragment key={i}>{frame(p, b, k < 0 ? 0 : 0.95 * Math.exp(-k / 9) * (1 - on.t), 8)}</React.Fragment>; })}
          {glow(p, 0.82, 0.3, 0.3, on.t * (0.22 + 0.1 * beatPulse(g, HIT[2])) + 0.5 * on.flash, "#FFC79A")}
          {sweep(p, (g - HIT[2] - 22) / 18, 0.5)}
        </>
      ) };
  },
  // the boxes are ticked one by one; then the gift, and its light spreads
  3: (g) => {
    const on = turnOn(g, 3);
    const spread = ramp(g, HIT[3], HIT[3] + 70, easeOut);
    return { filter: on.filter, boost: 1 + 0.035 * on.flash, pivot: [0.75, 0.5], blur: g > HIT[3] - 8 && g < HIT[3] + 6 ? 18 * Math.sin(Math.PI * ramp(g, HIT[3] - 8, HIT[3] + 6)) : 0,
      overlay: (p) => (
        <>
          {CHECKS3.map((b, i) => { const k = g - CUE.checks3[i]; return <React.Fragment key={i}>{frame(p, b, k < 0 ? 0 : (0.35 + 0.65 * Math.exp(-k / 7)) * (1 - on.t), 6)}</React.Fragment>; })}
          {glow(p, 0.75, 0.42, 0.2 + 0.26 * spread, on.t * (0.34 + 0.12 * beatPulse(g, HIT[3])) + 0.4 * on.flash, "#FFB57A")}
          {sparks(p, 0.75, 0.3, 0.2, g, 0.5 * on.t)}
        </>
      ) };
  },
  // the gears seem to turn; the road leads into the city, and a sweep of light crosses on "변화된 미래"
  4: (g) => {
    const on = turnOn(g, 4);
    const k = g - S[4].from;
    return { filter: on.filter, boost: 1 + 0.04 * on.flash, pivot: [0.78, 0.42], blur: g > CUE.road4 && g < HIT[4] + 10 ? 9 * Math.sin(Math.PI * ramp(g, CUE.road4, HIT[4] + 10)) : 0,
      overlay: (p) => (
        <>
          {turn(p, 0.115, 0.5, 0.15, k * 1.6, 0.9 * (1 - on.t))}{turn(p, 0.255, 0.7, 0.115, -k * 2.1 + 40, 0.9 * (1 - on.t))}
          {glow(p, 0.63, 0.55, 0.18 + 0.2 * ramp(g, HIT[4], HIT[4] + 60), on.t * (0.3 + 0.1 * beatPulse(g, HIT[4])) + 0.45 * on.flash, "#FFC79A")}
          {sweep(p, (g - HIT[4] - 2) / 20, 0.85)}{sweep(p, (g - HIT[4] - 62) / 26, 0.35)}
        </>
      ) };
  },
  // the piece goes in (a small jolt, a glow); a flash, and the trophy with a few sparks
  5: (g) => {
    const on = turnOn(g, 5, 0.3, 0.84);
    const snap = g >= CUE.snap5 ? 1 - ramp(g, CUE.snap5, CUE.snap5 + 12, easeOut) : 0;
    return { filter: on.filter, boost: 1 + 0.045 * snap + 0.05 * on.flash, pivot: g < HIT[5] ? [0.3, 0.52] : [0.75, 0.42], blur: g >= HIT[5] && g < HIT[5] + 8 ? 8 * (1 - ramp(g, HIT[5], HIT[5] + 8)) : 0,
      shiftX: g < CUE.snap5 && g >= CUE.snap5 - 8 ? -10 * easeIn(ramp(g, CUE.snap5 - 8, CUE.snap5)) : 0,
      overlay: (p) => (
        <>
          {glow(p, 0.3, 0.52, 0.16, (1 - on.t) * (0.16 + 0.12 * Math.sin(g / 5) ** 2) + 0.8 * snap)}
          {glow(p, 0.75, 0.36, 0.3, on.t * (0.26 + 0.12 * beatPulse(g, HIT[5])) + 0.5 * on.flash, "#FFC27A")}
          {sparks(p, 0.75, 0.36, 0.26, g, 0.55 * on.t)}
        </>
      ) };
  },
  // the sun behind him grows; a slow breath of light on "자신의 성공"
  6: (g) => {
    const t = ramp(g, HIT[6] - 4, HIT[6] + 20, easeOut);
    const flash = g >= HIT[6] ? 1 - ramp(g, HIT[6], HIT[6] + 18, easeOut) : 0;
    return { filter: `saturate(${(0.82 + 0.3 * t).toFixed(3)}) brightness(${(0.9 + 0.12 * t + 0.18 * flash).toFixed(3)})`,
      overlay: (p) => <>{glow(p, 0.76, 0.7, 0.2 + 0.16 * t, 0.2 + 0.3 * t + 0.3 * flash, "#FFD3A6")}{sweep(p, (g - HIT[6] - 4) / 24, 0.4)}</> };
  },
};

// ------------------------------------------------------------------ cuts ----
// How each scene arrives (all between 0.2 and 0.4 s). through: a push through the picture · whip: a fast pan ·
// flash: orange light · rise: the picture slides up · bloom: light, then the picture
export type Cut = "through" | "whip" | "flash" | "rise" | "bloom";
export const CUT_IN: Record<number, Cut> = { 2: "through", 3: "whip", 4: "flash", 5: "rise", 6: "bloom" };
/** dust in the light, per scene (0–1) */
export const DUST: Record<number, number> = { 1: 0.5, 2: 0.3, 3: 0.3, 4: 0.3, 5: 0.35, 6: 0.6 };
