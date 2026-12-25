import React from "react";
import { BLUE, INK, KEYS, KR, Key, QUAD, WHITE, tint } from "../config/tokens";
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

const back = (u: number) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + 2.70158 * (u - 1) ** 3 + 1.70158 * (u - 1) ** 2);
/** how an axis is introduced (t = 0 … 1): `a` = it has the floor (everything else steps back), `d` = its name has docked */
const stage = (t: number) => { const d = smooth(clamp((t - 0.72) / 0.26)); return { pop: back(clamp(t / 0.14)), a: clamp(t / 0.08) * (1 - smooth(clamp((t - 0.7) / 0.25))), d, run: 1 - (1 - clamp((t - 0.12) / 0.5)) ** 3 }; };

/** An axis name. It is first read as a blue tag lying flat next to its axis, then docks along it. */
const AxisLabel: React.FC<{ x: number; y: number; rot: number; rx: number; ry: number; size: number; text: string; icon: "gear" | "robot"; o: number; t: number }> = ({ x, y, rot, rx, ry, size, text, icon, o, t }) => {
  const { pop, d } = stage(t);
  if (pop <= 0 || o <= 0.01) return null;
  const wide = text.length * size * 0.8, ix = -wide / 2 - size * 0.25, pw = wide + size * 2.5, ph = size * 1.95, ink = tint(WHITE, INK, d);
  return (
    <g transform={`translate(${mix(rx, x, d)} ${mix(ry, y, d)}) rotate(${rot * d}) scale(${pop * mix(1.5, 1, d)})`} opacity={o}>
      {d < 1 ? <rect x={-pw / 2 + size * 0.02} y={-ph / 2 - size * 0.34} width={pw} height={ph} rx={ph / 2} fill={BLUE} opacity={1 - d} /> : null}
      {d < 1 ? <circle cx={ix} cy={-size * 0.34} r={size * 0.78} fill={WHITE} opacity={1 - d} /> : null}
      {icon === "gear" ? <Gear x={ix} y={-size * 0.34} size={size * 1.15} sw={size * 0.12} /> : <RobotHead x={ix} y={-size * 0.22} s={size / 105} sw={size * 0.12} />}
      <text x={size * 0.55} y={0} textAnchor="middle" fontFamily={KR} fontWeight={800} fontSize={size} fill={ink} letterSpacing="-0.01em">{text}</text>
    </g>
  );
};

