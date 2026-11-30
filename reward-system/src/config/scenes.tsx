import React from "react";
import { SCENE_T, cue } from "../data";
import { Look, Placement, Pose, track } from "../components/Stage";
import { Box, Row, T, Typed } from "../components/Type";
import { IVORY, ORANGE, PANEL, SANS, WHITE, WORDS, easeBack, easeExpo, easeIn, easeInOut, easeOut, easeSine, linear, ramp, rand } from "../theme";
import { CUE } from "./cues";

// One entry per scene: where the camera is (CAM), what happens to the picture (LOOK) and which words appear (TEXT).
// g is the global frame. The picture functions are called "on twos" (12 fps) by the composition; the words run at 30.
const S = SCENE_T;
const P = (z: number, x: number, y: number): Pose => ({ z, x, y });
const X = WORDS.cx;
const O: React.CSSProperties = { color: ORANGE };

// ------------------------------------------------------------------ camera ----
export const CAM: Record<number, (g: number) => Pose> = {
  // quick push in on the worker, a jab at his face on "왜", back out for the question
  1: (g) => track(g, [[0, P(1.0, 0.5, 0.5)], [12, P(1.5, 0.5, 0.5), easeBack], [CUE.why1 - 2, P(1.62, 0.5, 0.5), linear], [CUE.why1 + 4, P(1.72, 0.55, 0.36), easeExpo],
    [CUE.again1 - 4, P(1.8, 0.55, 0.36), linear], [CUE.again1 + 12, P(1.25, 0.5, 0.5), easeInOut], [S[1].to, P(1.35, 0.5, 0.5), linear]]),
  // the scale: held a little closer, so that it can rock
  2: () => P(1.22, 0.5, 0.5),
  // the one who works → the one who rests
  3: (g) => track(g, [[S[3].from, P(1.55, 0.26, 0.5)], [CUE.pan3 - 8, P(1.62, 0.27, 0.5), linear], [CUE.pan3 + 10, P(1.62, 0.75, 0.42), easeInOut], [S[3].to, P(1.7, 0.76, 0.4), linear]]),
  // push in under the rock, then whip to the one walking away
  4: (g) => track(g, [[S[4].from, P(1.0, 0.5, 0.5)], [S[4].from + 16, P(1.58, 0.33, 0.48), easeOut], [CUE.pan4 - 5, P(1.7, 0.34, 0.5), linear], [CUE.pan4 + 5, P(1.62, 0.76, 0.45), easeInOut], [S[4].to, P(1.7, 0.77, 0.45), linear]]),
  // the boss, then one hand, then the other — and back out for the question
  5: (g) => track(g, [[S[5].from, P(1.0, 0.5, 0.5)], [CUE.card5 - 4, P(1.12, 0.5, 0.45), linear], [CUE.card5 + 6, P(1.8, 0.25, 0.78), easeBack], [CUE.stop5 - 3, P(1.88, 0.25, 0.78), linear],
    [CUE.stop5 + 5, P(1.8, 0.75, 0.78), easeInOut], [CUE.ask5 - 2, P(1.88, 0.75, 0.78), linear], [CUE.ask5 + 10, P(1.0, 0.5, 0.5), easeBack]]),
  // slowly closer to the one who has stopped trying
  6: (g) => track(g, [[S[6].from, P(1.15, 0.36, 0.5)], [S[6].to, P(1.68, 0.27, 0.48), easeSine]]),
  // along the belt, the way they walk
  7: (g) => track(g, [[S[7].from, P(1.6, 0.31, 0.58)], [S[7].to, P(1.6, 0.69, 0.58), linear]]),
  // the boss's face, hard — then down to the one he blames — then what is in his head
  8: (g) => track(g, [[S[8].from, P(1.0, 0.5, 0.5)], [S[8].from + 2, P(1.0, 0.5, 0.5)], [S[8].from + 9, P(1.75, 0.22, 0.32), easeExpo], [CUE.staff8 - 6, P(1.85, 0.22, 0.32), linear],
    [CUE.staff8 + 12, P(1.65, 0.47, 0.7), easeInOut], [CUE.system8 - 5, P(1.72, 0.47, 0.7), linear], [CUE.system8 + 12, P(1.5, 0.76, 0.38), easeInOut], [S[8].to, P(1.6, 0.76, 0.38), linear]]),
  // the wrong half, the right half, then both
  9: (g) => track(g, [[S[9].from, P(1.38, 0.3, 0.42)], [CUE.fair9 - 6, P(1.44, 0.3, 0.42), linear], [CUE.fair9 + 10, P(1.38, 0.72, 0.42), easeInOut], [S[9].to - 20, P(1.44, 0.72, 0.42), linear], [S[9].to - 4, P(1.0, 0.5, 0.5), easeInOut]]),
  // the ones who leave, then the building behind them
  10: (g) => track(g, [[S[10].from, P(1.62, 0.22, 0.7)], [CUE.crack10 - 12, P(1.7, 0.25, 0.7), linear], [CUE.crack10 + 16, P(1.3, 0.56, 0.4), easeInOut], [CUE.fall10, P(1.42, 0.56, 0.4), linear]]),
};

