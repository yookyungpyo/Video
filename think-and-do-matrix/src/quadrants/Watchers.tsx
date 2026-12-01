import React from "react";
import { CUE } from "../config/cues";
import { levelOf } from "../config/levels";
import { C, Label, Q, Quadrant } from "../components/Quadrant";
import { GREY, ICE, easeOut, ramp, rand } from "../theme";

// WATCHERS — 정체. Dust drifts, a clock ticks … and in the middle of the sentence time stops: the dust hangs in
// the air, the second hand is caught between two marks, the name freezes over, one grey wave goes out — and after
// that nothing in this quadrant moves again, for the rest of the film.
const N = 46;
export const Watchers: React.FC<{ g: number }> = ({ g }) => {
  const { start2: a, freeze2: f } = CUE;
  const level = levelOf("WATCHERS", g);
  const on = g >= a;
  const t = Math.min(g, f) - a;                       // the quadrant's own clock: it stops at f
  const k = g - f;                                    // frames since time stopped
  const frozen = k >= 0;
  const cold = ramp(g, f, f + 10, easeOut);
  // dust
  const dust: React.ReactNode[] = [];
  if (on) {
    for (let i = 0; i < N; i++) {
      const speed = 1.1 + rand(i * 2.3) * 2.4;
      const ang = -Math.PI / 2 + (rand(i * 5.1) - 0.5) * 1.3;
      const x = (((rand(i * 7.7) * Q + Math.cos(ang) * speed * t + Math.sin(t / 9 + i) * 5) % Q) + Q) % Q;
      const y = (((rand(i * 3.9) * Q + Math.sin(ang) * speed * t) % Q) + Q) % Q;
      const r = 1.6 + rand(i * 9.3) * 3.4;
      const fade = ramp(g, a, a + 10) * (0.35 + 0.5 * rand(i * 1.7));
      dust.push(
        <React.Fragment key={i}>
          {/* the streak a moving speck leaves — it stays behind when the speck stops */}
          <line x1={x} y1={y} x2={x - Math.cos(ang) * speed * 5} y2={y - Math.sin(ang) * speed * 5} stroke={frozen ? ICE : "#FFFFFF"} strokeWidth={r * 0.7} strokeLinecap="round" opacity={fade * (frozen ? 0.22 : 0.3)} />
          <circle cx={x} cy={y} r={r} fill={frozen ? ICE : "#FFFFFF"} opacity={fade} />
        </React.Fragment>,
      );
    }
  }
  // clock: the hand jumps every tick2 frames and is caught half-way through its last jump
  const ticks = Math.floor(Math.max(0, t - 2) / CUE.tick2);
  const part = (Math.max(0, t - 2) % CUE.tick2) / CUE.tick2;
  const stuck = frozen && k < 7 ? Math.sin(k * 2.6) * 2.4 * (1 - k / 7) : 0;      // it strains once, then gives up
  const hand = (ticks + (frozen ? Math.min(part, 0.5) : Math.min(1, part * 4))) * 30 + stuck;
  const shake = frozen && k < 4 ? [5, -4, 2, 0][k] : 0;
  const waves = [0, 7].map((d) => (k - d) / 26);
  return (
    <Quadrant id="WATCHERS">
      <div style={{ position: "absolute", inset: 0, opacity: 0.25 + 0.75 * level }}>
        <svg width={Q} height={Q} style={{ position: "absolute", left: 0, top: 0 }}>
          {dust}
          {/* grey wave from the name — one, and then nothing */}
          {waves.map((w, i) => (w > 0 && w < 1 ? <circle key={i} cx={C} cy={C - 20} r={30 + 250 * easeOut(w)} fill="none" stroke={GREY} strokeWidth={10 * (1 - w) + 1.5} opacity={0.7 * (1 - w)} /> : null))}
          {on && (
            <g transform={`translate(${Q - 62}, 62)`} opacity={ramp(g, a, a + 8) * 0.9}>
              <circle r={36} fill="#101214" stroke={frozen ? ICE : "#DADADA"} strokeWidth={3} />
              {Array.from({ length: 12 }, (_, i) => <line key={i} x1={0} y1={-31} x2={0} y2={i % 3 === 0 ? -24 : -27} stroke={frozen ? ICE : "#DADADA"} strokeWidth={i % 3 === 0 ? 3 : 1.5} transform={`rotate(${i * 30})`} />)}
              <line x1={0} y1={6} x2={0} y2={-26} stroke={frozen ? ICE : "#FFFFFF"} strokeWidth={3} strokeLinecap="round" transform={`rotate(${hand.toFixed(2)})`} />
              <circle r={3.5} fill={frozen ? ICE : "#FFFFFF"} />
            </g>
          )}
        </svg>
        {/* frost: the cell goes cold from the edges */}
        {frozen && <div style={{ position: "absolute", inset: 0, opacity: cold, background: "radial-gradient(ellipse 70% 70% at 50% 46%, transparent 40%, rgba(170,200,225,0.16) 100%)", boxShadow: "inset 0 0 40px rgba(190,215,235,0.22)" }} />}
        {frozen && k < 3 && <div style={{ position: "absolute", inset: 0, background: "#FFFFFF", opacity: [0.28, 0.14, 0.05][k] }} />}
      </div>
      <Label id="WATCHERS" level={level} titleColor={frozen ? ICE : undefined}
        titleStyle={{ transform: `translateX(${shake}px)`, textShadow: frozen ? `0 0 ${(14 * cold).toFixed(1)}px rgba(190,220,245,0.55)` : undefined, WebkitTextStroke: frozen ? `${(1.2 * cold).toFixed(2)}px rgba(235,245,255,0.9)` : undefined }} />
      {/* cracks of ice across the name */}
      {frozen && (
        <svg width={Q} height={Q} style={{ position: "absolute", left: 0, top: 0, opacity: 0.7 * cold * level }}>
          {[[40, 96, 96, 124, 132, 108], [318, 150, 262, 128, 236, 150, 200, 138], [150, 86, 176, 112, 168, 140]].map((p, i) => (
            <polyline key={i} points={p.join(" ")} fill="none" stroke="#EAF4FF" strokeWidth={1.6} pathLength={100} strokeDasharray={100} strokeDashoffset={100 * (1 - ramp(g, f + 1 + i * 2, f + 9 + i * 2, easeOut))} />
          ))}
        </svg>
      )}
    </Quadrant>
  );
};
