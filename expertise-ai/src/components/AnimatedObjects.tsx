import React from "react";
import { BLUE, COLOR, INK, KR, STROKE, Tone, WHITE } from "../config/designTokens";
import { rnd } from "./motion";

/** Everything drawn here follows the storyboard's language: flat colour, one bold round outline, no gradients.
 *  All props are placed by their centre (x, y) and can be turned and scaled. */
type Place = { x: number; y: number; r?: number; s?: number; sx?: number; sy?: number; o?: number };
const At: React.FC<Place & { w: number; h: number; children: React.ReactNode; origin?: string }> = ({ x, y, r = 0, s = 1, sx = 1, sy = 1, o = 1, w, h, children, origin = "50% 50%" }) =>
  o <= 0.003 || s <= 0.003 ? null : (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: x - w / 2, top: y - h / 2, overflow: "visible", opacity: o, transformOrigin: origin, transform: `rotate(${r}deg) scale(${s * sx}, ${s * sy})` }}>{children}</svg>
  );
const line = { stroke: INK, strokeWidth: STROKE, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** an image card — what the AI turns out. kind: ok · flip (upside down) · split (halves do not meet) · blank · doc */
export const Card: React.FC<Place & { w?: number; kind?: "ok" | "flip" | "split" | "blank" | "doc" | "mess"; fill?: Tone; ink?: Tone }> = ({ w = 200, kind = "ok", fill = "white", ink = "blue", ...p }) => {
  const h = w * 0.72, c = COLOR[ink], sw = Math.max(5, w * 0.045);
  const mountain = `M ${w * 0.12} ${h * 0.78} L ${w * 0.36} ${h * 0.42} Q ${w * 0.42} ${h * 0.36} ${w * 0.48} ${h * 0.46} L ${w * 0.58} ${h * 0.6} L ${w * 0.68} ${h * 0.5} Q ${w * 0.73} ${h * 0.46} ${w * 0.78} ${h * 0.53} L ${w * 0.9} ${h * 0.78} Z`;
  return (
    <At {...p} w={w} h={h}>
      <rect x={sw / 2} y={sw / 2} width={w - sw} height={h - sw} rx={w * 0.07} fill={COLOR[fill]} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
      {kind === "ok" ? <><path d={mountain} fill={c} /><circle cx={w * 0.74} cy={h * 0.27} r={w * 0.07} fill={c} /></> : null}
      {kind === "flip" ? <g transform={`rotate(180 ${w / 2} ${h / 2})`}><path d={mountain} fill={c} /><circle cx={w * 0.74} cy={h * 0.27} r={w * 0.07} fill={c} /></g> : null}
      {kind === "split" ? <>
        <g clipPath={`inset(0 ${w * 0.5}px 0 0)`}><path d={mountain} fill={c} transform={`translate(0 ${-h * 0.16})`} /></g>
        <g clipPath={`inset(0 0 0 ${w * 0.5}px)`}><path d={mountain} fill={c} transform={`translate(0 ${h * 0.1})`} /><circle cx={w * 0.74} cy={h * 0.74} r={w * 0.07} fill={c} /></g>
        <line x1={w * 0.5} y1={h * 0.12} x2={w * 0.5} y2={h * 0.88} stroke={INK} strokeWidth={sw * 0.6} strokeDasharray={`${sw} ${sw * 1.4}`} />
      </> : null}
      {kind === "doc" ? [0.26, 0.42, 0.58, 0.74].map((k, i) => <line key={i} x1={w * 0.16} y1={h * k} x2={w * (i === 3 ? 0.55 : 0.84)} y2={h * k} stroke={i === 0 ? c : INK} strokeWidth={sw * 0.9} strokeLinecap="round" />) : null}
      {kind === "mess" ? <>
        <circle cx={w * 0.3} cy={h * 0.62} r={w * 0.13} fill={c} /><circle cx={w * 0.52} cy={h * 0.36} r={w * 0.09} fill={c} /><circle cx={w * 0.74} cy={h * 0.66} r={w * 0.11} fill={c} />
        <path d={`M ${w * 0.14} ${h * 0.3} L ${w * 0.4} ${h * 0.24} M ${w * 0.6} ${h * 0.8} L ${w * 0.88} ${h * 0.3}`} stroke={c} strokeWidth={sw} strokeLinecap="round" />
      </> : null}
    </At>
  );
};

/** a book lying flat (the senior's stack) */
export const Book: React.FC<Place & { w?: number; h?: number; spine?: Tone }> = ({ w = 420, h = 78, spine = "blue", ...p }) => (
  <At {...p} w={w} h={h}>
    <path d={`M ${STROKE / 2} ${STROKE / 2} H ${w - h * 0.42} Q ${w - STROKE / 2} ${h / 2} ${w - h * 0.42} ${h - STROKE / 2} H ${STROKE / 2} Z`} fill={WHITE} {...line} />
    <path d={`M ${w * 0.72} ${STROKE / 2} H ${w - h * 0.42} Q ${w - STROKE / 2} ${h / 2} ${w - h * 0.42} ${h - STROKE / 2} H ${w * 0.72} Z`} fill={COLOR[spine]} {...line} />
    <line x1={w * 0.08} y1={h * 0.5} x2={w * 0.5} y2={h * 0.5} stroke={INK} strokeWidth={STROKE * 0.6} strokeLinecap="round" />
  </At>
);

/** a sheet of paper with lines of text */
export const Sheet: React.FC<Place & { w?: number; tone?: Tone }> = ({ w = 190, tone = "blue", ...p }) => {
  const h = w * 1.28;
  return (
    <At {...p} w={w} h={h}>
      <rect x={STROKE / 2} y={STROKE / 2} width={w - STROKE} height={h - STROKE} rx={14} fill={WHITE} {...line} />
      {[0.2, 0.36, 0.52, 0.68].map((k, i) => <line key={i} x1={w * 0.18} y1={h * k} x2={w * (i === 3 ? 0.5 : 0.82)} y2={h * k} stroke={i === 0 ? COLOR[tone] : INK} strokeWidth={STROKE * 0.8} strokeLinecap="round" />)}
    </At>
  );
};

/** a plan: the expert's kind of document */
export const Blueprint: React.FC<Place & { w?: number }> = ({ w = 170, ...p }) => (
  <At {...p} w={w} h={w}>
    <rect x={STROKE / 2} y={STROKE / 2} width={w - STROKE} height={w - STROKE} rx={16} fill={WHITE} {...line} />
    <path d={`M ${w * 0.22} ${w * 0.72} V ${w * 0.3} H ${w * 0.56} V ${w * 0.52} H ${w * 0.78} V ${w * 0.72} Z`} fill="none" stroke={INK} strokeWidth={STROKE * 0.7} strokeLinejoin="round" />
    <line x1={w * 0.22} y1={w * 0.52} x2={w * 0.56} y2={w * 0.52} stroke={INK} strokeWidth={STROKE * 0.5} />
  </At>
);

export const Check: React.FC<Place & { size?: number; fill?: Tone; mark?: Tone; draw?: number }> = ({ size = 120, fill = "blue", mark = "white", draw = 1, ...p }) => (
  <At {...p} w={size} h={size}>
    <circle cx={size / 2} cy={size / 2} r={size / 2 - STROKE / 2} fill={COLOR[fill]} {...line} />
    <path d={`M ${size * 0.28} ${size * 0.52} L ${size * 0.45} ${size * 0.68} L ${size * 0.73} ${size * 0.36}`} fill="none" stroke={COLOR[mark]} strokeWidth={size * 0.12} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} />
  </At>
);

