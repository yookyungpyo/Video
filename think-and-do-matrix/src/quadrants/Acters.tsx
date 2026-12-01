import React from "react";
import { CUE, SPAN } from "../config/cues";
import { levelOf } from "../config/levels";
import { C, Label, Q, Quadrant } from "../components/Quadrant";
import { RED, WHITE, easeOut, ramp, rand } from "../theme";

// ACTERS — 방향 없는 실행. Arrows race in every direction; they run into each other, break into pieces, flash red;
// the picture tears for a moment and the name is shaken — all of it inside this quadrant. The matrix around it
// does not move by a pixel.
const ARROWS = 15;
const POINTS: [number, number][] = [[-72, -86], [84, 78], [-58, 104], [92, -92], [8, 64]];   // where they collide (from the centre)
const Arrow: React.FC<{ x: number; y: number; ang: number; len: number; color?: string; o?: number }> = ({ x, y, ang, len, color = WHITE, o = 1 }) => (
  <g transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${((ang * 180) / Math.PI).toFixed(1)})`} opacity={o} stroke={color} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
    <line x1={-len} y1={0} x2={0} y2={0} />
    <polyline points="-13,-10 0,0 -13,10" />
    <line x1={-len - 26} y1={0} x2={-len - 8} y2={0} strokeWidth={2} opacity={0.4} />
  </g>
);
export const Acters: React.FC<{ g: number }> = ({ g }) => {
  const [a, b] = SPAN.ACTERS;
  const level = levelOf("ACTERS", g);
  const on = g >= a && g < b + 12;
  const t = g - a;
  const out = 1 - ramp(g, b, b + 12);                    // after its scene the traffic thins out
  let sinceHit = 99, hitIdx = -1;
  CUE.hits4.forEach((h, i) => { if (g >= h) { sinceHit = g - h; hitIdx = i; } });
  const jolt = sinceHit < 7 ? 1 - sinceHit / 7 : 0;
  const glitching = hitIdx % 2 === 0 && sinceHit < 4;
  const body = (
    <svg width={Q} height={Q} style={{ position: "absolute", left: 0, top: 0 }}>
      {/* traffic */}
      {Array.from({ length: ARROWS }, (_, i) => {
        const ang = rand(i * 3.7) * Math.PI * 2;
        const speed = 9 + rand(i * 8.1) * 11;
        const span = Q + 120;
        const x = ((((rand(i * 5.3) * span + Math.cos(ang) * speed * t) % span) + span) % span) - 60;
        const y = ((((rand(i * 2.9) * span + Math.sin(ang) * speed * t) % span) + span) % span) - 60;
        return <Arrow key={i} x={x} y={y} ang={ang} len={26 + rand(i * 6.6) * 26} o={(0.45 + 0.4 * rand(i * 1.3)) * ramp(g, a + i * 0.6, a + 6 + i * 0.6)} />;
      })}
      {/* collisions: two arrows meet head-on, break, and the pieces fly */}
      {CUE.hits4.map((h, i) => {
        const [px, py] = [C + POINTS[i % POINTS.length][0], C + POINTS[i % POINTS.length][1]];
        const ang = rand(i * 9.9 + 1) * Math.PI;
        const k = g - h;
        const pre = ramp(g, h - 9, h, (u) => u * u);
        const el: React.ReactNode[] = [];
        if (k < 0 && k >= -9) {
          for (const s of [1, -1]) el.push(<Arrow key={`a${s}`} x={px - s * Math.cos(ang) * 210 * (1 - pre)} y={py - s * Math.sin(ang) * 210 * (1 - pre)} ang={s > 0 ? ang : ang + Math.PI} len={40} />);
        }
        if (k >= 0 && k < 18) {
          const u = k / 18;
          el.push(<circle key="f" cx={px} cy={py} r={14 + 120 * easeOut(u)} fill={RED} opacity={0.5 * (1 - u) ** 2} />);
          el.push(<circle key="r" cx={px} cy={py} r={10 + 150 * easeOut(u)} fill="none" stroke={RED} strokeWidth={7 * (1 - u) + 1} opacity={0.9 * (1 - u)} />);
          for (let j = 0; j < 12; j++) {
            const fa = rand(i * 31 + j * 7.1) * Math.PI * 2;
            const d = (40 + rand(i * 13 + j * 3.3) * 120) * easeOut(u);
            const sz = 5 + rand(j * 5.7 + i) * 9;
            el.push(<polygon key={j} points={`${-sz},${-sz * 0.4} ${sz},0 ${-sz * 0.5},${sz * 0.6}`} fill={j % 3 ? RED : WHITE} opacity={1 - u}
              transform={`translate(${(px + Math.cos(fa) * d).toFixed(1)}, ${(py + Math.sin(fa) * d + 30 * u * u).toFixed(1)}) rotate(${(k * (20 + j * 9)).toFixed(0)})`} />);
          }
        }
        return <React.Fragment key={i}>{el}</React.Fragment>;
      })}
    </svg>
  );
  const shake = (seed: number) => (rand(g * 1.9 + seed) - 0.5) * 2;
  return (
    <Quadrant id="ACTERS">
      {on && (
        <div style={{ position: "absolute", inset: 0, opacity: (0.25 + 0.75 * level) * out }}>
          {body}
          {/* a short, hard tear of the picture — strips of this quadrant only */}
          {glitching && [0, 1, 2, 3].map((i) => {
            const top = rand(g * 3.1 + i) * 80 + i * 22;
            return <div key={i} style={{ position: "absolute", inset: 0, clipPath: `inset(${top}% 0 ${Math.max(0, 100 - top - 5 - rand(g + i) * 9)}% 0)`, transform: `translateX(${((rand(g * 7.7 + i) - 0.5) * 90).toFixed(0)}px)`, filter: "drop-shadow(6px 0 0 rgba(255,59,48,0.8))" }}>{body}</div>;
          })}
          <div style={{ position: "absolute", inset: 0, background: RED, opacity: 0.22 * jolt * jolt }} />
        </div>
      )}
      <Label id="ACTERS" level={level} titleStyle={{ transform: `translate(${(shake(1) * 9 * jolt).toFixed(1)}px, ${(shake(2) * 6 * jolt).toFixed(1)}px)`, textShadow: glitching ? `7px 0 0 ${RED}, -5px 0 0 rgba(255,255,255,0.5)` : undefined }} />
    </Quadrant>
  );
};