// ------------------------------------------------------------------ picture ----
/** a soft light at a point of the picture (window px) */
const glow = (p: Placement, x: number, y: number, r: number, color: string, a: number) => {
  if (a <= 0.003) return null;
  const [cx, cy] = p.P(x, y);
  const rr = r * p.wi;
  return <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", mixBlendMode: "screen", opacity: a,
    background: `radial-gradient(circle, ${color} 0%, ${color}77 35%, transparent 70%)` }} />;
};
/** an orange ring that springs open around a point */
const ring = (p: Placement, x: number, y: number, r: number, t: number, a = 1) => {
  if (t <= 0 || t >= 1) return null;
  const [cx, cy] = p.P(x, y);
  const rr = r * p.wi * (0.5 + 0.9 * easeOut(t));
  return <div style={{ position: "absolute", left: cx - rr, top: cy - rr, width: rr * 2, height: rr * 2, borderRadius: "50%", border: `${(10 * (1 - t) + 2).toFixed(1)}px solid ${ORANGE}`, opacity: a * (1 - t) }} />;
};
/** an orange frame that pulses around a rectangle of the picture */
const frame = (p: Placement, x: number, y: number, w: number, h: number, a: number, pulse: number) => {
  if (a <= 0) return null;
  const [cx, cy] = p.P(x, y);
  const [ww, hh] = [w * p.wi * (1 + 0.06 * pulse), h * p.hi * (1 + 0.06 * pulse)];
  return <div style={{ position: "absolute", left: cx - ww / 2, top: cy - hh / 2, width: ww, height: hh, border: `7px solid ${ORANGE}`, borderRadius: 10, opacity: a, boxShadow: `0 0 ${24 + 20 * pulse}px ${ORANGE}` }} />;
};
/** film weave: the frame never sits quite still */
const weave = (g: number): [number, number] => [(rand(g * 1.7) - 0.5) * 2.4, (rand(g * 2.3 + 5) - 0.5) * 2.4];
const add = (a: [number, number], b: [number, number]): [number, number] => [a[0] + b[0], a[1] + b[1]];
/** the lamp of the projector flickers */
const flick = (g: number) => 1 + (rand(g * 0.37 + 2) - 0.5) * 0.09;
/** a decaying swing, degrees */
const swing = (k: number, amp: number, freq = 0.5, damp = 0.06) => (k < 0 ? 0 : amp * Math.exp(-damp * k) * Math.cos(freq * k));
/** a musical note that floats up (window px), drawn — not taken from the picture */
const Note: React.FC<{ p: Placement; x: number; y: number; k: number; seed: number }> = ({ p, x, y, k, seed }) => {
  const life = 34;
  const t = ((k + seed * 13) % life) / life;
  if (k < 0) return null;
  const [cx, cy] = p.P(x + 0.03 * Math.sin(t * 6 + seed), y - 0.28 * t);
  const s = p.wi / 1080;
  return (
    <svg width={60 * s} height={70 * s} viewBox="0 0 60 70" style={{ position: "absolute", left: cx, top: cy, opacity: Math.sin(Math.PI * t), transform: `rotate(${(Math.sin(t * 9 + seed) * 14).toFixed(1)}deg)` }}>
      <ellipse cx={18} cy={56} rx={13} ry={10} fill="#111" /><rect x={27} y={8} width={6} height={50} fill="#111" /><path d="M27 8 L54 16 L54 30 L33 24 Z" fill="#111" />
    </svg>
  );
};
/** rubble and dust for the last scene (window px; drawn) */
const Rubble: React.FC<{ g: number; from: number; power: number }> = ({ g, from, power }) => {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 26; i++) {
    const born = from + Math.floor(rand(i * 3.1) * 50);
    const k = g - born;
    if (k < 0 || rand(i * 7.7) > power + 0.15) continue;
    const life = 16 + rand(i * 1.9) * 14;
    const kk = k % (life + 6);
    const x = 300 + rand(i * 5.3 + Math.floor(k / (life + 6))) * 620;
    const y = -20 + rand(i * 2.7) * 120 + 0.6 * kk * kk;
    const sz = 8 + rand(i * 9.1) * 20;
    out.push(<div key={i} style={{ position: "absolute", left: x + (rand(i) - 0.5) * 3 * kk, top: y, width: sz, height: sz * 0.8, background: "#161412", transform: `rotate(${(kk * (rand(i * 4.4) - 0.5) * 40).toFixed(0)}deg)`, clipPath: "polygon(10% 0, 90% 15%, 100% 80%, 40% 100%, 0 60%)" }} />);
  }
  for (let i = 0; i < 10; i++) {
    const k = (g - from + i * 7) % 40;
    if (g < from) continue;
    const t = k / 40;
    const r = 30 + 110 * t;
    out.push(<div key={`d${i}`} style={{ position: "absolute", left: 220 + rand(i * 6.6) * 700 - r, top: PANEL.h - 40 - 90 * t - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: IVORY, opacity: 0.34 * power * Math.sin(Math.PI * t), filter: "blur(10px)" }} />);
  }
  return <>{out}</>;
};