export const Cross: React.FC<Place & { size?: number; tone?: Tone; weight?: number }> = ({ size = 160, tone = "ink", weight = 0.2, ...p }) => (
  <At {...p} w={size} h={size}>
    <path d={`M ${size * 0.16} ${size * 0.16} L ${size * 0.84} ${size * 0.84} M ${size * 0.84} ${size * 0.16} L ${size * 0.16} ${size * 0.84}`} stroke={COLOR[tone]} strokeWidth={size * weight} strokeLinecap="round" />
  </At>
);

/** the AI as an icon (the one on the junior's laptop) */
export const RobotIcon: React.FC<Place & { size?: number; face?: Tone; shell?: Tone; eyes?: Tone; outline?: boolean }> = ({ size = 160, face = "blue", shell = "white", eyes = "white", outline = true, ...p }) => {
  const w = size, h = size * 0.95;
  return (
    <At {...p} w={w} h={h}>
      <line x1={w / 2} y1={h * 0.3} x2={w / 2} y2={h * 0.13} stroke={outline ? INK : COLOR[shell]} strokeWidth={STROKE * 1.5} strokeLinecap="round" />
      <circle cx={w / 2} cy={h * 0.1} r={w * 0.075} fill={COLOR[shell]} stroke={outline ? INK : "none"} strokeWidth={STROKE} />
      <rect x={w * 0.02} y={h * 0.5} width={w * 0.96} height={h * 0.26} rx={w * 0.09} fill={COLOR[shell]} stroke={outline ? INK : "none"} strokeWidth={STROKE} />
      <rect x={w * 0.12} y={h * 0.3} width={w * 0.76} height={h * 0.64} rx={w * 0.2} fill={COLOR[shell]} stroke={outline ? INK : "none"} strokeWidth={STROKE} strokeLinejoin="round" />
      <rect x={w * 0.21} y={h * 0.39} width={w * 0.58} height={h * 0.46} rx={w * 0.14} fill={COLOR[face]} />
      <circle cx={w * 0.38} cy={h * 0.62} r={w * 0.062} fill={COLOR[eyes]} /><circle cx={w * 0.62} cy={h * 0.62} r={w * 0.062} fill={COLOR[eyes]} />
    </At>
  );
};

