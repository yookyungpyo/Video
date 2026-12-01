import React from "react";
import { Img, staticFile } from "remotion";
import { IMAGES, SCENE_T } from "../data";
import { Look, Panel, Placement, Pose, fill, panelOf, place, track } from "../components/Stage";
import { AMBER, easeInOut, easeOut, easeSine, linear, ramp } from "../theme";
import { CUE } from "./cues";

// One entry per scene: where the camera is (CAM) and what happens to the picture (LOOK). g is the global frame.
// Every moment is tied to the narration through CUE. The words are in subtitles.tsx.
const S = SCENE_T;
/** camera pose; the zoom is given as a multiple of "the picture exactly fills the window" (1 = no closer than needed) */
const P = (n: number, m: number, x: number, y: number): Pose => ({ z: fill(n) * m, x, y });
/** camera pose with an absolute zoom (1 = the whole picture across the full width) */
const A = (z: number, x: number, y: number): Pose => ({ z, x, y });

// ------------------------------------------------------------------ camera ----
export const CAM: Record<number, (g: number) => Pose> = {
  // on the small worker first, then a tilt up along the question mark
  1: (g) => track(g, [[0, P(1, 1.27, 0.36, 0.8)], [26, P(1, 1.23, 0.37, 0.8), linear], [CUE.reward1 + 2, P(1, 1.05, 0.52, 0.4), easeInOut], [S[1].to, P(1, 1.11, 0.52, 0.42), linear]]),
  // a slow push in towards the worker in the light
  2: (g) => track(g, [[S[2].from, P(2, 1.0, 0.5, 0.5)], [S[2].to, P(2, 1.2, 0.5, 0.44), linear]]),
  // along the puzzle from left to right, worker after worker; then a step back for the piece that goes in
  3: (g) => track(g, [[S[3].from, P(3, 1.15, 0.29, 0.52)], [CUE.click3[0], P(3, 1.15, 0.7, 0.5), easeSine], [CUE.click3[1] + 4, P(3, 1.02, 0.56, 0.5), easeInOut], [S[3].to, P(3, 1.06, 0.57, 0.48), linear]]),
  // scene 4 is a sequence of four shots, one per room — see SHOTS below
  4: (g) => shot4(room4(g), g).pose,
  // a slow push in on the three at the laptop
  5: (g) => track(g, [[S[5].from, P(5, 1.0, 0.5, 0.5)], [S[5].to, P(5, 1.17, 0.53, 0.46), linear]]),
  // crane up: from the foot of the stairs to the light at the top
  6: (g) => track(g, [[S[6].from - 4, P(6, 1.26, 0.38, 0.62)], [CUE.chance6 + 18, P(6, 1.12, 0.6, 0.4), easeInOut], [S[6].to, P(6, 1.16, 0.62, 0.4), linear]]),
  // a slow pull out: he sits alone
  7: (g) => track(g, [[S[7].from, P(7, 1.22, 0.49, 0.44)], [S[7].to, P(7, 1.0, 0.47, 0.5), easeOut]]),
  // down through the rooms in the head, then far back until the whole outline is there
  8: (g) => track(g, [[S[8].from, P(8, 1.22, 0.47, 0.38)], [CUE.whole8 - 8, P(8, 1.18, 0.5, 0.6), easeSine], [CUE.whole8 + 46, A(1.0, 0.5, 0.5), easeInOut], [S[8].to, A(1.0, 0.5, 0.5)]]),
  // only the one on top — then back, and everyone who carried him is there
  9: (g) => track(g, [[S[9].from, P(9, 1.33, 0.515, 0.3)], [CUE.made9 - 8, P(9, 1.14, 0.515, 0.36), linear], [CUE.made9 + 58, A(1.0, 0.5, 0.5), easeInOut], [S[9].to, A(1.0, 0.5, 0.5)]]),
  // a slow push in on the two hands
  10: (g) => track(g, [[S[10].from, P(10, 1.06, 0.47, 0.47)], [CUE.turn10 + 20, P(10, 1.3, 0.47, 0.41), easeSine], [S[10].to, P(10, 1.34, 0.47, 0.41), linear]]),
};