export const LOOK: Record<number, (g: number) => Look> = {
  1: (g) => {
    const hit = g >= CUE.why1 ? 1 - ramp(g, CUE.why1, CUE.why1 + 10, easeOut) : 0;
    const wob = (seed: number) => (rand(g * 0.71 + seed) - 0.5) * 2.2;       // the stacks of paper tremble
    return { shake: add(weave(g), [hit * (rand(g) - 0.5) * 22, hit * (rand(g + 3) - 0.5) * 22]), boost: 1 + 0.06 * hit, filter: `brightness(${flick(g).toFixed(3)})`,
      patches: [
        { cx: 0.265, cy: 0.64, rx: 0.14, ry: 0.3, rot: wob(1), origin: [0.265, 0.9] },
        { cx: 0.9, cy: 0.5, rx: 0.12, ry: 0.28, rot: wob(2), origin: [0.9, 0.75] },
        { cx: 0.82, cy: 0.88, rx: 0.16, ry: 0.13, rot: wob(3) * 0.6, origin: [0.82, 0.98] },
      ] };
  },
  2: (g) => {
    const k1 = g - S[2].from, k2 = g - CUE.tip2;
    const rot = swing(k1, 4.6, 0.42, 0.05) + swing(k2, -4.2, 0.46, 0.055);
    const mark = 0.5 + 0.5 * Math.sin(g / 2.2);
    return { rot, pivot: [0.49, 0.12], shake: weave(g), filter: `brightness(${flick(g).toFixed(3)})`,
      overlay: (p) => <>{glow(p, 0.88, 0.2, 0.12, ORANGE, 0.25 + 0.4 * mark)}{ring(p, 0.8, 0.68, 0.11, (g - CUE.tip2) / 14)}</> };
  },
  3: (g) => {
    const rest = g >= CUE.pan3;
    const typing: [number, number] = rest ? [0, 0] : [(rand(g * 1.3) - 0.5) * 5, (rand(g * 2.1) - 0.5) * 5];
    return { shake: add(weave(g), typing), rot: rest ? 1.1 * Math.sin((g - CUE.pan3) / 9) : 0, pivot: [0.75, 0.5], filter: `brightness(${flick(g).toFixed(3)})`,
      blur: (1 - Math.abs(ramp(g, CUE.pan3 - 8, CUE.pan3 + 10) * 2 - 1)) * 10 * (g > CUE.pan3 - 8 && g < CUE.pan3 + 10 ? 1 : 0),
      overlay: (p) => <><Note p={p} x={0.86} y={0.16} k={g - CUE.pan3 - 6} seed={1} /><Note p={p} x={0.9} y={0.22} k={g - CUE.pan3 - 22} seed={2} /></> };
  },
  4: (g) => {
    let thud = 0;
    for (const f of CUE.steps4) if (g >= f) thud = Math.max(thud, 1 - ramp(g, f, f + 9, easeOut));
    const walking = g >= CUE.pan4 + 4;
    const bob = walking ? -10 * Math.abs(Math.sin(((g - CUE.pan4 - 3) / 6) * Math.PI)) : 0;
    const whip = g > CUE.pan4 - 5 && g < CUE.pan4 + 5 ? 1 - Math.abs(ramp(g, CUE.pan4 - 5, CUE.pan4 + 5) * 2 - 1) : 0;
    return { shake: add(weave(g), [thud * (rand(g) - 0.5) * 8, thud * 26 + bob]), blur: whip * 18, filter: `brightness(${flick(g).toFixed(3)})`,
      overlay: (p) => (walking ? <Note p={p} x={0.88} y={0.2} k={g - CUE.pan4 - 6} seed={3} /> : null) };
  },
  5: (g) => {
    const a1 = g >= CUE.card5 + 4 && g < CUE.stop5 ? 1 : g >= CUE.ask5 + 6 ? 1 : 0;
    const a2 = g >= CUE.stop5 + 4 ? 1 : 0;
    const pulse = 0.5 + 0.5 * Math.sin(g / 1.9);
    const whip = g > CUE.stop5 - 3 && g < CUE.stop5 + 5 ? 1 - Math.abs(ramp(g, CUE.stop5 - 3, CUE.stop5 + 5) * 2 - 1) : 0;
    const still = g >= CUE.stop5 && g < CUE.ask5;                             // the music has stopped: so has the weave
    return { shake: still ? [0, 0] : weave(g), blur: whip * 14, filter: `brightness(${(still ? 1 : flick(g)).toFixed(3)})`,
      overlay: (p) => (
        <>
          {frame(p, 0.255, 0.86, 0.19, 0.3, a1, pulse)}{frame(p, 0.75, 0.86, 0.19, 0.3, a2, pulse)}
          {ring(p, 0.255, 0.86, 0.12, (g - CUE.card5 - 4) / 12)}{ring(p, 0.75, 0.86, 0.12, (g - CUE.stop5 - 4) / 12)}
          {glow(p, 0.27, 0.2, 0.08, ORANGE, g < CUE.card5 ? 0.3 + 0.3 * pulse : 0)}{glow(p, 0.8, 0.2, 0.08, ORANGE, g < CUE.card5 ? 0.3 + 0.3 * pulse : 0)}
        </>
      ) };
  },
  6: (g) => {
    const t = ramp(g, S[6].from + 4, S[6].to - 6, easeSine);
    const land = g >= CUE.land6 ? 1 - ramp(g, CUE.land6, CUE.land6 + 8, easeOut) : 0;
    return { shake: add(weave(g), [0, land * 12]), filter: `brightness(${(flick(g) * (1 - 0.5 * t)).toFixed(3)}) contrast(${(1 + 0.12 * t).toFixed(3)})`,
      overlay: (p) => <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 46% 80% at ${p.P(0.26, 0.5)[0]}px 50%, transparent 30%, rgba(13,12,11,${(0.8 * t).toFixed(3)}) 100%)` }} /> };
  },
  7: (g) => {
    const tick = (g - S[7].from - 1 + 600) % CUE.step7;
    const beat = 1 - tick / CUE.step7;
    const slam = g >= CUE.slam7 ? 1 - ramp(g, CUE.slam7, CUE.slam7 + 14, easeOut) : 0;
    return { shake: add(weave(g), [0, tick < 4 ? 6 : 0]), boost: 1 + 0.05 * slam, pivot: [0.51, 0.4], filter: `brightness(${flick(g).toFixed(3)})`,
      overlay: (p) => <>{glow(p, 0.51, 0.6, 0.2, ORANGE, 0.12 + 0.4 * beat * beat + 0.5 * slam)}{glow(p, 0.5, 0.12, 0.1, IVORY, 0.5 * slam)}{ring(p, 0.51, 0.6, 0.16, (g - CUE.slam7) / 14)}</> };
  },
  8: (g) => {
    const a = S[8].from + 4;
    const rage = g >= a ? 1 - ramp(g, a, a + 22, easeOut) : 0;
    const dark = ramp(g, CUE.system8 - 2, CUE.system8 + 8);
    const pulse = 0.5 + 0.5 * Math.sin((g - CUE.system8) / 3);
    return { shake: add(weave(g), [rage * (rand(g) - 0.5) * 44, rage * (rand(g + 2) - 0.5) * 30]), boost: 1 + 0.08 * rage, pivot: [0.2, 0.3],
      filter: `brightness(${flick(g).toFixed(3)})`, bgFilter: dark > 0 ? `brightness(${(1 - 0.72 * dark).toFixed(3)})` : undefined,
      patch: dark > 0 ? { cx: 0.77, cy: 0.36, rx: 0.27, ry: 0.42 } : undefined,
      overlay: (p) => glow(p, 0.75, 0.34, 0.08, ORANGE, dark * (0.3 + 0.4 * pulse)) };
  },
  9: (g) => {
    const st = (g - CUE.stamp9) / 14, ck = (g - CUE.check9) / 14;
    const hit = g >= CUE.stamp9 ? 1 - ramp(g, CUE.stamp9, CUE.stamp9 + 8, easeOut) : 0;
    const pan = g > CUE.fair9 - 6 && g < CUE.fair9 + 10 ? 1 - Math.abs(ramp(g, CUE.fair9 - 6, CUE.fair9 + 10) * 2 - 1) : 0;
    return { shake: add(weave(g), [hit * (rand(g) - 0.5) * 20, hit * (rand(g + 1) - 0.5) * 14]), blur: pan * 10, filter: `brightness(${flick(g).toFixed(3)})`,
      overlay: (p) => (
        <>
          {glow(p, 0.245, 0.13, 0.1, ORANGE, g >= CUE.stamp9 ? 0.25 + 0.5 * Math.max(0, 1 - st) : 0)}{ring(p, 0.245, 0.13, 0.09, st)}
          {glow(p, 0.76, 0.12, 0.1, ORANGE, g >= CUE.check9 ? 0.25 + 0.5 * Math.max(0, 1 - ck) : 0)}{ring(p, 0.76, 0.12, 0.09, ck)}
        </>
      ) };
  },
  10: (g) => {
    const power = ramp(g, CUE.crack10, CUE.fall10, easeIn);
    const k = g - CUE.fall10;
    const falling = k >= 0;
    const drop = falling ? ramp(g, CUE.fall10 + 3, CUE.fall10 + 15, easeIn) : 0;
    const quake = falling ? 1 : power;
    return { shake: add(weave(g), [quake * (rand(g) - 0.5) * (falling ? 60 : 26), quake * (rand(g + 4) - 0.5) * (falling ? 40 : 18) + drop * 620]),
      rot: falling ? drop * 9 : (rand(g * 0.9) - 0.5) * 1.6 * power, pivot: [0.56, 0.9], light: 1 - ramp(g, CUE.fall10 + 6, CUE.fall10 + 15),
      filter: `brightness(${flick(g).toFixed(3)}) contrast(${(1 + 0.2 * power).toFixed(3)})`,
      overlay: () => <Rubble g={g} from={CUE.crack10 - 6} power={falling ? 1 : power} /> };
  },
};

// ------------------------------------------------------------------ words ----
const SMALL = 80;
/** a hand-drawn orange ✕ that is stamped on a word */
const Stamp: React.FC<{ g: number; at: number; w: number; h: number }> = ({ g, at, w, h }) => {
  if (g < at) return null;
  const t = ramp(g, at, at + 4, easeExpo);
  return (
    <svg width={w} height={h} viewBox="0 0 100 100" preserveAspectRatio="none" style={{ position: "absolute", left: "50%", top: "50%", marginLeft: -w / 2, marginTop: -h / 2, overflow: "visible", opacity: 0.92,
      transform: `rotate(-6deg) scale(${(2.4 - 1.4 * t).toFixed(3)})` }}>
      <path d="M6 10 L94 90 M94 10 L6 90" stroke={ORANGE} strokeWidth={13} strokeLinecap="round" fill="none" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 13 }} />
    </svg>
  );
};
/** letters that come down one after another and stay where they land, a little crooked */
const Fallen: React.FC<{ g: number; at: number; text: string; size: number; color: string; gap?: number; tilt?: number }> = ({ g, at, text, size, color, gap = 3, tilt = 5 }) => (
  <div style={{ display: "flex", fontFamily: SANS, fontWeight: 900, fontSize: size, lineHeight: 1.14, color, letterSpacing: "-0.02em" }}>
    {[...text].map((ch, i) => {
      const a = at + i * gap;
      if (g < a) return <span key={i} style={{ visibility: "hidden" }}>{ch}</span>;
      const t = ramp(g, a, a + 6, easeIn);
      const hit = 1 - ramp(g, a + 6, a + 12, easeOut);
      const rot = (rand(i * 3.3 + text.length) - 0.5) * 2 * tilt;
      const dy = (rand(i * 5.9 + text.length) - 0.3) * size * 0.07;
      return <span key={i} style={{ display: "inline-block", opacity: ramp(g, a, a + 2), transformOrigin: "50% 100%",
        transform: `translateY(${(-(1 - t) * size * 1.6 + dy * t).toFixed(1)}px) rotate(${(rot * t).toFixed(2)}deg) scale(${(1 + 0.12 * hit * (g >= a + 6 ? 1 : 0)).toFixed(3)}, ${(1 - 0.14 * hit * (g >= a + 6 ? 1 : 0)).toFixed(3)})` }}>{ch}</span>;
    })}
  </div>
);

export const TEXT: Record<number, (g: number) => React.ReactNode> = {
  1: (g) => {
    const dim = g >= CUE.why1 ? 0.55 : 1;
    return (
      <>
        <Box x={X} y={1010}><Typed g={g} at={0} text="열심히 일하던 사람이" size={90} dim={dim} /></Box>
        <Box x={X} y={1118}>
          <Row gap={22}>
            <T g={g} at={CUE.why1} kind="slam" size={236} inline style={O}>왜</T>
            <T g={g} at={CUE.why1 + 7} kind="bounce" size={100} inline>더 이상</T>
          </Row>
        </Box>
        <Box x={X} y={1400}><T g={g} at={CUE.again1} kind="wipe" size={90}>열심히 일하지 않을까?</T></Box>
      </>
    );
  },
  2: (g) => {
    const k = g - CUE.tip2;
    const tilt = k < 0 ? 0 : -3 + 9 * Math.exp(-0.09 * k) * Math.cos(0.5 * k);       // the line tips like the beam
    return (
      <>
        <Box x={X} y={1060}><T g={g} at={cue(2, 0)} kind="left" size={124}>보상이</T></Box>
        <Box x={X} y={1212} style={{ transform: `rotate(${tilt.toFixed(2)}deg)` }}><T g={g} at={CUE.tip2} kind="slam" size={132} style={O}>정확하지 않기</T></Box>
        <Box x={X} y={1392}><T g={g} at={CUE.tip2 + 20} kind="rise" size={100}>때문이다.</T></Box>
      </>
    );
  },
  3: (g) => {
    const dim = g >= CUE.pan3 ? 0.45 : 1;
    return (
      <>
        <Box x={X} y={1030}><T g={g} at={cue(3, 0)} kind="rise" size={SMALL} weight={800} dim={dim}>누군가는</T></Box>
        <Box x={X} y={1118}><T g={g} at={cue(3, 0) + 12} kind="wipe" size={108} dim={dim}>성과를 만들고,</T></Box>
        <Box x={X} y={1290}><T g={g} at={CUE.pan3} kind="rise" size={SMALL} weight={800}>누군가는</T></Box>
        <Box x={X} y={1378}>
          <Row gap={22}>
            <T g={g} at={CUE.pan3 + 12} kind="rise" size={100} inline>그 성과에</T>
            <T g={g} at={CUE.pan3 + 24} kind="bounce" size={100} inline style={O}>올라탄다.</T>
          </Row>
        </Box>
      </>
    );
  },
  4: (g) => {
    const dim = g >= CUE.pan4 ? 0.45 : 1;
    const a = cue(4, 0) + 10;
    const heavy = g >= a + 5 ? 1 - ramp(g, a + 5, a + 14, easeOut) : 0;                // the line lands like the rock
    const b = CUE.pan4 + 22;
    const dodge = g >= b ? 46 * Math.exp(-0.16 * (g - b)) * Math.cos(0.7 * (g - b)) : 0; // "피한다" skips aside
    return (
      <>
        <Box x={X} y={1030}><T g={g} at={cue(4, 0)} kind="rise" size={SMALL} weight={800} dim={dim}>누군가는</T></Box>
        <Box x={X} y={1118} style={{ transform: `translateY(${(heavy * 16).toFixed(1)}px) scale(${(1 + 0.05 * heavy).toFixed(3)}, ${(1 - 0.1 * heavy).toFixed(3)})` }}>
          <T g={g} at={a} kind="slam" size={112} dim={dim}>책임을 지고,</T>
        </Box>
        <Box x={X} y={1290}><T g={g} at={CUE.pan4} kind="rise" size={SMALL} weight={800}>누군가는</T></Box>
        <Box x={X} y={1378}>
          <Row gap={22}>
            <T g={g} at={CUE.pan4 + 10} kind="rise" size={104} inline>책임을</T>
            <T g={g} at={b} kind="right" size={104} inline style={{ ...O, marginLeft: dodge }}>피한다.</T>
          </Row>
        </Box>
      </>
    );
  },
  5: (g) => {
    const dim = g >= CUE.ask5 ? 0.45 : 1;
    const pulse = g >= CUE.ask5 + 14 ? 1.12 + 0.14 * Math.sin((g - CUE.ask5 - 14) / 3) : 1;
    return (
      <>
        <Box x={X} y={1000}><T g={g} at={cue(5, 0)} kind="pop" size={84} dim={dim}>그런데</T></Box>
        <Box x={X} y={1096}><T g={g} at={CUE.card5} kind="rise" size={92} dim={dim}>돌아오는 보상이</T></Box>
        <Box x={X} y={1232}><T g={g} at={CUE.ask5} kind="slam" size={136}>크게 다르지</T></Box>
        <Box x={X} y={1392}>
          <Row>
            <T g={g} at={CUE.ask5 + 6} kind="slam" size={156} inline style={O}>않다면</T>
            <T g={g} at={CUE.ask5 + 8} kind="cut" size={156} inline origin="40% 80%" style={{ ...O, marginLeft: 10, transform: `scale(${pulse.toFixed(3)})` }}>?</T>
          </Row>
        </Box>
      </>
    );
  },
  6: (g) => {
    // the sentence appears, then falls and stays where it lands
    const t = ramp(g, CUE.drop6, CUE.land6, easeIn);
    const k = g - CUE.land6;
    const bounce = k >= 0 ? -34 * Math.exp(-0.2 * k) * Math.abs(Math.cos(0.42 * k)) : 0;
    const y = 1150 + 250 * t + bounce;
    const sag = ramp(g, CUE.drop6, CUE.land6 + 10);
    return (
      <>
        <Box x={X} y={1030} style={{ transform: `rotate(${(-1.2 * sag).toFixed(2)}deg) translateY(${(10 * sag).toFixed(1)}px)` }}><T g={g} at={cue(6, 0)} kind="wipe" size={92} dim={1 - 0.4 * sag}>열심히 일하는 사람이</T></Box>
        <Box x={X} y={y} style={{ transform: `rotate(${(-4.5 * t).toFixed(2)}deg)` }}>
          <Row>
            <T g={g} at={cue(6, 1)} kind="fade" size={96} inline style={O}>어리석은 사람</T>
            <T g={g} at={cue(6, 1)} kind="fade" size={96} inline>이 된다.</T>
          </Row>
        </Box>
      </>
    );
  },
  7: (g) => {
    const out1 = cue(7, 1) - 1;
    const strike = ramp(g, cue(7, 0) + 30, cue(7, 0) + 40, easeOut);
    const up = ramp(g, out1 - 5, out1, easeIn) * -40;
    const second = cue(7, 2);
    return (
      <>
        <div style={{ transform: `translateY(${up.toFixed(1)}px)` }}>
          <Box x={X} y={1090}><T g={g} at={cue(7, 0)} out={out1} kind="rise" size={88}>사람들은</T></Box>
          <Box x={X} y={1196}>
            <Row>
              <div style={{ position: "relative" }}>
                <T g={g} at={cue(7, 0) + 12} out={out1} kind="rise" size={104} inline>리더의 말</T>
                {g >= cue(7, 0) + 30 && g < out1 && <div style={{ position: "absolute", left: -8, top: "52%", width: `calc(${(strike * 100).toFixed(1)}% + ${(16 * strike).toFixed(0)}px)`, height: 12, background: ORANGE, transform: "rotate(-2deg)", opacity: 1 - ramp(g, out1 - 5, out1) }} />}
              </div>
              <T g={g} at={cue(7, 0) + 26} out={out1} kind="rise" size={104} inline>이 아니라</T>
            </Row>
          </Box>
        </div>
        <Box x={X} y={1010}><T g={g} at={cue(7, 1)} kind="rise" size={SMALL}>조직이</T></Box>
        <Box x={X} y={1108}><T g={g} at={CUE.slam7} kind="slam" size={100} style={O}>무엇에 보상하는지를</T></Box>
        <Box x={X} y={1262}>
          <Row>
            <T g={g} at={CUE.slam7 + 34} kind="rise" size={SMALL} inline>보고</T>
            <T g={g} at={second} kind="rise" size={SMALL} inline> 어떻게 행동할지</T>
          </Row>
        </Box>
        <Box x={X} y={1368}><T g={g} at={second + 26} kind="pop" size={104}>결정한다.</T></Box>
      </>
    );
  },
  8: (g) => {
    const a = cue(8, 0), out1 = CUE.staff8 - 1;
    const rage = g >= a ? 1 - ramp(g, a, a + 20, easeOut) : 0;
    const jit = `translate(${((rand(g * 1.3) - 0.5) * 22 * rage).toFixed(1)}px, ${((rand(g * 2.9) - 0.5) * 16 * rage).toFixed(1)}px)`;
    return (
      <>
        <div style={{ transform: jit }}>
          <Box x={X} y={1050}><T g={g} at={a} out={out1} kind="slam" size={96}>리더는</T></Box>
          <Box x={X} y={1164}><T g={g} at={a + 16} out={out1} kind="left" size={100}>구성원의 태도를</T></Box>
          <Box x={X} y={1288}><T g={g} at={a + 44} out={out1} kind="right" size={100}>탓하지만,</T></Box>
        </div>
        <Box x={X} y={1010}><T g={g} at={CUE.staff8} kind="rise" size={84} dim={g >= CUE.system8 ? 0.5 : 1}>정작 그 태도를</T></Box>
        <Box x={X} y={1110}><T g={g} at={CUE.staff8 + 26} kind="rise" size={84} dim={g >= CUE.system8 ? 0.5 : 1}>만든 것은</T></Box>
        <Box x={X} y={1240}><T g={g} at={CUE.system8} kind="slam" size={120} style={O}>조직의 보상 체계</T></Box>
        <Box x={X} y={1400}><T g={g} at={CUE.system8 + 32} kind="rise" size={88}>일 수 있다.</T></Box>
      </>
    );
  },
  9: (g) => (
    <>
      <Box x={X} y={1010}><T g={g} at={cue(9, 0)} kind="rise" size={84}>모두에게</T></Box>
      <Box x={X} y={1100}>
        <Row gap={18}>
          <div style={{ position: "relative" }}>
            <T g={g} at={cue(9, 0) + 14} kind="pop" size={148} inline>똑같이</T>
            <Stamp g={g} at={CUE.stamp9} w={390} h={170} />
          </div>
          <T g={g} at={cue(9, 0) + 30} kind="rise" size={72} inline>주는 것이</T>
        </Row>
      </Box>
      <Box x={X} y={1290}>
        <Row gap={18}>
          <T g={g} at={CUE.fair9} kind="slam" size={148} inline style={O}>공정</T>
          <T g={g} at={CUE.fair9 + 14} kind="rise" size={72} inline>한 것은 아니다.</T>
        </Row>
      </Box>
    </>
  ),
  10: (g) => {
    const out = CUE.fall10 + 6;
    const gone = ramp(g, CUE.fall10, out, easeIn);
    return (
      <>
        {g < out && (
          <div style={{ transform: `translateY(${(gone * 220).toFixed(1)}px) rotate(${(gone * 5).toFixed(2)}deg)`, opacity: 1 - gone }}>
            <Box x={X} y={1040}><T g={g} at={cue(10, 0)} kind="wipe" size={84}>보상이 정확하지 않으면</T></Box>
            <Box x={X} y={1150}><T g={g} at={CUE.crack10} kind="rise" size={104}>유능한 사람부터</T></Box>
            <Box x={X} y={1280}><Fallen g={g} at={CUE.crack10 + 24} text="무너지고," size={128} color={WHITE} tilt={7} /></Box>
          </div>
        )}
        {/* the last words stand alone on black, in the middle of the screen */}
        <Box x={X} y={760}><T g={g} at={CUE.fall10 + 12} kind="slam" size={132}>결국</T></Box>
        <Box x={X} y={930}><T g={g} at={CUE.last10} kind="slam" size={212} style={O}>조직이</T></Box>
        <Box x={X} y={1166}><Fallen g={g} at={CUE.last10 + 14} text="무너진다" size={212} color={ORANGE} gap={4} tilt={4} /></Box>
      </>
    );
  },
};

// ------------------------------------------------------------------ cuts ----
// How each scene arrives. Neighbouring cuts are never the same kind.
export type Cut = "advance" | "iris" | "flash" | "whip" | "slip" | "smash" | "wipe";
export const CUT_IN: Record<number, Cut> = { 2: "advance", 3: "iris", 4: "flash", 5: "whip", 6: "slip", 7: "iris", 8: "smash", 9: "wipe", 10: "advance" };
/** where the iris closes on the old scene and opens on the new one (window fraction) */
export const IRIS: Record<number, [[number, number], [number, number]]> = { 3: [[0.8, 0.6], [0.25, 0.5]], 7: [[0.3, 0.5], [0.5, 0.45]] };
export const unused = { easeInOut, linear };