/** a clock whose hands run: t = turns of the minute hand */
export const Clock: React.FC<Place & { size?: number; t: number; face?: Tone }> = ({ size = 220, t, face = "white", ...p }) => {
  const c = size / 2;
  return (
    <At {...p} w={size} h={size}>
      <circle cx={c} cy={c} r={c - STROKE} fill={COLOR[face]} stroke={INK} strokeWidth={STROKE * 1.5} />
      {[0, 90, 180, 270].map((a) => <line key={a} x1={c} y1={STROKE * 3.2} x2={c} y2={STROKE * 5} stroke={INK} strokeWidth={STROKE * 0.9} strokeLinecap="round" transform={`rotate(${a} ${c} ${c})`} />)}
      <line x1={c} y1={c} x2={c} y2={c * 0.34} stroke={INK} strokeWidth={STROKE * 1.1} strokeLinecap="round" transform={`rotate(${t * 360} ${c} ${c})`} />
      <line x1={c} y1={c} x2={c} y2={c * 0.56} stroke={BLUE} strokeWidth={STROKE * 1.4} strokeLinecap="round" transform={`rotate(${t * 30} ${c} ${c})`} />
      <circle cx={c} cy={c} r={STROKE} fill={INK} />
    </At>
  );
};

/** the storyboard's four-pointed sparkle */
export const Sparkle: React.FC<Place & { size?: number; tone?: Tone }> = ({ size = 90, tone = "white", ...p }) => {
  const c = size / 2, k = size * 0.11;
  return <At {...p} w={size} h={size}><path d={`M ${c} 0 Q ${c + k} ${c - k} ${size} ${c} Q ${c + k} ${c + k} ${c} ${size} Q ${c - k} ${c + k} 0 ${c} Q ${c - k} ${c - k} ${c} 0 Z`} fill={COLOR[tone]} /></At>;
};

