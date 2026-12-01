import React from "react";
import { CUE, SPAN } from "../config/cues";
import { Person, Pose, run } from "../components/Person";
import { RED, STAGE, WHITE, easeOut, rand } from "../theme";

// ACTERS — 방향 없는 실행. He runs at full speed — into a wall. Turns round, runs at full speed — into the other
// wall. Arrows around him point everywhere; none of them is his.
const F = STAGE.floor;
const [LEFT, RIGHT] = [118, STAGE.w - 118];              // the walls
const REACH = 44;                                        // how close his centre gets to a wall
export const ActerScene: React.FC<{ g: number }> = ({ g }) => {
  const [a] = SPAN.ACTERS;
  const t = g - a;
  const hits = CUE.hits4;
  const speed = (RIGHT - LEFT - 2 * REACH) / (hits[1] - hits[0]);
  // which stretch he is on: before hit i he runs towards wall i (right, left, right …)
  let i = hits.findIndex((h) => g < h);
  if (i < 0) i = hits.length;
  const toRight = i % 2 === 0;
  const target = toRight ? RIGHT - REACH : LEFT + REACH;
  const nextHit = i < hits.length ? hits[i] : hits[hits.length - 1] + (hits[1] - hits[0]);
  const since = i > 0 ? g - hits[i - 1] : 99;
  const stun = since < 6;                                 // he has just hit the wall behind him
  const x = stun ? (toRight ? LEFT + REACH : RIGHT - REACH) + (toRight ? 1 : -1) * 10 * Math.sin((since / 6) * Math.PI)
    : target - (toRight ? 1 : -1) * speed * Math.max(0, nextHit - g);
  const pose: Pose = stun
    ? { lean: -24 + since * 4, armF: [-150, -20], armB: [-120, -30], legF: [-24, -20], legB: [22, -50], look: -0.6 }
    : run(t * 1.15);
  const hitX = (k: number) => (k % 2 === 0 ? RIGHT : LEFT);
  const last = i - 1;
  const glitching = last >= 0 && last % 2 === 0 && since < 4;
  const body = (
    <svg width={STAGE.w} height={STAGE.h} style={{ position: "absolute", left: 0, top: 0 }}>
      <line x1={50} y1={F} x2={STAGE.w - 50} y2={F} stroke="#3A3D40" strokeWidth={3} />
      {/* arrows that point everywhere */}
      {Array.from({ length: 9 }, (_, k) => {
        const ang = rand(k * 3.7 + 1) * 360 + Math.sin(t / 7 + k) * 40;
        const px = 190 + rand(k * 5.3) * (STAGE.w - 380), py = 130 + rand(k * 2.9) * 170;
        return (
          <g key={k} transform={`translate(${px.toFixed(0)}, ${py.toFixed(0)}) rotate(${ang.toFixed(0)})`} stroke="#5E6266" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.75}>
            <line x1={-26} y1={0} x2={22} y2={0} /><polyline points="8,-12 22,0 8,12" />
          </g>
        );
      })}
      {/* walls: each shudders when he hits it */}
      {[LEFT, RIGHT].map((wx, k) => {
        const mine = last >= 0 && hitX(last) === wx && since < 7;
        const dx = mine ? (rand(g * 2.3 + k) - 0.5) * 12 * (1 - since / 7) : 0;
        return <rect key={k} x={wx - 11 + dx + (k ? 22 : -22)} y={F - 250} width={22} height={250} rx={4} fill={mine ? "#6A2A26" : "#2E3033"} stroke={mine ? RED : "#55595D"} strokeWidth={3} />;
      })}
      {/* speed lines and dust behind him */}
      {!stun && [0, 1, 2].map((k) => <line key={k} x1={x - (toRight ? 1 : -1) * (58 + k * 22)} y1={F - 96 - k * 44} x2={x - (toRight ? 1 : -1) * (118 + k * 30)} y2={F - 96 - k * 44} stroke={WHITE} strokeWidth={4} strokeLinecap="round" opacity={0.3} />)}
      {!stun && [0, 1].map((k) => { const p = ((t * 1.15) / Math.PI + k * 0.5) % 1; return <circle key={k} cx={x - (toRight ? 1 : -1) * (40 + 60 * p)} cy={F - 8 - 14 * p} r={6 + 12 * p} fill="#8A8F95" opacity={0.35 * (1 - p)} />; })}
      <Person x={x} y={F} s={0.98} flip={stun ? toRight : !toRight} pose={pose} />
      {/* impact: red flash, ring, splinters */}
      {hits.map((h, k) => {
        const kk = g - h;
        if (kk < 0 || kk >= 18) return null;
        const u = kk / 18;
        const [px, py] = [hitX(k) + (k % 2 === 0 ? -6 : 6), F - 150];
        const dir = k % 2 === 0 ? -1 : 1;
        return (
          <g key={k}>
            <circle cx={px} cy={py} r={20 + 150 * easeOut(u)} fill={RED} opacity={0.45 * (1 - u) ** 2} />
            <circle cx={px} cy={py} r={14 + 190 * easeOut(u)} fill="none" stroke={RED} strokeWidth={9 * (1 - u) + 1} opacity={0.9 * (1 - u)} />
            {Array.from({ length: 12 }, (_, j) => {
              const fa = (rand(k * 31 + j * 7.1) - 0.5) * 2.4;
              const d = (60 + rand(k * 13 + j * 3.3) * 170) * easeOut(u);
              const sz = 6 + rand(j * 5.7 + k) * 11;
              return <polygon key={j} points={`${-sz},${-sz * 0.4} ${sz},0 ${-sz * 0.5},${sz * 0.6}`} fill={j % 3 ? RED : WHITE} opacity={1 - u}
                transform={`translate(${(px + dir * Math.cos(fa) * d).toFixed(1)}, ${(py + Math.sin(fa) * d + 60 * u * u).toFixed(1)}) rotate(${(kk * (20 + j * 9)).toFixed(0)})`} />;
            })}
          </g>
        );
      })}
    </svg>
  );
  return (
    <>
      {body}
      {glitching && [0, 1, 2].map((k) => {
        const top = rand(g * 3.1 + k) * 70 + k * 12;
        return <div key={k} style={{ position: "absolute", inset: 0, clipPath: `inset(${top}% 0 ${Math.max(0, 100 - top - 5 - rand(g + k) * 8)}% 0)`, transform: `translateX(${((rand(g * 7.7 + k) - 0.5) * 110).toFixed(0)}px)`, filter: "drop-shadow(7px 0 0 rgba(255,59,48,0.8))" }}>{body}</div>;
      })}
      {since < 7 && <div style={{ position: "absolute", inset: 0, background: RED, opacity: 0.16 * (1 - since / 7) ** 2 }} />}
    </>
  );
};
