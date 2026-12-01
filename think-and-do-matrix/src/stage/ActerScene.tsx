import React from "react";
import { CUE, SPAN } from "../config/cues";
import { Person, Pose, run } from "../components/Person";
import { RED, STAGE, WHITE, easeOut, rand } from "../theme";

// ACTERS — 방향 없는 실행. He runs at full speed into the wall. Is thrown back. Runs into it again. And again.
const F = STAGE.floor;
const S = 1.34;
const WALL = 908;                                        // the wall's near face
const HIT_X = WALL - 70;                                 // where his centre is when he hits it
const BACK = 8;                                          // frames he is thrown back
export const ActerScene: React.FC<{ g: number }> = ({ g }) => {
  const [a] = SPAN.ACTERS;
  const t = g - a;
  const hits = CUE.hits4;
  const period = hits[1] - hits[0];
  const far = HIT_X - 330;                               // how far he is thrown
  let last = -1;
  hits.forEach((h, i) => { if (g >= h) last = i; });
  const since = last >= 0 ? g - hits[last] : 99;
  const next = last + 1 < hits.length ? hits[last + 1] : hits[hits.length - 1] + period;
  const stun = since < BACK;
  const speed = far / (period - BACK);
  const x = stun ? HIT_X - far * easeOut(since / BACK) : HIT_X - speed * Math.max(0, next - g);
  const pose: Pose = stun
    ? { lean: -26 + since * 2.5, armF: [150, 20], armB: [120, 30], legF: [34, -10], legB: [-6, -60] }
    : run(t * 1.2);
  const glitching = last >= 0 && last % 2 === 0 && since < 4;
  const shudder = since < 7 ? (rand(g * 2.3) - 0.5) * 16 * (1 - since / 7) : 0;
  const body = (
    <svg width={STAGE.w} height={STAGE.h} style={{ position: "absolute", left: 0, top: 0 }}>
      <line x1={50} y1={F} x2={STAGE.w - 50} y2={F} stroke="#2E3033" strokeWidth={4} strokeLinecap="round" />
      {/* the wall */}
      <rect x={WALL + shudder} y={F - 390} width={46} height={390} rx={8} fill={since < 7 ? "#6A2A26" : "#26282B"} stroke={since < 7 ? RED : "#6A6E72"} strokeWidth={6} />
      {/* speed */}
      {!stun && [0, 1, 2].map((k) => <line key={k} x1={x - 96 - k * 30} y1={F - 130 - k * 74} x2={x - 190 - k * 44} y2={F - 130 - k * 74} stroke={WHITE} strokeWidth={7} strokeLinecap="round" opacity={0.3} />)}
      <Person x={x} y={F} s={S} pose={pose} />
      {/* impact: ring and splinters */}
      {hits.map((h, k) => {
        const kk = g - h;
        if (kk < 0 || kk >= 18) return null;
        const u = kk / 18;
        const [px, py] = [WALL - 6, F - 230];
        return (
          <g key={k}>
            <circle cx={px} cy={py} r={24 + 250 * easeOut(u)} fill="none" stroke={RED} strokeWidth={14 * (1 - u) + 2} opacity={0.9 * (1 - u)} />
            {Array.from({ length: 12 }, (_, j) => {
              const fa = (rand(k * 31 + j * 7.1) - 0.5) * 2.6;
              const d = (90 + rand(k * 13 + j * 3.3) * 250) * easeOut(u);
              const sz = 9 + rand(j * 5.7 + k) * 15;
              return <polygon key={j} points={`${-sz},${-sz * 0.4} ${sz},0 ${-sz * 0.5},${sz * 0.6}`} fill={j % 3 ? RED : WHITE} opacity={1 - u}
                transform={`translate(${(px - Math.cos(fa) * d).toFixed(1)}, ${(py + Math.sin(fa) * d + 80 * u * u).toFixed(1)}) rotate(${(kk * (20 + j * 9)).toFixed(0)})`} />;
            })}
          </g>
        );
      })}
    </svg>
  );
  return (
    <>
      {/* red flash at the wall — drawn once, not torn with the picture */}
      {since < 9 && (
        <svg width={STAGE.w} height={STAGE.h} style={{ position: "absolute", left: 0, top: 0 }}>
          <defs><radialGradient id="redflash"><stop offset="0" stopColor={RED} stopOpacity={0.5} /><stop offset="1" stopColor={RED} stopOpacity={0} /></radialGradient></defs>
          <ellipse cx={WALL - 20} cy={F - 220} rx={430} ry={236} fill="url(#redflash)" opacity={(1 - since / 9) ** 2} />
        </svg>
      )}
      {body}
      {glitching && [0, 1].map((k) => {
        const top = 12 + rand(g * 3.1 + k) * 60 + k * 10;
        return <div key={k} style={{ position: "absolute", inset: 0, clipPath: `inset(${top}% 0 ${Math.max(0, 100 - top - 5 - rand(g + k) * 8)}% 0)`, transform: `translateX(${((rand(g * 7.7 + k) - 0.5) * 80).toFixed(0)}px)`, filter: "drop-shadow(6px 0 0 rgba(255,59,48,0.7))" }}>{body}</div>;
      })}
    </>
  );
};