/** the storyboard's action lines: short bold strokes fanning out. grow 0 → 1 */
export const Burst: React.FC<Place & { size?: number; tone?: Tone; n?: number; spread?: number; grow?: number; weight?: number }> = ({ size = 200, tone = "ink", n = 3, spread = 70, grow = 1, weight = 0.14, ...p }) => (
  <At {...p} w={size} h={size} origin="50% 100%">
    {Array.from({ length: n }, (_, i) => {
      const a = n === 1 ? 0 : -spread / 2 + (spread * i) / (n - 1), r0 = size * 0.42, r1 = size * (0.42 + 0.5 * Math.min(1, grow));
      return <line key={i} x1={size / 2} y1={size - r0} x2={size / 2} y2={size - r1} stroke={COLOR[tone]} strokeWidth={size * weight} strokeLinecap="round" transform={`rotate(${a} ${size / 2} ${size})`} />;
    })}
  </At>
);

/** a tangle (the storyboard's scribble of confusion): `draw` 0 → 1 winds it up */
export const Scribble: React.FC<Place & { size?: number; tone?: Tone; draw?: number; seed?: number; weight?: number; turns?: number }> = ({ size = 360, tone = "ink", draw = 1, seed = 1, weight = 0.035, turns = 9, ...p }) => {
  const c = size / 2, pts: string[] = [], n = turns * 14;
  for (let i = 0; i <= n; i++) {
    const a = (i / 14) * Math.PI * 2 + seed, rr = c * (0.34 + 0.46 * (0.5 + 0.5 * Math.sin(i * 0.37 + seed * 3)) + 0.1 * Math.sin(i * 1.3));
    pts.push(`${i ? "L" : "M"} ${(c + Math.cos(a) * rr * (0.9 + 0.2 * rnd(i + seed * 9))).toFixed(1)} ${(c + Math.sin(a * 1.07) * rr * 0.82).toFixed(1)}`);
  }
  return <At {...p} w={size} h={size}><path d={pts.join(" ")} fill="none" stroke={COLOR[tone]} strokeWidth={size * weight} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - Math.min(1, draw)} /></At>;
};

export const Gear: React.FC<Place & { size?: number; tone?: Tone }> = ({ size = 150, tone = "blue", ...p }) => {
  const c = size / 2;
  return (
    <At {...p} w={size} h={size}>
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x={c - size * 0.09} y={STROKE / 2} width={size * 0.18} height={size * 0.26} rx={size * 0.04} fill={COLOR[tone]} {...line} transform={`rotate(${i * 45} ${c} ${c})`} />)}
      <circle cx={c} cy={c} r={size * 0.34} fill={COLOR[tone]} {...line} />
      <circle cx={c} cy={c} r={size * 0.13} fill={WHITE} {...line} />
    </At>
  );
};

export const Bolt: React.FC<Place & { size?: number; tone?: Tone }> = ({ size = 150, tone = "blue", ...p }) => (
  <At {...p} w={size} h={size}><path d={`M ${size * 0.58} ${size * 0.06} L ${size * 0.2} ${size * 0.56} H ${size * 0.46} L ${size * 0.38} ${size * 0.94} L ${size * 0.8} ${size * 0.42} H ${size * 0.54} Z`} fill={COLOR[tone]} {...line} /></At>
);

/** the bin the slop ends in */
export const Trash: React.FC<Place & { w?: number; tone?: Tone; lid?: number }> = ({ w = 320, tone = "white", lid = 0, ...p }) => {
  const h = w * 1.05, c = COLOR[tone];
  return (
    <At {...p} w={w} h={h}>
      <path d={`M ${w * 0.14} ${h * 0.24} L ${w * 0.22} ${h * 0.94} Q ${w * 0.23} ${h * 0.99} ${w * 0.29} ${h * 0.99} H ${w * 0.71} Q ${w * 0.77} ${h * 0.99} ${w * 0.78} ${h * 0.94} L ${w * 0.86} ${h * 0.24} Z`} fill={INK} stroke={c} strokeWidth={STROKE * 1.4} strokeLinejoin="round" />
      {[0.36, 0.5, 0.64].map((k) => <line key={k} x1={w * k} y1={h * 0.38} x2={w * (0.5 + (k - 0.5) * 0.8)} y2={h * 0.84} stroke={c} strokeWidth={STROKE} strokeLinecap="round" />)}
      <g transform={`rotate(${-lid} ${w * 0.1} ${h * 0.2})`}>
        <rect x={w * 0.06} y={h * 0.12} width={w * 0.88} height={h * 0.1} rx={h * 0.05} fill={INK} stroke={c} strokeWidth={STROKE * 1.4} />
        <rect x={w * 0.4} y={h * 0.03} width={w * 0.2} height={h * 0.09} rx={h * 0.03} fill={INK} stroke={c} strokeWidth={STROKE * 1.2} />
      </g>
    </At>
  );
};