/** the window of scene n at frame g (it closes when the camera pulls far back — scenes 8 and 9) */
export const PANEL = (n: number, g: number): Panel => panelOf(n, CAM[n](g));
/** lower edge of the picture window — the words of scenes 8 and 9 hang from it */
export const windowBottom = (n: number, g: number) => { const p = PANEL(n, g); return p.y + p.h; };

// ------------------------------------------------------------------ light ----
/** a soft light at a point of the picture */
const glow = (p: Placement, x: number, y: number, r: number, a: number, color = AMBER) => {
  if (a <= 0.003) return null;
  const [cx, cy] = p.P(x, y);
  const rr = r * p.wi;
  return <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", mixBlendMode: "screen", opacity: Math.min(1, a),
    background: `radial-gradient(circle, ${color} 0%, ${color}66 35%, transparent 70%)` }} />;
};
/** darkness over a band of the picture (x0, y0, x1, y1), soft above and below */
const band = (p: Placement, y0: number, y1: number, a: number, soft = 0.05) => {
  if (a <= 0.003) return null;
  const [, t] = p.P(0, y0 - soft), [, b] = p.P(0, y1 + soft);
  const f = (soft * 2 * p.hi) / (b - t) * 100;
  const m = `linear-gradient(to bottom, transparent 0%, #000 ${f.toFixed(1)}%, #000 ${(100 - f).toFixed(1)}%, transparent 100%)`;
  return <div style={{ position: "absolute", left: p.ox, top: t, width: p.wi, height: b - t, background: "rgb(7,4,2)", opacity: a, WebkitMaskImage: m, maskImage: m }} />;
};
/** everything dark except one box of the picture (a lit room); the edge of the light is soft */
const spot = (p: Placement, box: number[], a: number, lit: number, id: string) => {
  const [l, t] = p.P(box[0], box[1]), [r, b] = p.P(box[2], box[3]);
  return (
    <svg width={1080} height={760} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      <defs>
        <filter id={`soft-${id}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="26" /></filter>
        <mask id={`hole-${id}`} maskUnits="userSpaceOnUse" x={-200} y={-200} width={1480} height={1200}>
          <rect x={-200} y={-200} width={1480} height={1200} fill="#fff" />
          <rect x={l - 6} y={t - 6} width={r - l + 12} height={b - t + 12} rx={30} fill="#000" filter={`url(#soft-${id})`} />
        </mask>
      </defs>
      <rect x={-200} y={-200} width={1480} height={1200} fill={`rgba(8,5,3,${a.toFixed(3)})`} mask={`url(#hole-${id})`} />
      {lit > 0.003 && <rect x={l} y={t} width={r - l} height={b - t} rx={26} fill="#FFC470" opacity={0.3 * lit} filter={`url(#soft-${id})`} style={{ mixBlendMode: "screen" }} />}
    </svg>
  );
};
/** shafts of light falling from a point above the picture */
const rays = (p: Placement, x: number, y: number, a: number, g: number, angles: number[]) => {
  if (a <= 0.003) return null;
  const [ox, oy] = p.P(x, y);
  return (
    <div style={{ position: "absolute", inset: 0, mixBlendMode: "screen", opacity: a, filter: "blur(16px)" }}>
      {angles.map((deg, i) => {
        const th = (0.045 + 0.02 * ((i * 7) % 3)) * p.wi;
        const flick = 0.6 + 0.4 * Math.sin(g / (11 + i * 3) + i * 1.7);
        return <div key={i} style={{ position: "absolute", left: ox, top: oy - th / 2, width: p.hi * 1.5, height: th, transformOrigin: "0 50%", transform: `rotate(${deg}deg)`, opacity: flick,
          background: `linear-gradient(to right, rgba(255,214,150,0.75) 0%, rgba(255,179,71,0.32) 45%, transparent 100%)` }} />;
      })}
    </div>
  );
};
/** depth of field: everything soft except around one point of the picture (the same picture, blurred, with a hole) */
const focus = (p: Placement, n: number, x: number, y: number, r: number, blur: number, a = 1) => {
  if (a <= 0.003 || blur <= 0.05) return null;
  const m = `radial-gradient(ellipse ${(r * 100).toFixed(1)}% ${(r * 230).toFixed(1)}% at ${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%, transparent 0%, transparent 45%, #000 100%)`;
  return <Img src={staticFile(IMAGES[n].file)} style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, maxWidth: "none", opacity: a, filter: `blur(${blur.toFixed(2)}px)`, WebkitMaskImage: m, maskImage: m }} />;
};
/** a lamp that flickers on at frame `at`: 0 → 1 */
const lampOn = (g: number, at: number) => {
  const k = g - at;
  if (k < 0) return 0;
  if (k < 2) return 0.7;
  if (k < 4) return 0.25;
  return Math.min(1, 0.6 + 0.4 * ramp(k, 4, 12));
};

