import React from "react";
import { Pose, layerOf, solve } from "../art/rig";
import { Art } from "../components/Art";
import { resample } from "../components/Stage";
import { inOut, mix, seg, smooth, step, swell } from "../components/motion";
import { INK, LINE, PS, place, scr } from "../config/tokens";

/** SCENE 01 · 00:00–00:03 · one line draws a face. He lifts his head; where he looks, a small round target appears —
 *  and the camera rushes at it. */
export const TARGET: [number, number] = [905, 822];
export const R0 = 19;
/** the laptop of scene 02 is one line: the target lands on it and becomes it */
export const laptop = (() => {
  let memo: { pts: number[][]; c: [number, number]; r: number; ring: number[][] } | null = null;
  return () => {
    if (!memo) {
      const s = layerOf("p02", "laptop").strokes.reduce((a, b) => (b.len > a.len ? b : a));
      let p: number[][] = []; for (let i = 0; i < s.p.length; i += 2) p.push(scr(s.p[i], s.p[i + 1]));
      p = p.map((q) => [994 + (q[0] - 994) * 1.11, 1920 + (q[1] - 1920) * 1.11]);      // scene 02 shows its panel 1.11 times larger, from the bottom right corner
      p = resample(p, 120);
      const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
      const c: [number, number] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
      const r = 0.21 * (Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys));
      // the circle, point for point: it starts where the line starts and runs the way the line runs
      const a0 = Math.atan2(p[0][1] - c[1], p[0][0] - c[0]);
      let turn = 0; for (let i = 1; i < p.length; i++) { let d = Math.atan2(p[i][1] - c[1], p[i][0] - c[0]) - Math.atan2(p[i - 1][1] - c[1], p[i - 1][0] - c[0]); d = ((d + Math.PI * 3) % (Math.PI * 2)) - Math.PI; turn += d; }
      const dir = turn >= 0 ? 1 : -1;
      const ring = p.map((_, i) => { const a = a0 + dir * (i / (p.length - 1)) * Math.PI * 2; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]; });
      memo = { pts: p, c, r, ring };
    }
    return memo;
  };
})();

export const S01: React.FC<{ f: number }> = ({ f }) => {
  if (f >= 180) return null;
  const L = laptop();
  const draw = seg(f, 5, 58);
  const lift = step(f, 58, 7, 0.55);                       // the head comes up, a little past, and settles
  const pose: Pose = { "man.head": { r: 11 * (1 - lift) + 0.7 * Math.sin(f / 17) * lift }, man: { r: 1.2 * (1 - lift) } };
  const M = solve("p01", pose);
  const seen = seg(f, 96, 110);                             // the target is drawn
  const rush = inOut(seg(f, 134, 180));
  const k = Math.exp(Math.log(L.r / R0) * rush);
  const px = mix(TARGET[0], L.c[0], rush), py = mix(TARGET[1], L.c[1], rush);
  const r = R0 * k * (1 + 0.35 * swell(f, 110, 3));
  const ping = seg(f, 110, 134);
  return (
    <g>
      <g transform={`translate(${px.toFixed(2)} ${py.toFixed(2)}) scale(${k.toFixed(4)}) translate(${-TARGET[0]} ${-TARGET[1]})`}>
        <g transform={place}>
          <Art panel="p01" layers={["man"]} M={M} d={draw} spread={0.5} />
          <g transform={`translate(${(-7 * ((f / 11) % 1)).toFixed(2)} ${(2.6 * ((f / 11) % 1)).toFixed(2)})`}><Art panel="p01" layers={["lines"]} d={seg(f, 72, 84)} erase={seg(f, 126, 136)} fill={false} /></g>
        </g>
      </g>
      {seen > 0 ? <circle cx={px} cy={py} r={r} fill="none" stroke={INK} strokeWidth={LINE * PS * mix(1, 1.11, rush)} strokeLinecap="round" pathLength={1} strokeDasharray={`${seen} 2`} transform={`rotate(-90 ${px} ${py})`} /> : null}
      {ping > 0 && ping < 1 ? <circle cx={px} cy={py} r={R0 + 60 * smooth(ping)} fill="none" stroke={INK} strokeWidth={LINE * PS * 0.5 * (1 - ping)} /> : null}
    </g>
  );
};
