import React from "react";
import { spring } from "remotion";
import { CUE } from "../config/cues";
import { Person, Pose } from "../components/Person";
import { FPS, ORANGE, STAGE, WHITE, easeBack, easeInOut, easeOut, ramp } from "../theme";

// DOERS — 결과의 완성. First the thought: the plan stands there in dotted lines. Then he builds exactly that,
// block by block. When the last one is in, the plan has become a thing: it lights up, a shock wave goes out, time
// slows for half a second.
const F = STAGE.floor;
const ME = 220, S = 1.34;
const [BW, BH, GAP] = [150, 98, 10];
const BX = 700;                                           // centre of the structure
/** the six places of the plan, bottom row first */
const SLOTS: [number, number][] = [[-1, 0], [0, 0], [1, 0], [-0.5, 1], [0.5, 1], [0, 2]].map(([c, r]) => [BX + c * (BW + GAP), F - r * (BH + GAP) - BH / 2] as [number, number]);
export const DoerScene: React.FC<{ g: number }> = ({ g }) => {
  const { start5: a, done5: d, slow5 } = CUE;
  const k = g - d;
  const done = k >= 0;
  const tau = !done ? 0 : k < slow5 ? k * 0.3 : slow5 * 0.3 + (k - slow5);
  const first = a + 26;
  const land = (i: number) => Math.round(first + (i * (d - first)) / 5);
  let lift = 0;                                           // his arms: up with each block, forward as it leaves
  for (let i = 0; i < 6; i++) { const u = (g - (land(i) - 16)) / 16; if (u > 0 && u < 1) lift = Math.sin(u * Math.PI); }
  const cheer = done ? spring({ frame: tau, fps: FPS, config: { damping: 10, stiffness: 140 } }) : 0;
  const pose: Pose = done
    ? { armF: [24 + 112 * cheer, 10], armB: [-14 - 112 * cheer, -10], legF: [8, -4], legB: [-10, -4], bob: 8 * Math.sin(Math.min(1, tau / 10) * Math.PI) }
    : { armF: [34 + 70 * lift, 44 - 24 * lift], armB: [14 + 34 * lift, 34], legF: [10, -6], legB: [-12, -6], lean: 3 + 5 * lift };
  const plan = ramp(g, a + 6, a + 20, easeOut);
  const heat = done ? Math.max(Math.exp(-tau / 8), 0.6 + 0.1 * Math.sin(g / 8)) : 0;
  const waves = [0, 5, 11].map((delay) => (tau - delay) / 24);
  const top = SLOTS[5];
  const flag = done ? ramp(tau, 2, 9, easeBack) : 0;
  return (
    <svg width={STAGE.w} height={STAGE.h} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <radialGradient id="warm"><stop offset="0" stopColor="#FFA533" stopOpacity={0.6} /><stop offset="0.5" stopColor={ORANGE} stopOpacity={0.22} /><stop offset="1" stopColor={ORANGE} stopOpacity={0} /></radialGradient>
        <radialGradient id="flash"><stop offset="0" stopColor="#FFE9C8" stopOpacity={0.9} /><stop offset="1" stopColor="#FFE9C8" stopOpacity={0} /></radialGradient>
      </defs>
      {done && <ellipse cx={BX} cy={F - 200} rx={540} ry={250} fill="url(#warm)" opacity={heat} />}
      <line x1={50} y1={F} x2={STAGE.w - 50} y2={F} stroke="#2E3033" strokeWidth={4} strokeLinecap="round" />
      {/* the plan, in dotted lines */}
      {SLOTS.map(([sx, sy], i) => <rect key={i} x={sx - BW / 2} y={sy - BH / 2} width={BW} height={BH} rx={12} fill="none" stroke={ORANGE} strokeWidth={4} strokeDasharray="12 11" opacity={0.6 * plan * (g >= land(i) ? 0 : 1)} />)}
      {/* the blocks: from his hands to their places */}
      {SLOTS.map(([sx, sy], i) => {
        const L = land(i);
        if (g < L - 16) return null;
        const u = ramp(g, L - 16, L, easeInOut);
        const [hx, hy] = [ME + 105, F - 278];
        const x = hx + (sx - hx) * u, y = hy + (sy - hy) * u - 150 * Math.sin(u * Math.PI) * (i > 2 ? 0.6 : 1);
        const sq = g >= L && g < L + 6 ? 1 - 0.14 * (1 - (g - L) / 6) : 1;
        const lit = done ? Math.min(1, tau / 2) : 0;
        const grow = ramp(g, L - 16, L - 9, easeOut);
        return (
          <g key={i} transform={`translate(${x.toFixed(1)}, ${(y + (1 - sq) * BH * 0.5).toFixed(1)}) rotate(${((1 - u) * (i % 2 ? 22 : -22)).toFixed(1)}) scale(${((2 - sq) * (0.5 + 0.5 * grow)).toFixed(3)}, ${(sq * (0.5 + 0.5 * grow)).toFixed(3)})`}>
            <rect x={-BW / 2} y={-BH / 2} width={BW} height={BH} rx={12} fill={lit ? ORANGE : "#ECECEC"} stroke={lit ? "#FFD9A6" : WHITE} strokeWidth={4} />
          </g>
        );
      })}
      {done && (
        <g transform={`translate(${top[0]}, ${top[1] - BH / 2}) scale(${flag.toFixed(3)})`}>
          <line x1={0} y1={0} x2={0} y2={-92} stroke={WHITE} strokeWidth={7} strokeLinecap="round" />
          <polygon points="3,-92 70,-72 3,-52" fill={WHITE} />
        </g>
      )}
      {waves.map((u, i) => (u > 0 && u < 1 ? <circle key={i} cx={BX} cy={F - 160} r={120 + 820 * easeOut(u)} fill="none" stroke={i === 0 ? WHITE : ORANGE} strokeWidth={26 * (1 - u) + 2} opacity={0.9 * (1 - u)} /> : null))}
      {done && tau < 6 && <ellipse cx={BX} cy={F - 200} rx={560} ry={250} fill="url(#flash)" opacity={Math.exp(-tau / 2)} />}
      <Person x={ME} y={F} s={S} pose={pose} glow={done ? "rgba(255,138,0,0.6)" : undefined} />
    </svg>
  );
};
