import React from "react";
import { spring } from "remotion";
import { CUE } from "../config/cues";
import { levelOf } from "../config/levels";
import { SCENE_T } from "../data";
import { C, Label, Q, Quadrant } from "../components/Quadrant";
import { FPS, ORANGE, WHITE, easeBack, easeIn, easeOut, ramp, rand } from "../theme";

// DOERS — 결과의 완성. Scattered sparks are pulled to the centre; six loose pieces tumble in and lock into one
// hexagon around the name. The instant it closes: the name hits, an orange shock wave goes out, the cell lights up —
// and for half a second everything runs in slow motion. The finished structure stays to the end of the film.
const SPARKS = 70;
const R = 160;                                           // the hexagon
const CY = C - 8;
const V = Array.from({ length: 6 }, (_, i) => [C + R * Math.cos((i * Math.PI) / 3 - Math.PI / 2), CY + R * Math.sin((i * Math.PI) / 3 - Math.PI / 2)] as [number, number]);
const BASE = "#2E1D07";                                  // the cell as in the reference

export const Doers: React.FC<{ g: number }> = ({ g }) => {
  const { start5: a, done5: d, slow5, meet6 } = CUE;
  const level = levelOf("DOERS", g);
  const on = g >= a;
  const k = g - d;
  const done = k >= 0;
  // the quadrant's own time after the hit: 30 % speed for slow5 frames, then normal again
  const tau = !done ? 0 : k < slow5 ? k * 0.3 : slow5 * 0.3 + (k - slow5);
  const pull = ramp(g, a + 3, d, easeIn);
  const m = g - meet6;                                   // the two flows arrive (ending)
  const end = SCENE_T[6];
  // how strongly the cell glows
  const heat = !on ? 0 : !done ? 0.22 * pull
    : Math.max(Math.exp(-tau / 7), 0.5 + 0.12 * Math.sin(g / 9)) * 0.85 + ramp(g, end.from, end.to - 20) * 0.22 + (m >= 0 ? 0.3 * Math.exp(-m / 14) : 0);
  const hit = done ? spring({ frame: tau, fps: FPS, from: 1.62, to: 1, config: { damping: 9, stiffness: 170, mass: 0.7 } }) : 1;
  const hit2 = m >= 0 ? 1 + 0.12 * Math.exp(-m / 5) * Math.cos(m * 0.6) : 1;
  const sparks: React.ReactNode[] = [];
  if (on && !done) {
    for (let i = 0; i < SPARKS; i++) {
      const [x0, y0] = [rand(i * 3.3) * Q, rand(i * 7.1) * Q];
      const own = Math.min(1, pull * (1.25 + 0.5 * rand(i * 2.2)));          // some arrive earlier
      const swirl = (1 - own) * (1.6 + rand(i) * 1.2);
      const dx = x0 - C, dy = y0 - CY;
      const x = C + (dx * Math.cos(swirl) - dy * Math.sin(swirl)) * (1 - own);
      const y = CY + (dx * Math.sin(swirl) + dy * Math.cos(swirl)) * (1 - own);
      const r = 1.8 + rand(i * 9.9) * 3.2;
      sparks.push(<circle key={i} cx={x} cy={y} r={r * (1 - 0.5 * own)} fill={i % 4 ? ORANGE : WHITE} opacity={ramp(g, a, a + 7) * (0.5 + 0.5 * rand(i * 1.1)) * (own >= 1 ? 0 : 1)} />);
    }
  }
  // six pieces → one hexagon
  const pieces = V.map((v, i) => {
    const w = V[(i + 1) % 6];
    const land = d - (5 - i) * 3;
    const fly = ramp(g, land - 18, land, easeBack);
    const [mx, my] = [(v[0] + w[0]) / 2, (v[1] + w[1]) / 2];
    const [sx, sy] = [40 + rand(i * 5.5 + 2) * (Q - 80), 40 + rand(i * 8.8 + 4) * (Q - 80)];        // where it drifts before it is called
    const drift = g - a;
    const [px, py] = [sx + Math.sin(drift / 13 + i) * 12, sy + Math.cos(drift / 11 + i * 2) * 12];
    const rot0 = rand(i * 4.1) * 360 + drift * (3 + i) * (i % 2 ? 1 : -1);
    const ang = (Math.atan2(w[1] - v[1], w[0] - v[0]) * 180) / Math.PI;
    const x = px + (mx - px) * fly, y = py + (my - py) * fly;
    const rot = rot0 + (ang - rot0) * Math.min(1, fly);
    const len = R;                                        // side of a regular hexagon = its radius
    return (
      <g key={i} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`} opacity={ramp(g, a + i * 2, a + 8 + i * 2)}>
        <line x1={-len / 2} y1={0} x2={len / 2} y2={0} stroke={done ? ORANGE : fly > 0 ? ORANGE : "#C98A3A"} strokeWidth={done ? 9 : 7} strokeLinecap="round" />
      </g>
    );
  });
  const waves = [0, 5, 11].map((delay) => (tau - delay) / 20);
  const flare = done ? Math.exp(-tau / 2.2) : 0;
  return (
    <Quadrant id="DOERS" fill={BASE}>
      {/* the cell lights up — strongest around the structure, so the name in its middle stays readable */}
      <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, heat), background: `radial-gradient(circle at 50% 48%, rgba(255,138,0,0.06) 0%, rgba(255,138,0,0.14) 30%, rgba(255,138,0,0.5) 58%, rgba(255,150,30,0.82) 100%)` }} />
      {on && (
        <svg width={Q} height={Q} style={{ position: "absolute", left: 0, top: 0, filter: done ? `drop-shadow(0 0 ${(10 + 14 * Math.min(1, heat)).toFixed(0)}px rgba(255,138,0,0.9))` : undefined }}>
          {sparks}
          {pieces}
          {done && V.map((v, i) => <circle key={`n${i}`} cx={v[0]} cy={v[1]} r={7 * ramp(tau, i * 0.6, 3 + i * 0.6, easeBack)} fill={WHITE} />)}
          {waves.map((u, i) => (u > 0 && u < 1 ? <circle key={`w${i}`} cx={C} cy={CY} r={60 + 290 * easeOut(u)} fill="none" stroke={i === 0 ? WHITE : ORANGE} strokeWidth={16 * (1 - u) + 2} opacity={0.95 * (1 - u)} /> : null))}
          {m >= 0 && m < 26 && <circle cx={C} cy={CY} r={30 + 300 * easeOut(m / 26)} fill="none" stroke={ORANGE} strokeWidth={12 * (1 - m / 26) + 2} opacity={0.9 * (1 - m / 26)} />}
        </svg>
      )}
      {flare > 0.01 && <div style={{ position: "absolute", inset: 0, background: "#FFE2B8", opacity: 0.75 * flare }} />}
      {/* a dark core inside the structure: the orange name stands on it, however bright the cell gets */}
      {done && <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, tau / 6) * Math.min(1, heat * 1.6), background: "radial-gradient(ellipse 46% 34% at 50% 47%, rgba(18,9,0,0.86) 0%, rgba(18,9,0,0.7) 55%, rgba(18,9,0,0) 100%)" }} />}
      <Label id="DOERS" level={level} titleColor={done && tau < 3 ? WHITE : undefined} titleStyle={{ transform: `scale(${(hit * hit2).toFixed(4)})`, textShadow: on && !done ? `0 0 ${(22 * Math.min(1, heat * 3)).toFixed(0)}px rgba(255,150,20,0.7)` : done ? "0 0 18px rgba(255,138,0,0.45)" : undefined }} />
    </Quadrant>
  );
};
