import React from "react";
import { BLUE, INK, RED, WHITE, tint } from "../config/tokens";
import { ART, Ink } from "./Ink";
import { clamp, frac, mix, rnd, smooth } from "./motion";

/** Everything that has to move on its own is a vector drawn in the storyboard's hand:
 *  the AI agent, the result cards, the paper balls and the bin, the check boxes, the paper stack, the boulder. */
export type Base = { x: number; y: number; s?: number; rot?: number; sw: number; d?: number };
const tf = (p: Base, extra = "") => `translate(${p.x} ${p.y}) rotate(${p.rot ?? 0}) scale(${p.s ?? 1}) ${extra}`;
const dash = (d: number | undefined) => (d === undefined || d >= 1 ? {} : { pathLength: 1, strokeDasharray: `${Math.max(0, d)} 2` });
const lw = (p: Base) => p.sw / (p.s ?? 1);

/* ───────────── the AI agent ───────────── */
export type Mood = "happy" | "sleep" | "work" | "error" | "wow";
const Face: React.FC<{ mood: Mood; w: number }> = ({ mood, w }) => {
  const st = { fill: "none", stroke: WHITE, strokeWidth: w * 0.95, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (mood === "sleep") return <g {...st}><path d="M -25 1 L -10 1" /><path d="M 10 1 L 25 1" /></g>;
  if (mood === "error") return <g {...st}><path d="M -24 -7 L -10 7 M -10 -7 L -24 7" /><path d="M 10 -7 L 24 7 M 24 -7 L 10 7" /></g>;
  if (mood === "work") return <g><circle cx={-17} cy={-1} r={7} fill={WHITE} /><circle cx={17} cy={-1} r={7} fill={WHITE} /><path d="M -6 13 L 6 13" {...st} /></g>;
  if (mood === "wow") return <g><circle cx={-17} cy={-3} r={8.5} fill={WHITE} /><circle cx={17} cy={-3} r={8.5} fill={WHITE} /><circle cx={0} cy={13} r={4} fill={WHITE} /></g>;
  return <g {...st}><path d="M -26 2 Q -17 -11 -8 2" /><path d="M 8 2 Q 17 -11 26 2" /><path d="M -7 11 Q 0 18 7 11" /></g>;
};
/** head only (the icon on the gauge, on the laptop, in the emblem) */
export const RobotHead: React.FC<Base & { mood?: Mood; on?: number; accent?: string; line?: string }> = (p) => {
  const { mood = "happy", on = 1, accent = BLUE, line = INK } = p;
  const w = lw(p), o = smooth(clamp(((p.d ?? 1) - 0.45) * 2.2));
  return (
    <g transform={tf(p)} fill="none" stroke={line} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
      <path d="M 0 -44 L 0 -63" {...dash(p.d)} />
      <circle cx={0} cy={-73} r={9.5} fill={tint("#E3E3E3", accent, on)} opacity={o} />
      <rect x={-65} y={-13} width={12} height={24} rx={5} fill={WHITE} {...dash(p.d)} /><rect x={53} y={-13} width={12} height={24} rx={5} fill={WHITE} {...dash(p.d)} />
      <rect x={-56} y={-44} width={112} height={86} rx={41} fill={WHITE} {...dash(p.d)} />
      <g opacity={o}><rect x={-41} y={-27} width={82} height={51} rx={24} fill={tint("#B4B4B4", line, on)} stroke="none" /><Face mood={mood} w={w} /></g>
    </g>
  );
};
export const Robot: React.FC<Base & { mood?: Mood; on?: number; armL?: number; armR?: number; stretch?: number; accent?: string }> = (p) => {
  const { armL = 0, armR = 0, stretch = 0 } = p;
  const w = lw(p);
  const arm = (side: number, a: number) => <path d={`M ${side * 22} 60 q ${side * 17} 7 ${side * 27} -7`} transform={`rotate(${-side * a} ${side * 22} 60)`} {...dash(p.d)} />;
  return (
    <g transform={tf(p, `scale(${1 + stretch} ${1 - stretch * 0.45})`)}>
      <g fill="none" stroke={INK} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
        {arm(-1, armL)}{arm(1, armR)}
        <path d="M -20 40 C -33 60 -27 93 0 95 C 27 93 33 60 20 40" fill={WHITE} {...dash(p.d)} />
      </g>
      <RobotHead x={0} y={0} sw={w} d={p.d} mood={p.mood} on={p.on} accent={p.accent} />
    </g>
  );
};

/* ───────────── results: document, image, video ───────────── */
export const Card: React.FC<Base & { kind: number; bad?: number; badge?: number; ghost?: boolean }> = (p) => {
  const { kind, bad = 0, badge = 0, ghost } = p;
  const w = lw(p), acc = tint(BLUE, "#B9B9B9", bad), line = ghost ? "#B9B9B9" : INK;
  return (
    <g transform={tf(p)} strokeLinecap="round" strokeLinejoin="round">
      <rect x={-52} y={-48} width={104} height={96} rx={14} fill={WHITE} stroke={line} strokeWidth={w} strokeDasharray={ghost ? "10 9" : undefined} {...(ghost ? {} : dash(p.d))} />
      {kind % 3 === 0 ? <g fill="none" strokeWidth={w}><path d="M -30 -20 L 30 -20" stroke={acc} /><path d="M -30 0 L 30 0" stroke={line} /><path d="M -30 20 L 10 20" stroke={line} /></g> : null}
      {kind % 3 === 1 ? <g><circle cx={22} cy={-22} r={8.5} fill={acc} /><path d="M -36 28 L -12 -6 L 4 14 L 16 2 L 36 28 Z" fill={acc} stroke={acc} strokeWidth={w * 0.6} /></g> : null}
      {kind % 3 === 2 ? <g><rect x={-33} y={-29} width={66} height={58} rx={12} fill="none" stroke={line} strokeWidth={w * 0.8} /><path d="M -10 -15 L 17 0 L -10 15 Z" fill={acc} stroke={acc} strokeWidth={w * 0.7} /></g> : null}
      {badge > 0.01 ? <g transform={`translate(44 -42) scale(${badge})`}><circle r={19} fill={RED} stroke={INK} strokeWidth={w * 0.8} /><path d="M -7 -7 L 7 7 M 7 -7 L -7 7" stroke={WHITE} strokeWidth={w * 0.95} fill="none" /></g> : null}
    </g>
  );
};
/** a result, crumpled */
export const Ball: React.FC<Base> = (p) => (
  <g transform={tf(p)} fill="none" stroke={INK} strokeWidth={lw(p)} strokeLinecap="round" strokeLinejoin="round">
    <path d="M -23 -6 L -13 -21 L 4 -24 L 19 -15 L 25 0 L 17 17 L 2 23 L -15 18 L -25 6 Z" fill={WHITE} />
    <path d="M -9 -7 L 2 -13 L 9 -3" /><path d="M -5 9 L 7 4" />
  </g>
);
export const Bin: React.FC<Base> = (p) => {
  const w = lw(p);
  return (
    <g transform={tf(p)} strokeLinecap="round" strokeLinejoin="round">
      <path d="M -62 0 L -50 128 L 50 128 L 62 0 Z" fill={WHITE} stroke={INK} strokeWidth={w} />
      {[-36, -12, 12, 36].map((x) => <path key={x} d={`M ${x} 18 L ${x * 0.82} 112`} stroke={BLUE} strokeWidth={w} fill="none" />)}
      <rect x={-75} y={-22} width={150} height={24} rx={8} fill={WHITE} stroke={INK} strokeWidth={w} />
    </g>
  );
};

/* ───────────── work: check boxes and a stack of finished papers ───────────── */
export const CheckBox: React.FC<Base & { box?: number; tick?: number }> = (p) => {
  const w = lw(p);
  return (
    <g transform={tf(p)} fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round">
      {(p.box ?? 1) > 0 ? <rect x={-42} y={-42} width={84} height={84} rx={13} fill={WHITE} strokeWidth={w} {...dash(p.box)} /> : null}
      {(p.tick ?? 1) > 0 ? <path d="M -21 -3 L -5 17 L 33 -40" strokeWidth={w * 1.15} {...dash(p.tick)} /> : null}
    </g>
  );
};
/** origin: bottom centre */
export const Slab: React.FC<Base & { wide: number; tall?: number; squash?: number }> = (p) => {
  const { wide, tall = 30, squash = 0 } = p;
  return (
    <g transform={tf(p, `scale(${1 + squash * 0.5} ${1 - squash})`)} fill="none" stroke={INK} strokeWidth={lw(p)} strokeLinecap="round" strokeLinejoin="round">
      <rect x={-wide / 2} y={-tall} width={wide} height={tall} rx={7} fill={WHITE} {...dash(p.d)} />
      <path d={`M ${wide * 0.2} ${-tall} L ${wide * 0.2} 0`} {...dash(p.d)} />
    </g>
  );
};
/** a speech bubble: a circle with a tail to the lower left */
export const Bubble: React.FC<Base & { r: number }> = (p) => {
  const r = p.r, a0 = (118 * Math.PI) / 180, a1 = (146 * Math.PI) / 180;
  const P = (a: number, k = 1) => `${Math.cos(a) * r * k} ${Math.sin(a) * r * k}`;
  return <path transform={tf(p)} d={`M ${P(a0)} A ${r} ${r} 0 1 0 ${P(a1)} L ${P((136 * Math.PI) / 180, 1.3)} Z`} fill={WHITE} stroke={INK} strokeWidth={lw(p)} strokeLinejoin="round" strokeLinecap="round" {...dash(p.d)} />;
};

/* ───────────── the boulder ───────────── */
const closed = (pts: number[][]) => {
  const n = pts.length; let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += ` C ${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(2)} ${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(2)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(2)} ${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
  }
  return d + " Z";
};
const ROCK = closed(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, k = 1 + 0.035 * Math.sin(3 * a + 1) + 0.03 * Math.sin(5 * a + 2.3) + 0.02 * Math.sin(8 * a); return [Math.cos(a) * k, Math.sin(a) * k]; }));
const CRACKS = [[-0.35, 0.62, 0.42], [0.35, 0.66, 0.36], [1.5, 0.58, 0.4], [2.5, 0.7, 0.34], [3.45, 0.6, 0.4], [4.6, 0.66, 0.36], [5.5, 0.52, 0.34]];
/** a rough ball of radius r; it is a whole outline, so it can really roll */
export const Boulder: React.FC<Base & { r: number }> = (p) => (
  <g transform={tf(p)} fill="none" stroke={INK} strokeWidth={lw(p)} strokeLinecap="round" strokeLinejoin="round">
    <path d={ROCK} transform={`scale(${p.r})`} fill={WHITE} strokeWidth={lw(p) / p.r} {...dash(p.d)} />
    {(p.d ?? 1) > 0.7 ? CRACKS.map(([a, k, len], i) => <path key={i} d={`M ${Math.cos(a) * k * p.r} ${Math.sin(a) * k * p.r} A ${k * p.r} ${k * p.r} 0 0 1 ${Math.cos(a + len) * k * p.r} ${Math.sin(a + len) * k * p.r}`} />) : null}
  </g>
);

/* ───────────── small things ───────────── */
export const Drop: React.FC<Base> = (p) => <path transform={tf(p)} d="M 0 -15 C 8 -4 10.5 2 10.5 6.5 A 10.5 10.5 0 1 1 -10.5 6.5 C -10.5 2 -8 -4 0 -15 Z" fill={WHITE} stroke={INK} strokeWidth={lw(p)} strokeLinejoin="round" />;
/** short lines around a point; `t` 0 → 1 flies them outwards and lets them fade */
export const Burst: React.FC<{ x: number; y: number; t: number; n?: number; r0: number; r1: number; len?: number; sw: number; color?: string; spin?: number; arc?: [number, number] }> = ({ x, y, t, n = 8, r0, r1, len = 22, sw, color = INK, spin = 0, arc = [0, 360] }) => {
  if (t <= 0 || t >= 1) return null;
  const e = 1 - Math.pow(1 - t, 3), r = mix(r0, r1, e), l = len * (1 - t) + 2;
  return (
    <g stroke={color} strokeWidth={sw} strokeLinecap="round" opacity={clamp((1 - t) * 3)}>
      {Array.from({ length: n }, (_, i) => { const a = ((arc[0] + ((arc[1] - arc[0]) * (i + (arc[1] - arc[0] >= 360 ? 0 : 0.5))) / n + spin) * Math.PI) / 180; return <line key={i} x1={x + Math.cos(a) * r} y1={y + Math.sin(a) * r} x2={x + Math.cos(a) * (r + l)} y2={y + Math.sin(a) * (r + l)} />; })}
    </g>
  );
};
/** steady lines around a point (attention marks) */
export const Rays: React.FC<{ x: number; y: number; r0: number; r1: number; n?: number; from?: number; to?: number; sw: number; d?: number; color?: string }> = ({ x, y, r0, r1, n = 3, from = -120, to = -60, sw, d = 1, color = INK }) => (
  <g stroke={color} strokeWidth={sw} strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => { const a = (mix(from, to, n === 1 ? 0.5 : i / (n - 1)) * Math.PI) / 180, e = mix(r0, r1, clamp(d)); return d > 0 ? <line key={i} x1={x + Math.cos(a) * r0} y1={y + Math.sin(a) * r0} x2={x + Math.cos(a) * e} y2={y + Math.sin(a) * e} /> : null; })}
  </g>
);
/** the gear of the storyboard (panel 6), centred */
const GB = (() => { const q = ART.p06.strokes.filter((s) => s.g === "gear").flatMap((s) => s.p); const xs = q.map((v) => v[0]), ys = q.map((v) => v[1]); return { cx: (Math.min(...xs) + Math.max(...xs)) / 2, cy: (Math.min(...ys) + Math.max(...ys)) / 2, w: Math.max(...xs) - Math.min(...xs) }; })();
export const Gear: React.FC<{ x: number; y: number; size: number; rot?: number; sw: number; color?: string; d?: number; fill?: string }> = ({ x, y, size, rot = 0, sw, color = INK, d = 1, fill }) => {
  const k = size / GB.w;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k}) translate(${-GB.cx} ${-GB.cy})`}>
      {fill ? <circle cx={GB.cx} cy={GB.cy} r={GB.w * 0.43} fill={fill} /> : null}
      <Ink panel="p06" groups={["gear"]} sw={sw / k} color={color} d={d} fill={false} spread={0.7} />
    </g>
  );
};
export const noise = (i: number, f: number, speed = 0.11) => Math.sin(f * speed + rnd(i) * 40) * 0.6 + Math.sin(f * speed * 1.83 + rnd(i, 3) * 40) * 0.4;