const WORKERS3: [number, number][] = [[0.14, 0.62], [0.21, 0.52], [0.33, 0.68], [0.38, 0.3], [0.57, 0.74], [0.68, 0.26], [0.8, 0.68], [0.88, 0.42]];
const HEAD8 = [0.0, 0.28, 0.55, 1.0];   // the rows of rooms inside the head (the two lowest go on together)

export const LOOK: Record<number, (g: number) => Look> = {
  // the question lands: a hit of light, then the question mark glows
  1: (g) => {
    const hit = 1 - ramp(g, 0, 18, easeOut);
    const pulse = 0.5 + 0.5 * Math.sin(g / 7);
    const ask = ramp(g, CUE.reward1 - 6, CUE.reward1 + 8);
    return { boost: 1 + 0.06 * hit, blur: (1 - ramp(g, 0, 8)) * 6, filter: `brightness(${(0.9 + 0.3 * hit + 0.14 * ask).toFixed(3)})`,
      overlay: (p) => <>{glow(p, 0.55, 0.38, 0.3, 0.1 + ask * (0.22 + 0.16 * pulse))}{glow(p, 0.5, 0.86, 0.14, g >= CUE.reward1 ? 0.8 * Math.exp(-(g - CUE.reward1) / 10) : 0, "#FFD79A")}</> };
  },
  // the light pours in: brighter with "이미", shafts from the upper right
  2: (g) => {
    const t = ramp(g, CUE.already2 - 4, CUE.benefit2 + 20, easeInOut);
    return { filter: `brightness(${(0.84 + 0.26 * t).toFixed(3)}) saturate(${(0.92 + 0.14 * t).toFixed(3)})`,
      overlay: (p) => <>{rays(p, 0.8, -0.12, 0.25 + 0.6 * t, g, [112, 124, 136, 148])}{glow(p, 0.5, 0.5, 0.26, 0.12 + 0.3 * t, "#FFD79A")}</> };
  },
  // a light walks along the workers with the pan; the piece clicks in
  3: (g) => {
    const walk = ramp(g, S[3].from + 3, CUE.click3[0] + 2) * (WORKERS3.length - 1);
    const hit = Math.max(...CUE.click3.map((f) => (g >= f ? 1 - ramp(g, f, f + 12, easeOut) : 0)));
    return { boost: 1 + 0.035 * hit, pivot: [0.57, 0.3], filter: hit > 0 ? `brightness(${(1 + 0.16 * hit).toFixed(3)})` : undefined,
      overlay: (p) => (
        <>
          {WORKERS3.map(([x, y], i) => <React.Fragment key={i}>{glow(p, x, y, 0.09, 0.5 * Math.max(0, 1 - Math.abs(walk - i) / 0.9) * (1 - ramp(g, CUE.click3[0], CUE.click3[0] + 8)))}</React.Fragment>)}
          {glow(p, 0.57, 0.26, 0.16, 0.75 * hit)}
        </>
      ) };
  },
  4: (g) => shot4(room4(g), g).look,
  // focus travels from the books at the right to the three at the laptop
  5: (g) => {
    const t = ramp(g, S[5].from + 4, S[5].from + 44, easeInOut);
    const grow = ramp(g, CUE.grow5 - 4, CUE.grow5 + 14);
    return { filter: `brightness(${(0.96 + 0.1 * grow).toFixed(3)})`,
      overlay: (p) => <>{focus(p, 5, 0.86 - 0.34 * t, 0.42, 0.2 + 0.06 * t, 5 - 1.5 * t)}{glow(p, 0.6, 0.6, 0.16, 0.34 * grow, "#FFD79A")}</> };
  },
  // the light at the top of the stairs grows
  6: (g) => {
    const t = ramp(g, S[6].from, CUE.chance6 + 24, easeInOut);
    const pulse = 0.5 + 0.5 * Math.sin(g / 6);
    return { filter: `brightness(${(0.88 + 0.13 * t).toFixed(3)})`,
      overlay: (p) => <>{glow(p, 0.76, 0.14, 0.2 + 0.16 * t, 0.08 + t * (0.26 + 0.1 * pulse), "#FFD79A")}{rays(p, 0.76, 0.1, 0.42 * t, g, [118, 140, 162])}{glow(p, 0.59, 0.2, 0.1, g >= CUE.chance6 + 6 ? 0.6 * Math.exp(-(g - CUE.chance6 - 6) / 10) : 0, "#FFD79A")}</> };
  },
  // darker, colder, quieter
  7: (g) => {
    const t = ramp(g, S[7].from - 2, S[7].from + 34, easeOut);
    return { filter: `saturate(${(1 - 0.58 * t).toFixed(3)}) brightness(${(1 - 0.3 * t).toFixed(3)})`,
      overlay: (p) => <div style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, opacity: 0.85 * t, background: "radial-gradient(ellipse 38% 62% at 49% 46%, transparent 0%, transparent 40%, rgba(5,4,4,0.82) 100%)" }} /> };
  },
  // the rooms in the head go on one after another; when the camera is far enough the whole head is there
  8: (g) => {
    const on = CUE.lights8.map((f) => lampOn(g, f));
    const whole = g >= CUE.outline8 ? 1 - ramp(g, CUE.outline8, CUE.outline8 + 22, easeOut) : 0;
    const hush = ramp(g, CUE.quiet8, S[8].to);
    return { filter: `brightness(${(1 + 0.22 * whole - 0.12 * hush).toFixed(3)})`,
      overlay: (p) => (
        <>
          {[0, 1, 2].map((i) => <React.Fragment key={i}>{band(p, HEAD8[i], HEAD8[i + 1], 0.82 * (1 - on[i]), 0.035)}</React.Fragment>)}
          {[[0.47, 0.14], [0.52, 0.42], [0.52, 0.76]].map(([x, y], i) => { const k = g - CUE.lights8[i]; return <React.Fragment key={i}>{glow(p, x, y, 0.2, k < 0 ? 0 : 0.6 * Math.exp(-k / 8), "#FFD79A")}</React.Fragment>; })}
          {glow(p, 0.48, 0.45, 0.42, 0.3 * whole, "#FFD79A")}
        </>
      ) };
  },
  // a single light on the one at the top; with "만들어 준 곳" the light reaches everyone below
  9: (g) => {
    const all = ramp(g, CUE.made9 - 4, CUE.made9 + 40, easeInOut);
    const hit = g >= CUE.made9 ? 1 - ramp(g, CUE.made9, CUE.made9 + 20, easeOut) : 0;
    const pulse = 0.5 + 0.5 * Math.sin(g / 6);
    return { filter: `brightness(${(0.92 + 0.14 * all + 0.14 * hit).toFixed(3)})`,
      overlay: (p) => (
        <>
          {band(p, 0.52, 1.06, 0.74 * (1 - all), 0.08)}
          {glow(p, 0.515, 0.2, 0.2, 0.2 + 0.12 * pulse)}
          {[[0.2, 0.72], [0.36, 0.64], [0.63, 0.72], [0.8, 0.72], [0.93, 0.74]].map(([x, y], i) => <React.Fragment key={i}>{glow(p, x, y, 0.1, 0.34 * ramp(g, CUE.made9 + 16 + i * 6, CUE.made9 + 30 + i * 6) * (1 - 0.5 * ramp(g, CUE.made9 + 50, CUE.made9 + 80)))}</React.Fragment>)}
          
        </>
      ) };
  },
  // warm light where the two hands meet
  10: (g) => {
    const t = ramp(g, CUE.hands10 - 6, CUE.turn10 + 26, easeInOut);
    const pulse = 0.5 + 0.5 * Math.sin(g / 8);
    return { filter: `brightness(${(0.94 + 0.12 * t).toFixed(3)}) saturate(${(1 + 0.08 * t).toFixed(3)})`,
      overlay: (p) => <>{glow(p, 0.47, 0.4, 0.13 + 0.07 * t, t * (0.5 + 0.14 * pulse), "#FFD79A")}</> };
  },
};

