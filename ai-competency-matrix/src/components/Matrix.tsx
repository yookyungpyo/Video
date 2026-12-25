import React from "react";
import { BLUE, INK, KEYS, KR, Key, QUAD, WHITE } from "../config/tokens";
import { ART, Ink } from "./Ink";
import { clamp, mix, smooth, frac } from "./motion";
import { Gear, RobotHead } from "./Props";

/** The 2 × 2 competency matrix — all code, so every field can be driven on its own.
 *  Y: how good at the work · X: how good with AI.  It is one object for the whole film: the stage of scenes 1, 7 and 10,
 *  and the small navigator in the data panel in between. */
export type Cell = {
  disc: number;            // size of the field's disc, 0 … 1
  color: string;           // its colour right now
  face: number;            // how much of the character is drawn
  line?: string;           // colour of the character's lines
  label: number; labelColor?: string;
  ask?: number;            // the open field: dashed ring and a question mark
  cross?: number;          // "this is not enough" mark
  rays?: number; bump?: number;
};
const FACE = Object.fromEntries(KEYS.map((k) => {
  const q = ART.p07.strokes.filter((s) => s.g === "f_" + k).flatMap((s) => s.p), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]);
  return [k, { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: Math.min(...ys) + 40 }];
})) as Record<Key, { cx: number; cy: number }>;

