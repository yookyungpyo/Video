import React from "react";
import { CUE, SPAN } from "../config/cues";
import { levelOf } from "../config/levels";
import { C, Label, Q, Quadrant } from "../components/Quadrant";
import { SANS, WHITE, easeBack, easeOut, ramp, rand } from "../theme";

// THINKERS — 무한 반복. Thoughts appear as small shapes and go round and round the name on fixed orbits; a
// progress bar climbs to 99 % — and starts over. Nothing ever leaves the orbit.
const SHAPES = 15;
const ORBITS = [104, 136, 166];
const Shape: React.FC<{ kind: number; s: number }> = ({ kind, s }) => {
  const st = { fill: "none", stroke: WHITE, strokeWidth: 2.6 } as const;
  if (kind === 0) return <circle r={s} {...st} />;
  if (kind === 1) return <rect x={-s} y={-s} width={2 * s} height={2 * s} {...st} />;
  if (kind === 2) return <polygon points={`0,${-s * 1.15} ${s},${s * 0.8} ${-s},${s * 0.8}`} {...st} />;
  if (kind === 3) return <polygon points={`0,${-s * 1.2} ${s * 1.2},0 0,${s * 1.2} ${-s * 1.2},0`} {...st} />;
  return <g {...st}><line x1={-s} y1={0} x2={s} y2={0} /><line x1={0} y1={-s} x2={0} y2={s} /></g>;
};
export const Thinkers: React.FC<{ g: number }> = ({ g }) => {
  const [a, b] = SPAN.THINKERS;
  const level = levelOf("THINKERS", g);
  const on = g >= a;
  const live = g < b;
  const t = g - a;
  // after its scene the quadrant keeps circling, slowly and dimly — it never gets anywhere
  const phase = live ? t : b - a + (g - b) * 0.25;
  const round = ((Math.max(0, g - CUE.start3) % CUE.round3) + CUE.round3) % CUE.round3;
  const climbing = g >= CUE.start3 && round < CUE.climb3;
  const pct = !on || g < CUE.start3 ? 0 : climbing ? Math.min(99, Math.round(99 * easeOut(round / CUE.climb3))) : 0;
  const justReset = g >= CUE.start3 && round >= CUE.climb3;
  const pulse = on && live ? 1 + 0.055 * Math.max(0, Math.sin((t / 14) * Math.PI * 2)) : 1;
  const hold = live ? 1 : 0.45;
  return (
    <Quadrant id="THINKERS">
      {on && (
        <svg width={Q} height={Q} style={{ position: "absolute", left: 0, top: 0, opacity: (0.25 + 0.75 * level) * hold }}>
          {ORBITS.map((r, i) => <ellipse key={i} cx={C} cy={C - 16} rx={r} ry={r * 0.86} fill="none" stroke={WHITE} strokeWidth={1.2} strokeDasharray="3 9" opacity={0.28 * ramp(g, a + i * 3, a + 10 + i * 3)} />)}
          {Array.from({ length: SHAPES }, (_, i) => {
            const orbit = i % 3;
            const r = ORBITS[orbit];
            const born = a + 2 + Math.round(i * 1.6);
            const s = ramp(g, born, born + 9, easeBack);
            if (s <= 0) return null;
            const dir = orbit === 1 ? -1 : 1;
            const ang = rand(i * 4.7) * Math.PI * 2 + dir * phase * (0.05 + 0.014 * orbit);
            const x = C + Math.cos(ang) * r, y = C - 16 + Math.sin(ang) * r * 0.86;
            return <g key={i} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${(phase * (2 + i % 4) * dir).toFixed(1)}) scale(${s.toFixed(3)})`} opacity={0.5 + 0.35 * rand(i * 2.1)}><Shape kind={i % 5} s={6 + (i % 3) * 2.5} /></g>;
          })}
        </svg>
      )}
      <Label id="THINKERS" level={level} titleStyle={{ transform: `scale(${pulse.toFixed(4)})` }} />
      {/* progress: up to 99 %, and again from 0 */}
      {on && (
        <div style={{ position: "absolute", left: 38, top: Q - 62, width: Q - 76, opacity: level * hold * ramp(g, a + 4, a + 12) }}>
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "baseline", fontFamily: SANS, fontWeight: 800, color: WHITE }}>
            <span style={{ fontSize: 28, fontVariantNumeric: "tabular-nums", transform: `scale(${justReset ? 0.9 : 1})`, opacity: justReset ? 0.55 : 1 }}>{live ? pct : 0}%</span>
          </div>
          <div style={{ marginTop: 6, height: 7, borderRadius: 4, background: "rgba(255,255,255,0.16)", overflow: "hidden" }}>
            <div style={{ width: `${live ? pct : 0}%`, height: "100%", background: WHITE, borderRadius: 4 }} />
          </div>
        </div>
      )}
    </Quadrant>
  );
};