// ------------------------------------------------------------------ scene 4: room after room ----
const ROOMS4 = [
  { at: [0.33, 0.42], box: [0.19, 0.04, 0.45, 0.38] },     // upper left
  { at: [0.7, 0.42], box: [0.6, 0.05, 0.86, 0.38] },       // upper right
  { at: [0.3, 0.58], box: [0.11, 0.42, 0.39, 0.8] },       // lower left
  { at: [0.74, 0.58], box: [0.66, 0.44, 0.94, 0.82] },     // lower right
];
function room4(g: number) { let k = 0; CUE.rooms4.forEach((f, i) => { if (g >= f) k = i; }); return k; }
function shot4(k: number, g: number): Shot {
  const t0 = CUE.rooms4[k];
  const [x, y] = ROOMS4[k].at;
  const k0 = g - t0;
  return { pose: P(4, 1.19 + 0.06 * ramp(g, t0, t0 + 44), x, y),
    look: { overlay: (p) => spot(p, ROOMS4[k].box, 0.68 * ramp(g, t0 + (k === 0 ? 4 : 0), t0 + (k === 0 ? 16 : 1)), k0 < 0 ? 0 : 0.15 + 0.85 * Math.exp(-k0 / 7), `r${k}`) } };
}

export type Shot = { pose: Pose; look: Look };
/**
 * What is on screen for scene n: one shot — except in scene 4, where the next room opens over the previous one
 * through a mask (a wipe, a rounded window, a circle).
 */