const AxisLabel: React.FC<{ x: number; y: number; rot: number; size: number; text: string; icon: "gear" | "robot"; o: number }> = ({ x, y, rot, size, text, icon, o }) => {
  const wide = text.length * size * 0.8, ix = -wide / 2 - size * 0.25;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`} opacity={o}>
      {icon === "gear" ? <Gear x={ix} y={-size * 0.34} size={size * 1.15} sw={size * 0.12} /> : <RobotHead x={ix} y={-size * 0.22} s={size / 105} sw={size * 0.12} />}
      <text x={size * 0.55} y={0} textAnchor="middle" fontFamily={KR} fontWeight={800} fontSize={size} fill={INK} letterSpacing="-0.01em">{text}</text>
    </g>
  );
};

export const Matrix: React.FC<{
  cx: number; cy: number; S: number; big: number;
  cross: number; axes: number; labels: number;
  cells: Record<Key, Cell>;
  mark?: { x: number; y: number; o: number };
  f: number;
}> = ({ cx, cy, S, big, cross, axes, labels, cells, mark, f }) => {
  const x0 = cx - S / 2, x1 = cx + S / 2, y0 = cy - S / 2, y1 = cy + S / 2, pad = 0.055 * S, ox = x0 - pad, oy = y1 + pad;
  const aw = mix(4, 7, big), dw = mix(2.5, 4, big), R = mix(0.185, 0.165, big) * S, lift = big * 0.04 * S, far = 0.07 * S, h = mix(6, 13, big);
  const dashA = axes >= 1 ? {} : { pathLength: 1, strokeDasharray: `${Math.max(0, axes)} 2` };
  const head = smooth(clamp((axes - 0.8) * 5));
  return (
    <g>
      {/* the two fields' borders grow from the middle */}
      {cross > 0 ? <g stroke={INK} strokeWidth={dw} strokeLinecap="round"><line x1={cx - (cross * S) / 2} y1={cy} x2={cx + (cross * S) / 2} y2={cy} /><line x1={cx} y1={cy - (cross * S) / 2} x2={cx} y2={cy + (cross * S) / 2} /></g> : null}
      {axes > 0 ? (
        <g stroke={BLUE} strokeWidth={aw} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={`M ${ox} ${oy} L ${ox} ${y0 - far}`} {...dashA} /><path d={`M ${ox} ${oy} L ${x1 + far} ${oy}`} {...dashA} />
          {head > 0 ? <g opacity={head}><path d={`M ${ox - h} ${y0 - far + h * 1.25} L ${ox} ${y0 - far} L ${ox + h} ${y0 - far + h * 1.25}`} /><path d={`M ${x1 + far - h * 1.25} ${oy - h} L ${x1 + far} ${oy} L ${x1 + far - h * 1.25} ${oy + h}`} /></g> : null}
        </g>
      ) : null}
      {labels > 0.01 ? <><AxisLabel x={ox - 0.058 * S} y={cy} rot={-90} size={0.054 * S} text="업무 역량" icon="gear" o={labels} /><AxisLabel x={cx} y={oy + 0.1 * S} rot={0} size={0.054 * S} text="AI 활용 역량" icon="robot" o={labels} /></> : null}
      {KEYS.map((k) => {
        const c = cells[k], x = cx + (k[1] === "r" ? 1 : -1) * S / 4, y = cy + (k[0] === "b" ? 1 : -1) * S / 4 - lift;
        const r = R * c.disc * (1 + 0.1 * (c.bump ?? 0)), fs = (2 * R) / 98, showFace = smooth(clamp((big - 0.25) / 0.4));
        return (
          <g key={k}>
            {(c.rays ?? 0) > 0.5 ? [0, 0.5].map((o) => { const u = frac(f / 40 + o); return <circle key={o} cx={x} cy={y} r={R + (0.004 + 0.022 * u) * S} fill="none" stroke={BLUE} strokeWidth={dw * 1.2 * (1 - u)} opacity={0.7 * (1 - u) * clamp((c.rays ?? 0) * 2 - 1)} />; }) : null}
            {(c.rays ?? 0) > 0.01 ? <g stroke={BLUE} strokeWidth={dw * 1.3} strokeLinecap="round" opacity={clamp((c.rays ?? 0) * 2)}>{Array.from({ length: 9 }, (_, i) => { const a = ((-210 + i * 30) * Math.PI) / 180, a0 = R + 0.024 * S, a1 = R + (0.04 + 0.022 * (c.rays ?? 0) + 0.011 * Math.sin(f * 0.21 + i * 0.7)) * S; return <line key={i} x1={x + Math.cos(a) * a0} y1={y + Math.sin(a) * a0} x2={x + Math.cos(a) * a1} y2={y + Math.sin(a) * a1} />; })}</g> : null}
            {c.disc > 0.01 ? <circle cx={x} cy={y} r={r} fill={c.color} stroke={INK} strokeWidth={dw} /> : null}
            {c.disc > 0.5 && c.face > 0 && showFace > 0.01 ? (
              <g opacity={showFace} clipPath={`url(#mx-${k})`}>
                <clipPath id={`mx-${k}`}><circle cx={x} cy={y} r={Math.max(1, r - dw / 2)} /></clipPath>
                <g transform={`translate(${x} ${y + 0.012 * S}) scale(${fs * (1 + 0.1 * (c.bump ?? 0))}) translate(${-FACE[k].cx} ${-FACE[k].cy})`}><Ink panel="p07" groups={["f_" + k]} sw={mix(3.2, 5.2, big) / fs} d={c.face} color={c.line ?? INK} spread={0.5} /></g>
              </g>
            ) : null}
            {(c.ask ?? 0) > 0.01 ? (
              <g opacity={clamp((c.ask ?? 0) * 1.5)}>
                <circle cx={x} cy={y} r={R * (0.96 + 0.04 * Math.sin(f * 0.35))} fill={WHITE} stroke={BLUE} strokeWidth={dw * 1.2} strokeDasharray={`${0.045 * S} ${0.04 * S}`} strokeDashoffset={-f * 0.012 * S} strokeLinecap="round" />
                <text x={x} y={y + 0.075 * S} textAnchor="middle" fontFamily={KR} fontWeight={800} fontSize={0.2 * S * (0.6 + 0.4 * clamp(c.ask ?? 0)) * (1 + 0.05 * Math.sin(f * 0.35))} fill={BLUE}>?</text>
              </g>
            ) : null}
            {(c.cross ?? 0) > 0.01 ? <g transform={`translate(${x + 0.122 * S} ${y - 0.122 * S}) scale(${c.cross})`}><circle r={0.05 * S} fill={INK} /><path d={`M ${-0.018 * S} ${-0.018 * S} L ${0.018 * S} ${0.018 * S} M ${0.018 * S} ${-0.018 * S} L ${-0.018 * S} ${0.018 * S}`} stroke={WHITE} strokeWidth={dw * 1.2} strokeLinecap="round" /></g> : null}
            {c.label > 0.01 && big > 0.5 ? <text x={x} y={y + R + 0.073 * S} textAnchor="middle" fontFamily={KR} fontWeight={800} fontSize={0.044 * S} fill={c.labelColor ?? INK} opacity={c.label * smooth(clamp((big - 0.5) * 2))} letterSpacing="0.01em">{QUAD[k].name}</text> : null}
          </g>
        );
      })}
      {mark && mark.o > 0.01 ? <rect x={mark.x - S / 4 + 5} y={mark.y - S / 4 + 5} width={S / 2 - 10} height={S / 2 - 10} rx={12} fill="none" stroke={INK} strokeWidth={4.5} opacity={mark.o} /> : null}
    </g>
  );
};