/** a heavy block of finished work (scene 4) */
export const Block: React.FC<{ x: number; y: number; w: number; h: number; sx?: number; sy?: number; r?: number }> = ({ x, y, w, h, sx = 1, sy = 1, r = 0 }) => (
  <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", left: x, top: y - h, overflow: "visible", transformOrigin: "50% 100%", transform: `rotate(${r}deg) scale(${sx}, ${sy})` }}>
    <rect x={STROKE} y={STROKE} width={w - 2 * STROKE} height={h - STROKE} rx={34} fill={BLUE} stroke={INK} strokeWidth={STROKE * 2} strokeLinejoin="round" />
    <rect x={w * 0.16} y={h * 0.12} width={w * 0.68} height={h * 0.3} rx={20} fill={WHITE} stroke={INK} strokeWidth={STROKE * 1.3} />
    <path d={`M ${w * 0.22} ${h * 0.37} L ${w * 0.4} ${h * 0.22} L ${w * 0.5} ${h * 0.3} L ${w * 0.6} ${h * 0.24} L ${w * 0.78} ${h * 0.37} Z`} fill={BLUE} />
    {[0.52, 0.62, 0.72, 0.82].map((k, i) => <line key={i} x1={w * 0.16} y1={h * k} x2={w * (i === 3 ? 0.5 : 0.84)} y2={h * k} stroke={WHITE} strokeWidth={STROKE * 1.8} strokeLinecap="round" />)}
  </svg>
);

/** a puff of dust: p 0 → 1 */
export const Dust: React.FC<{ x: number; y: number; p: number; size?: number; tone?: Tone; dir?: number }> = ({ x, y, p, size = 60, tone = "ink", dir = -1 }) =>
  p <= 0 || p >= 1 ? null : (
    <>
      {[0, 1, 2].map((i) => { const r = size * (0.5 + 0.3 * i) * (0.4 + 0.6 * p) * (1 - p * 0.5); return <div key={i} style={{ position: "absolute", left: x + dir * p * (40 + 46 * i) - r, top: y - r - p * 26 * i, width: 2 * r, height: 2 * r, borderRadius: "50%", background: COLOR[tone], opacity: 1 - p }} />; })}
    </>
  );

/** a question or exclamation mark as an object */
export const Mark: React.FC<Place & { ch: string; size?: number; tone?: Tone }> = ({ ch, size = 160, tone = "ink", x, y, r = 0, s = 1, o = 1 }) =>
  o <= 0.003 || s <= 0.003 ? null : <div style={{ position: "absolute", left: x - size, top: y - size * 0.6, width: size * 2, height: size * 1.2, lineHeight: `${size * 1.2}px`, textAlign: "center", fontFamily: KR, fontWeight: 900, fontSize: size, color: COLOR[tone], opacity: o, transform: `rotate(${r}deg) scale(${s})` }}>{ch}</div>;

