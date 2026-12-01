import React from "react";
import { spring } from "remotion";
import { CUE } from "../config/cues";
import { Person, Pose } from "../components/Person";
import { FPS, ORANGE, STAGE, WHITE, easeBack, easeInOut, easeOut, ramp } from "../theme";

// DOERS — 결과의 완성. First the thought: a plan appears in dotted lines. Then he builds exactly that, block by
// block. When the last block is in, the plan has become a thing: it lights up, a shock wave goes out, time slows
// for half a second, and he stands in front of what he made.
const F = STAGE.floor;
const [BW, BH, GAP] = [108, 70, 8];
const BX = 610;                                           // centre of the structure
/** the six places of the plan, bottom row first */
const SLOTS: [number, number][] = [
  [-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2],
].map(([c, r]) => [BX + c * (BW + GAP), F - r * (BH + GAP) - BH / 2] as [number, number]);
export const DoerScene: React.FC<{ g: number }> = ({ g }) => {
  const { start5: a, done5: d, slow5 } = CUE;
  const k = g - d;
  const done = k >= 0;
  const tau = !done ? 0 : k < slow5 ? k * 0.3 : slow5 * 0.3 + (k - slow5);
  const first = a + 26;
  const land = (i: number) => Math.round(first + (i * (d - first)) / 5);
  const me = 214;
  // his arm: up with each block, forward as it leaves
  let lift = 0;
  for (let i = 0; i < 6; i++) { const u = (g - (land(i) - 16)) / 16; if (u > 0 && u < 1) lift = Math.sin(u * Math.PI); }
  const cheer = done ? spring({ frame: tau, fps: FPS, config: { damping: 10, stiffness: 140 } }) : 0;
  const pose: Pose = done
    ? { armF: [20 + 150 * cheer, 10], armB: [-10 - 150 * cheer, -10], legF: [8, -4], legB: [-10, -4], look: 0.6, bob: 6 * Math.sin(Math.min(1, tau / 10) * Math.PI) }
    : { armF: [30 + 70 * lift, 40 - 20 * lift], armB: [10 + 30 * lift, 30], legF: [10, -6], legB: [-12, -6], look: 0.6, lean: 3 + 4 * lift };
  const plan = ramp(g, a + 8, a + 22, easeOut);
  const heat = done ? Math.max(Math.exp(-tau / 8), 0.55 + 0.1 * Math.sin(g / 8)) : 0;
  const waves = [0, 5, 11].map((delay) => (tau - delay) / 22);
  const top = SLOTS[5];
  const flag = done ? ramp(tau, 2, 9, easeBack) : 0;
  return (
    <>
      {done && <div style={{ position: "absolute", inset: 0, opacity: 0.55 * heat, background: `radial-gradient(ellipse 60% 75% at ${(BX / STAGE.w) * 100}% 62%, rgba(255,150,30,0.9) 0%, rgba(255,138,0,0.35) 45%, transparent 78%)` }} />}
      <svg width={STAGE.w} height={STAGE.h} style={{ position: "absolute", left: 0, top: 0 }}>
        <line x1={50} y1={F} x2={STAGE.w - 50} y2={F} stroke="#3A3D40" strokeWidth={3} />
        {/* the thought: the same plan, small, above his head */}
        <g opacity={ramp(g, a + 2, a + 9) * (done ? 0.35 : 1)}>
          {[0, 1].map((i) => <circle key={i} cx={me + 34 + i * 24} cy={F - 268 - i * 20} r={5 + i * 3} fill="none" stroke={WHITE} strokeWidth={3} />)}
          <g transform={`translate(${me + 110}, ${F - 330}) scale(${ramp(g, a + 4, a + 12, easeBack).toFixed(3)})`}>
            <rect x={-56} y={-40} width={112} height={78} rx={22} fill="#141414" stroke={WHITE} strokeWidth={3} />
            {SLOTS.map(([sx, sy], i) => <rect key={i} x={(sx - BX) * 0.2 - 10} y={(sy - (F - BH)) * 0.2 - 6 + 14} width={20} height={12} rx={2} fill="none" stroke={ORANGE} strokeWidth={2.5} />)}
          </g>
        </g>
        {/* the plan, life-size, in dotted lines */}
        {SLOTS.map(([sx, sy], i) => <rect key={i} x={sx - BW / 2} y={sy - BH / 2} width={BW} height={BH} rx={8} fill="none" stroke={ORANGE} strokeWidth={3} strokeDasharray="10 9" opacity={0.55 * plan * (g >= land(i) ? 0 : 1)} />)}
        {/* the blocks: from his hands to their places */}
        {SLOTS.map(([sx, sy], i) => {
          const L = land(i);
          const u = ramp(g, L - 16, L, easeInOut);
          if (g < L - 16) return null;
          const [hx, hy] = [me + 70, F - 196];
          const x = hx + (sx - hx) * u, y = hy + (sy - hy) * u - 120 * Math.sin(u * Math.PI) * (1 - 0.3 * (i > 2 ? 0 : 1));
          const sq = g >= L && g < L + 6 ? 1 - 0.14 * (1 - (g - L) / 6) : 1;
          const lit = done ? Math.min(1, tau / 2) : 0;
          return (
            <g key={i} transform={`translate(${x.toFixed(1)}, ${(y + (1 - sq) * BH * 0.5).toFixed(1)}) rotate(${((1 - u) * (i % 2 ? 24 : -24)).toFixed(1)}) scale(${(2 - sq).toFixed(3)}, ${sq.toFixed(3)})`}>
              <rect x={-BW / 2} y={-BH / 2} width={BW} height={BH} rx={8} fill={lit ? ORANGE : "#E9E9E9"} stroke={lit ? "#FFD9A6" : WHITE} strokeWidth={3} />
            </g>
          );
        })}
        {/* done: a flag on top, shock waves */}
        {done && (
          <g transform={`translate(${top[0]}, ${top[1] - BH / 2}) scale(${flag.toFixed(3)})`}>
            <line x1={0} y1={0} x2={0} y2={-74} stroke={WHITE} strokeWidth={5} strokeLinecap="round" />
            <polygon points="2,-74 54,-58 2,-42" fill={WHITE} />
          </g>
        )}
        {waves.map((u, i) => (u > 0 && u < 1 ? <circle key={i} cx={BX} cy={F - 110} r={90 + 640 * easeOut(u)} fill="none" stroke={i === 0 ? WHITE : ORANGE} strokeWidth={22 * (1 - u) + 2} opacity={0.9 * (1 - u)} /> : null))}
        <Person x={me} y={F} s={1} pose={pose} glow={done ? "rgba(255,138,0,0.55)" : undefined} />
      </svg>
      {done && tau < 6 && <div style={{ position: "absolute", inset: 0, background: "#FFE2B8", opacity: 0.55 * Math.exp(-tau / 2) }} />}
    </>
  );
};