/* ───────────── legs that can actually walk ───────────── */
const STANCE = 0.62;
export const gait = (ph: number, stride: number, lift: number) => {
  const u = frac(ph);
  if (u < STANCE) { const t = u / STANCE; return { x: stride * (0.5 - t), y: 0, a: t < 0.14 ? mix(-13, 0, smooth(t / 0.14)) : t > 0.72 ? mix(0, 20, smooth((t - 0.72) / 0.28)) : 0 }; }
  const t = (u - STANCE) / (1 - STANCE), e = smooth(t);
  return { x: stride * (-0.5 + e), y: -lift * Math.sin(Math.PI * t), a: mix(20, -13, e) };
};
/** how far the ground moves under a walking figure per unit of phase */
export const groundPerPhase = (stride: number) => stride / STANCE;

export type Foot = { x: number; y: number; a: number };
/** A pair of trouser legs with shoes, seen from the side, walking to the right. The storyboard's figures are cut-outs of
 *  one pose each; with their own legs taken out and these put under the body, they can actually walk and buckle.
 *  `hip`: where the legs start (under the body's hem) · `ground`: y of the floor · feet: from `gait` or set by hand. */
export const Legs: React.FC<{ hip: [number, number]; ground: number; front: Foot; back: Foot; L: number; w?: number; sw: number; spread?: number; color?: string; d?: number }> = ({ hip, ground, front, back, L, w = 27, sw, spread = 7, color = INK, d }) => {
  if (d !== undefined && d <= 0) return null;
  const leg = (f: Foot, hx: number, key: string) => {
    const H = [hx, hip[1]], A = [hip[0] + f.x, ground + f.y - 9];
    let dx = A[0] - H[0], dy = A[1] - H[1], dist = Math.hypot(dx, dy);
    const max = 2 * L - 0.6;
    if (dist > max) { A[0] = H[0] + (dx / dist) * max; A[1] = H[1] + (dy / dist) * max; dx = A[0] - H[0]; dy = A[1] - H[1]; dist = max; }
    const base = Math.atan2(dy, dx), a = Math.acos(clamp(dist / (2 * L), -1, 1));
    const K = [H[0] + Math.cos(base - a) * L, H[1] + Math.sin(base - a) * L];             // the knee points forward (+x)
    const k1 = [mix(K[0], H[0], 0.32), mix(K[1], H[1], 0.32)], k2 = [mix(K[0], A[0], 0.32), mix(K[1], A[1], 0.32)];
    const path = `M ${H[0]} ${H[1]} L ${k1[0]} ${k1[1]} Q ${K[0]} ${K[1]} ${k2[0]} ${k2[1]} L ${A[0]} ${A[1]}`;
    const sh = Math.atan2(A[1] - K[1], A[0] - K[0]), nx = -Math.sin(sh), ny = Math.cos(sh);
    return (
      <g key={key}>
        <g transform={`translate(${A[0]} ${A[1]}) rotate(${f.a})`}>
          <path d="M -10 -4 L -11 6 Q -11 9.5 -6 9.5 L 26 9.5 Q 32.5 9 30 3.5 Q 24 -3 11 -6 Z" fill={WHITE} stroke={color} strokeWidth={sw} strokeLinejoin="round" />
        </g>
        <path d={path} fill="none" stroke={color} strokeWidth={w + sw} strokeLinejoin="round" />
        <path d={path} fill="none" stroke={WHITE} strokeWidth={w - sw} strokeLinejoin="round" />
        <line x1={A[0] - nx * (w / 2)} y1={A[1] - ny * (w / 2)} x2={A[0] + nx * (w / 2)} y2={A[1] + ny * (w / 2)} stroke={color} strokeWidth={sw} strokeLinecap="round" />
      </g>
    );
  };
  return <g opacity={d === undefined ? 1 : smooth(clamp(d * 1.4))}>{leg(back, hip[0] - spread, "b")}{leg(front, hip[0] + spread, "f")}</g>;
};