export const Matrix: React.FC<{
  cx: number; cy: number; S: number; big: number;
  cross: number; axes: number; labels: number;
  nudge?: [number, number];        // scene 1: how far the introduction of the Y axis and of the X axis has come (1 = done)
  cells: Record<Key, Cell>;
  mark?: { x: number; y: number; o: number };
  f: number;
}> = ({ cx, cy, S, big, cross, axes, labels, nudge = [1, 1], cells, mark, f }) => {
  const x0 = cx - S / 2, x1 = cx + S / 2, y0 = cy - S / 2, y1 = cy + S / 2, pad = 0.055 * S, ox = x0 - pad, oy = y1 + pad;
  const aw = mix(4, 7, big), dw = mix(2.5, 4, big), R = mix(0.185, 0.165, big) * S, lift = big * 0.04 * S, far = 0.07 * S, h = mix(6, 13, big);
  const dashA = axes >= 1 ? {} : { pathLength: 1, strokeDasharray: `${Math.max(0, axes)} 2` };
  const head = smooth(clamp((axes - 0.8) * 5));
  const ny = stage(nudge[0]), nx = stage(nudge[1]), ytop = y0 - far, xend = x1 + far, ts = 0.05 * S;
  const tick = (x: number, y: number, anchor: "start" | "end", text: string, on: number) => (on > 0 ? <text x={x} y={y} textAnchor={anchor} fontFamily={KR} fontWeight={800} fontSize={ts * (0.6 + 0.4 * back(on))} fill={BLUE} opacity={labels * Math.min(1, on * 3)}>{text}</text> : null);
  return (
    <g>
      {/* the two fields' borders grow from the middle */}
      {cross > 0 ? <g stroke={INK} strokeWidth={dw} strokeLinecap="round" opacity={1 - 0.75 * Math.max(ny.a, nx.a)}><line x1={cx - (cross * S) / 2} y1={cy} x2={cx + (cross * S) / 2} y2={cy} /><line x1={cx} y1={cy - (cross * S) / 2} x2={cx} y2={cy + (cross * S) / 2} /></g> : null}
      {axes > 0 ? (
        <g stroke={BLUE} strokeWidth={aw} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <g opacity={1 - 0.7 * nx.a}>
            <path d={`M ${ox} ${oy} L ${ox} ${ytop}`} {...dashA} />
            {head > 0 ? <path d={`M ${ox - h} ${ytop + h * 1.25} L ${ox} ${ytop} L ${ox + h} ${ytop + h * 1.25}`} opacity={head} /> : null}
          </g>
          <g opacity={1 - 0.7 * ny.a}>
            <path d={`M ${ox} ${oy} L ${xend} ${oy}`} {...dashA} />
            {head > 0 ? <path d={`M ${xend - h * 1.25} ${oy - h} L ${xend} ${oy} L ${xend - h * 1.25} ${oy + h}`} opacity={head} /> : null}
          </g>
        </g>
      ) : null}
      {/* the nudge: a point runs along the axis from "low" to "high", and the axis thickens behind it */}
      {([[ny, ox, oy, ox, ytop], [nx, ox, oy, xend, oy]] as const).map(([n, ax, ay, bx, by], i) => {
        if (n.a <= 0.01) return null;
        const px = mix(ax, bx, n.run), py = mix(ay, by, n.run), hit = clamp((n.run - 0.97) * 40), ring = n.run >= 1 ? frac(f / 14) : 0;
        return (
          <g key={i} opacity={n.a}>
            <line x1={ax} y1={ay} x2={px} y2={py} stroke={BLUE} strokeWidth={aw * 2.3} strokeLinecap="round" />
            <circle cx={px} cy={py} r={aw * (2.2 + 0.5 * Math.sin(f * 0.9))} fill={BLUE} />
            <circle cx={px} cy={py} r={aw * 1.0} fill={WHITE} />
            {hit > 0 ? <circle cx={bx} cy={by} r={aw * (3 + 5 * ring)} fill="none" stroke={BLUE} strokeWidth={aw * 0.8 * (1 - ring)} opacity={1 - ring} /> : null}
          </g>
        );
      })}
      {labels > 0.01 ? (
        <>
          {tick(ox - 0.03 * S, y1 - 0.02 * S, "end", "낮음", clamp((nudge[0] - 0.1) / 0.1))}{tick(ox - 0.03 * S, y0 + 0.055 * S, "end", "높음", clamp((nudge[0] - 0.56) / 0.1))}
          {tick(x0 + 0.01 * S, oy + 0.1 * S, "start", "낮음", clamp((nudge[1] - 0.1) / 0.1))}{tick(x1 - 0.01 * S, oy + 0.1 * S, "end", "높음", clamp((nudge[1] - 0.56) / 0.1))}
          <AxisLabel x={ox - 0.058 * S} y={cy} rot={-90} rx={ox + 0.33 * S} ry={y0 - 0.01 * S} size={0.054 * S} text="업무 역량" icon="gear" o={labels} t={nudge[0]} />
          <AxisLabel x={cx} y={oy + 0.1 * S} rot={0} rx={xend - 0.385 * S} ry={oy - 0.09 * S} size={0.054 * S} text="AI 활용 역량" icon="robot" o={labels} t={nudge[1]} />
        </>
      ) : null}
      {KEYS.map((k) => {
        const c = cells[k], x = cx + (k[1] === "r" ? 1 : -1) * S / 4, y = cy + (k[0] === "b" ? 1 : -1) * S / 4 - lift;
        const r = R * c.disc * (1 + 0.1 * (c.bump ?? 0)), fs = (2 * R) / 98, showFace = smooth(clamp((big - 0.25) / 0.4));
        return (
          <g key={k}>
            {(c.rays ?? 0) > 0.5 ? [0, 0.5].map((o) => { const u = frac(f / 30 + o); return <circle key={o} cx={x} cy={y} r={R + (0.004 + 0.022 * u) * S} fill="none" stroke={BLUE} strokeWidth={dw * 1.2 * (1 - u)} opacity={0.7 * (1 - u) * clamp((c.rays ?? 0) * 2 - 1)} />; }) : null}
            {(c.rays ?? 0) > 0.01 ? <g stroke={BLUE} strokeWidth={dw * 1.3} strokeLinecap="round" opacity={clamp((c.rays ?? 0) * 2)}>{Array.from({ length: 9 }, (_, i) => { const a = ((-210 + i * 30) * Math.PI) / 180, a0 = R + 0.024 * S, a1 = R + (0.04 + 0.022 * (c.rays ?? 0) + 0.011 * Math.sin((f * Math.PI) / 15 + i * 0.7)) * S; return <line key={i} x1={x + Math.cos(a) * a0} y1={y + Math.sin(a) * a0} x2={x + Math.cos(a) * a1} y2={y + Math.sin(a) * a1} />; })}</g> : null}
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
