import React from "react";
import { BASE, BLUE, GREY, INK, KR, WHITE, tint } from "../config/tokens";
import { clamp, smooth } from "./motion";
import { Gear, RobotHead } from "./Props";

/** The data panel under the stage: two gauges (work · AI) that every scene drives, next to the matrix navigator.
 *  It sits on a white card, so it stays readable when the screen turns blue. */
export const GAUGE = { x: 168, w: 470, rows: [1372, 1476] };
const Gauge: React.FC<{ y: number; v: number; label: string; icon: "gear" | "robot"; draw: number; f: number; id: string; jolt: number }> = ({ y, v, label, icon, draw, f, id, jolt }) => {
  const { x, w } = GAUGE, hh = 38, by = y + 46, val = clamp(v, 0, 1.03);
  const color = tint(GREY, BLUE, smooth(clamp((val - 0.2) / 0.22)));
  const fillW = Math.max(0, (w - 12) * Math.min(1, val));
  const dx = jolt * 5 * Math.sin(f * 2.4);
  return (
    <g transform={`translate(${dx} 0)`}>
      <g opacity={smooth(clamp(draw * 2))}>
        {icon === "gear" ? <Gear x={116} y={y + 50} size={62} rot={v * 220} sw={5} /> : <RobotHead x={116} y={y + 55} s={0.55} sw={5} on={smooth(clamp((val - 0.2) / 0.22))} mood={val > 0.5 ? "happy" : "sleep"} />}
        <text x={x} y={y + 31} fontFamily={KR} fontWeight={800} fontSize={31} fill={INK} letterSpacing="-0.01em">{label}</text>
        <text x={x + w} y={y + 31} textAnchor="end" fontFamily={KR} fontWeight={800} fontSize={31} fill={color} style={{ fontVariantNumeric: "tabular-nums" }}>{Math.round(Math.min(1, val) * 100)}%</text>
      </g>
      <clipPath id={id}><rect x={x + 6} y={by + 6} width={fillW} height={hh - 12} rx={(hh - 12) / 2} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={by} width={w} height={hh} fill={color} />
        {Array.from({ length: 11 }, (_, i) => <line key={i} x1={x + 44 * (i + 1) + 7} y1={by} x2={x + 44 * (i + 1) - 7} y2={by + hh} stroke={WHITE} strokeWidth={5} />)}
      </g>
      <rect x={x} y={by} width={w} height={hh} rx={hh / 2} fill="none" stroke={INK} strokeWidth={5} pathLength={1} strokeDasharray={`${clamp(draw)} 2`} />
    </g>
  );
};

export const Hud: React.FC<{ f: number; show: number; work: number; ai: number; jolt?: number }> = ({ f, show, work, ai, jolt = 0 }) => {
  if (show <= 0.004) return null;
  return (
    <g opacity={smooth(clamp(show * 1.6))}>
      <rect x={54} y={BASE + 2} width={972} height={246} rx={30} fill={WHITE} />
      <line x1={84} y1={BASE} x2={84 + 912 * smooth(show)} y2={BASE} stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <g transform={`translate(0 ${(1 - smooth(show)) * 26})`}>
        <Gauge y={GAUGE.rows[0]} v={work} label="업무 역량" icon="gear" draw={show} f={f} id="gauge-work" jolt={jolt} />
        <Gauge y={GAUGE.rows[1]} v={ai} label="AI 활용 역량" icon="robot" draw={show} f={f} id="gauge-ai" jolt={jolt} />
      </g>
    </g>
  );
};