export const SHOTS = (n: number, g: number): Shot[] => {
  if (n !== 4) return [{ pose: CAM[n](g), look: LOOK[n](g) }];
  const k = room4(g);
  const cur = shot4(k, g);
  const t = ramp(g, CUE.rooms4[k], CUE.rooms4[k] + 11, easeInOut);
  if (k === 0 || t >= 1) return [cur];
  // the next room opens over the previous one, starting from the room itself: a wipe, its own window, a circle
  const panel = panelOf(4, cur.pose);
  const q = place(4, cur.pose, panel);
  const [l, tp] = q.P(ROOMS4[k].box[0], ROOMS4[k].box[1]), [r, b] = q.P(ROOMS4[k].box[2], ROOMS4[k].box[3]);
  const u = 1 - t;
  const px = (v: number) => `${Math.max(0, v).toFixed(1)}px`;
  const clip = k === 1 ? `inset(0 ${(u * 100).toFixed(2)}% 0 0)`
    : k === 2 ? `inset(${px(tp * u)} ${px((1080 - r) * u)} ${px((panel.h - b) * u)} ${px(l * u)} round ${(30 * u + 0.1).toFixed(1)}px)`
    : `circle(${(60 + t * 1100).toFixed(1)}px at ${((l + r) / 2).toFixed(1)}px ${((tp + b) / 2).toFixed(1)}px)`;
  return [shot4(k - 1, g), { ...cur, look: { ...cur.look, clip } }];
};

// ------------------------------------------------------------------ cuts ----
// How each scene arrives. bloom: through light · page: a page turns · through: into the book · dissolve ·
// rise: the camera keeps climbing · dip: through darkness · cut: hard, on the hit
export type Cut = "bloom" | "page" | "through" | "dissolve" | "rise" | "dip" | "cut";
export const CUT_IN: Record<number, Cut> = { 2: "bloom", 3: "page", 4: "through", 5: "dissolve", 6: "rise", 7: "dip", 8: "dissolve", 9: "cut", 10: "bloom" };
/** dust in the light, per scene (0–1) */
export const DUST: Record<number, number> = { 1: 0.4, 2: 1, 3: 0.35, 4: 0.2, 5: 0.4, 6: 0.6, 7: 0.14, 8: 0.3, 9: 0.75, 10: 1 };

