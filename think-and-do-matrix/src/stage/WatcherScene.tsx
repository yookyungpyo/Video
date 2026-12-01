import React from "react";
import { CUE } from "../config/cues";
import { Person } from "../components/Person";
import { GREY, ICE, STAGE, WHITE, easeOut, ramp } from "../theme";

// WATCHERS — 정체. Work slides past him. He does not touch it; only his gaze follows it (the dotted line).
// In the middle of the sentence time stops — the work stops where it is, and nothing here moves again.
const F = STAGE.floor;
const ME = 300, S = 1.34;
export const WatcherScene: React.FC<{ g: number }> = ({ g }) => {
  const { start2: a, freeze2: f } = CUE;
  const t = Math.min(g, f) - a;                          // the stage's own clock — it stops at f
  const k = g - f;
  const frozen = k >= 0;
  const cold = ramp(g, f, f + 10, easeOut);
  const speed = 760 / (f - a);
  const boxes = [-130 + t * speed, -130 + Math.max(0, t - 34) * speed - 60];          // the second one follows
  const c = frozen ? ICE : WHITE;
  const [hx, hy] = [ME + 6, F - 246 * S];                // his head
  const [bx, by] = [boxes[0], F - 66];
  const dash = frozen ? 0 : -t * 3;
  const waves = [0, 8].map((d) => (k - d) / 30);
  return (
    <svg width={STAGE.w} height={STAGE.h} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs><radialGradient id="frost"><stop offset="0" stopColor="#BFD9EE" stopOpacity={0.3} /><stop offset="1" stopColor="#BFD9EE" stopOpacity={0} /></radialGradient></defs>
      {frozen && <ellipse cx={ME + 150} cy={F - 200} rx={500} ry={236} fill="url(#frost)" opacity={cold + (k < 3 ? [0.9, 0.5, 0.2][k] : 0)} />}
      <line x1={50} y1={F} x2={STAGE.w - 50} y2={F} stroke="#2E3033" strokeWidth={4} strokeLinecap="round" />
      {/* the work: two boxes sliding by */}
      {boxes.map((x, i) => (
        <g key={i} transform={`translate(${x.toFixed(1)}, ${F})`} opacity={ramp(g, a + (i ? 34 : 0), a + (i ? 40 : 6))}>
          <rect x={-74} y={-132} width={148} height={132} rx={12} fill="#141618" stroke={c} strokeWidth={7} />
          <line x1={-74} y1={-86} x2={74} y2={-86} stroke={c} strokeWidth={5} />
          {!frozen && [0, 1, 2].map((j) => <line key={j} x1={-100 - j * 26} y1={-104 + j * 34} x2={-140 - j * 30} y2={-104 + j * 34} stroke={WHITE} strokeWidth={5} strokeLinecap="round" opacity={0.25} />)}
        </g>
      ))}
      {/* his gaze — the only thing he does */}
      {bx > ME - 400 && <line x1={hx + 34} y1={hy} x2={bx} y2={by - 20} stroke={c} strokeWidth={5} strokeDasharray="4 18" strokeDashoffset={dash} strokeLinecap="round" opacity={0.75 * ramp(g, a + 4, a + 12)} />}
      {waves.map((u, i) => (u > 0 && u < 1 ? <circle key={i} cx={ME} cy={F - 200} r={70 + 620 * easeOut(u)} fill="none" stroke={GREY} strokeWidth={14 * (1 - u) + 2} opacity={0.55 * (1 - u)} /> : null))}
      <Person x={ME} y={F} s={S} color={c} pose={{ armF: [5, 6], armB: [-7, 6], legF: [5, -3], legB: [-6, -3], nod: frozen ? 10 : Math.max(-10, Math.min(10, (bx - ME) / 40)) }} glow={frozen ? `rgba(190,220,245,${(0.7 * cold).toFixed(2)})` : undefined} />
    </svg>
  );
};