/** the conveyor of the storyboard: a black belt with white rollers; `run` moves the rollers (px) */
export const Belt: React.FC<{ x0: number; y0: number; x1: number; y1: number; thick?: number; run: number }> = ({ x0, y0, x1, y1, thick = 150, run }) => {
  const len = Math.hypot(x1 - x0, y1 - y0), ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI, gap = 130;
  return (
    <div style={{ position: "absolute", left: x0, top: y0 - thick / 2, width: len, height: thick, background: INK, transformOrigin: "0 50%", transform: `rotate(${ang}deg)`, overflow: "hidden", borderRadius: 10 }}>
      {Array.from({ length: Math.ceil(len / gap) + 2 }, (_, i) => <div key={i} style={{ position: "absolute", left: ((i * gap - run) % (len + gap) + (len + gap)) % (len + gap) - gap / 2, top: thick / 2 - 27, width: 54, height: 54, borderRadius: "50%", background: WHITE }} />)}
    </div>
  );
};

/** the laptop of the storyboard. view "front": the screen with a finished picture; "back": the lid from behind, with the AI on it */
export const Laptop: React.FC<Place & { w?: number; view?: "front" | "back" }> = ({ w = 420, view = "front", ...p }) => {
  const h = w * 0.78, sw = Math.max(8, w * 0.03);
  return (
    <At {...p} w={w} h={h} origin="50% 100%">
      {view === "front" ? (
        <>
          <path d={`M ${w * 0.2} ${h * 0.04} H ${w * 0.9} Q ${w * 0.97} ${h * 0.05} ${w * 0.95} ${h * 0.14} L ${w * 0.84} ${h * 0.8} H ${w * 0.08} L ${w * 0.16} ${h * 0.12} Q ${w * 0.17} ${h * 0.05} ${w * 0.2} ${h * 0.04} Z`} fill={WHITE} stroke={INK} strokeWidth={sw * 1.6} strokeLinejoin="round" />
          <path d={`M ${w * 0.25} ${h * 0.14} H ${w * 0.86} L ${w * 0.77} ${h * 0.7} H ${w * 0.17} Z`} fill={WHITE} stroke={INK} strokeWidth={sw} strokeLinejoin="round" />
          <path d={`M ${w * 0.2} ${h * 0.68} L ${w * 0.4} ${h * 0.42} Q ${w * 0.44} ${h * 0.38} ${w * 0.48} ${h * 0.44} L ${w * 0.56} ${h * 0.56} L ${w * 0.64} ${h * 0.48} Q ${w * 0.68} ${h * 0.45} ${w * 0.71} ${h * 0.5} L ${w * 0.76} ${h * 0.68} Z`} fill={BLUE} />
          <circle cx={w * 0.72} cy={h * 0.27} r={w * 0.055} fill={BLUE} />
        </>
      ) : (
        <>
          <path d={`M ${w * 0.3} ${h * 0.06} H ${w * 0.92} Q ${w * 0.98} ${h * 0.07} ${w * 0.96} ${h * 0.16} L ${w * 0.84} ${h * 0.8} H ${w * 0.14} L ${w * 0.25} ${h * 0.13} Q ${w * 0.26} ${h * 0.07} ${w * 0.3} ${h * 0.06} Z`} fill={INK} stroke={WHITE} strokeWidth={sw * 0.7} strokeLinejoin="round" />
          <g transform={`translate(${w * 0.56} ${h * 0.46}) scale(${w / 620})`}>
            <line x1={0} y1={-70} x2={0} y2={-108} stroke={WHITE} strokeWidth={14} strokeLinecap="round" /><circle cx={0} cy={-116} r={15} fill={WHITE} />
            <rect x={-112} y={-22} width={224} height={58} rx={22} fill={WHITE} />
            <rect x={-88} y={-70} width={176} height={150} rx={46} fill={WHITE} /><rect x={-66} y={-48} width={132} height={106} rx={32} fill={BLUE} />
            <circle cx={-28} cy={6} r={14} fill={WHITE} /><circle cx={28} cy={6} r={14} fill={WHITE} />
          </g>
        </>
      )}
      <rect x={sw} y={h * 0.82} width={w - 2 * sw} height={h * 0.13} rx={h * 0.06} fill={WHITE} stroke={INK} strokeWidth={sw * 1.4} />
    </At>
  );
};
