import React from "react";
import { S, TL } from "../data";
import { H, LIME, LIME_RGB, SAFE, W, easeOut, hit, ramp, rnd } from "../theme";

/** one stroke of a crack: a jagged line that draws itself from frame `at` and then stays */
type Stroke = { pts: number[][]; d: string; len: number; at: number; dur: number; w: number };

const stroke = (pts: number[][], at: number, w: number): Stroke => {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { pts, d: pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" "), len, at, dur: Math.max(7, Math.min(15, len / 22)), w };
};
/** a jagged walk from (x, y) in direction a: n pieces, each turned a little to one side and then the other */
const walk = (x: number, y: number, a: number, len: number, seed: number) => {
  const n = Math.max(2, Math.round(len / 32)), pts = [[x, y]];
  for (let j = 0; j < n; j++) {
    const b = a + (rnd(seed + j * 3) - 0.5) * 1.3 + (j % 2 ? 0.24 : -0.24), st = (len / n) * (0.7 + 0.6 * rnd(seed + j * 3 + 1));
    x += Math.cos(b) * st;
    y += Math.sin(b) * st;
    pts.push([x, y]);
  }
  return pts;
};
/** Every crack of the timeline, stage by stage: a stage starts where the last one ended, so the crack only ever grows. */
const STROKES: Stroke[] = (() => {
  const out: Stroke[] = [];
  TL.cracks.forEach((c, ci) => {
    let x = c.x, y = c.y;
    const base = (c.angle * Math.PI) / 180;
    c.stages.forEach(([at, len, branch], si) => {
      const seed = ci * 1000 + si * 100 + 7, pts = walk(x, y, base, len, seed);
      out.push(stroke(pts, at, Math.max(2.2, 4.4 - 0.5 * si)));
      if (branch) {
        const from = pts[1 + Math.floor(rnd(seed + 50) * (pts.length - 2))], side = rnd(seed + 51) > 0.5 ? 1 : -1;
        out.push(stroke(walk(from[0], from[1], base + side * (0.7 + 0.4 * rnd(seed + 52)), len * (0.4 + 0.3 * rnd(seed + 53)), seed + 60), at + 5, 2));
      }
      [x, y] = pts[pts.length - 1];
    });
  });
  return out;
})();
/** the point a stroke has reached when the fraction p of it is drawn */
const tip = (s: Stroke, p: number) => {
  let left = s.len * p;
  for (let i = 1; i < s.pts.length; i++) {
    const a = s.pts[i - 1], b = s.pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= l) return [a[0] + ((b[0] - a[0]) * left) / l, a[1] + ((b[1] - a[1]) * left) / l];
    left -= l;
  }
  return s.pts[s.pts.length - 1];
};
/** the frames on which something breaks: every stage of every crack */
export const BREAKS = [...new Set(TL.cracks.flatMap((c) => c.stages.map((s) => s[0])))].sort((a, b) => a - b);
/** the picture jolts when something breaks (and trembles more and more in scene 6); it stands still in the freeze */
export const shake = (g: number): [number, number] => {
  if (g >= TL.freeze[0] && g < TL.freeze[1]) return [0, 0];
  let a = 16 * hit(g, S(1).cues.slam, 12) + (g < S(6).to ? 2.6 * ramp(g, S(6).from + 30, S(6).to - 5) : 0);
  for (const at of BREAKS) a += 7 * hit(g, at, 10);
  return [a * Math.sin(g * 2.31 + 1), a * Math.cos(g * 3.17)];
};

const MASK = `linear-gradient(to bottom, transparent ${SAFE.top}px, #000 ${SAFE.top + 30}px, #000 ${SAFE.bottom - 30}px, transparent ${SAFE.bottom}px)`;

/** The cracks on the screen. SVG paths that draw themselves (stroke-dashoffset); they are the same in every scene, so
 *  what has broken stays broken across the cuts. A new piece flashes lime, throws a few splinters, and then stays. */
export const Cracks: React.FC<{ g: number; opacity?: number }> = ({ g, opacity = 1 }) => {
  const live = STROKES.filter((s) => g >= s.at);
  if (!live.length || opacity <= 0.003) return null;
  const P = (s: Stroke) => ramp(g, s.at, s.at + s.dur, easeOut);
  const dash = (s: Stroke) => ({ strokeDasharray: `${s.len} ${s.len + 20}`, strokeDashoffset: s.len * (1 - P(s)) });
  const wide = (s: Stroke) => s.w * (1 + 0.6 * ramp(g, s.at + 20, s.at + 330));      // old cracks open up
  return (
    <div style={{ position: "absolute", inset: 0, opacity, WebkitMaskImage: MASK, maskImage: MASK }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <filter id="crack-glow" filterUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}><feGaussianBlur stdDeviation={7} /></filter>
        </defs>
        {live.map((s, i) => <path key={`s${i}`} d={s.d} fill="none" stroke="rgba(0,0,0,0.5)" strokeWidth={wide(s) * 3.2} strokeLinejoin="round" strokeLinecap="round" transform="translate(2 3)" {...dash(s)} />)}
        {live.map((s, i) => (hit(g, s.at, 22) > 0.01 ? <path key={`g${i}`} d={s.d} fill="none" stroke={LIME} strokeWidth={wide(s) * 4} strokeLinejoin="round" strokeLinecap="round" opacity={hit(g, s.at, 22)} filter="url(#crack-glow)" {...dash(s)} /> : null))}
        {/* the gap itself is dark; its upper lip catches the light */}
        {live.map((s, i) => <path key={`d${i}`} d={s.d} fill="none" stroke="rgba(6,6,8,0.92)" strokeWidth={wide(s) * 1.5} strokeLinejoin="miter" strokeLinecap="round" {...dash(s)} />)}
        {live.map((s, i) => { const f = hit(g, s.at, 16); return <path key={`c${i}`} d={s.d} fill="none" stroke={`rgb(${Math.round(232 - 28 * f)},${Math.round(236 + 19 * f)},${Math.round(230 - 200 * f)})`} strokeWidth={wide(s) * 0.55 + 2.5 * f} strokeLinejoin="miter" strokeLinecap="round" opacity={0.9} transform="translate(-1.4 -1.8)" {...dash(s)} />; })}
      </svg>
      {live.map((s, i) => {                                   // the light at the point where it is tearing
        const p = P(s);
        if (p >= 1) return null;
        const [x, y] = tip(s, p);
        return <div key={`t${i}`} style={{ position: "absolute", left: x - 46, top: y - 46, width: 92, height: 92, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,255,255,0.95) 0%, rgba(${LIME_RGB},0.7) 22%, rgba(${LIME_RGB},0) 70%)`, mixBlendMode: "screen" }} />;
      })}
      {live.flatMap((s, i) => Array.from({ length: s.w > 2.1 ? 4 : 2 }, (_, j) => {       // splinters fall out of a new piece
        const t = g - (s.at + 1 + j * 2), k = i * 10 + j;
        if (t < 0 || t > 30) return null;
        const [x, y] = tip(s, (j + 0.5) / 4), sz = 4 + 7 * rnd(k + 3);
        return <div key={`f${k}`} style={{ position: "absolute", left: x + (rnd(k + 1) - 0.5) * 5 * t - sz / 2, top: y + (rnd(k + 2) * 3 - 2) * t + 0.32 * t * t - sz / 2, width: sz, height: sz * (0.5 + 0.5 * rnd(k + 4)), background: "rgb(214,219,212)", opacity: 0.9 * (1 - ramp(t, 14, 30)), transform: `rotate(${rnd(k + 5) * 360 + t * 14}deg)` }} />;
      }))}
    </div>
  );
};
