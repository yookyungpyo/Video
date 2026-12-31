import React from "react";
import { clamp, frac, inOut, mix, outCubic, outExpo, rnd, seg, smooth, step } from "../motion";
import { FONT, Theme } from "../theme";

/** Each drawing lives in an 850-wide zone of height h. t = frames since the item began, D = its length. */
export type GP = { t: number; D: number; h: number; c: Theme };
const label = (c: Theme, size = 30, weight = 800): React.SVGProps<SVGTextElement> => ({ fontFamily: FONT, fontSize: size, fontWeight: weight, fill: c.ink });
const poly = (pts: number[][]) => `M${pts.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L")}`;
/** a smooth line through points, as samples */
export const through = (ctrl: number[][], n = 16) => { const out: number[][] = []; for (let i = 0; i < ctrl.length - 1; i++) { const p0 = ctrl[Math.max(0, i - 1)], p1 = ctrl[i], p2 = ctrl[i + 1], p3 = ctrl[Math.min(ctrl.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const u = k / n, u2 = u * u, u3 = u2 * u; out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3))); } } out.push(ctrl[ctrl.length - 1]); return out; };
const along = (pts: number[][], p: number) => { const x = clamp(p) * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(x)), u = x - i; return [mix(pts[i][0], pts[i + 1][0], u), mix(pts[i][1], pts[i + 1][1], u)]; };

/** 1 · 배우는 속도 — twelve months, one line that never flattens (and the dashed one that does: read, and done) */
export const Speed: React.FC<GP> = ({ t, D, h, c }) => {
  const x0 = 30, x1 = 820, base = h - 70, flat = base - 56;
  const pts = Array.from({ length: 12 }, (_, m) => [mix(x0, x1, m / 11), flat - (flat - 96) * Math.pow(m / 11, 1.25)]);
  const line = through(pts, 10), p = inOut(seg(t, 18, D - 30)), head = along(line, p), k = step(t, 12, 4);
  const done = step(t, D - 30, 4, 0.6);
  return (
    <g>
      <line x1={x0} y1={base} x2={mix(x0, x1, k)} y2={base} stroke={c.soft} strokeWidth={4} strokeLinecap="round" />
      {pts.map((q, m) => <g key={m} opacity={k}><line x1={q[0]} y1={base} x2={q[0]} y2={base + 12} stroke={c.soft} strokeWidth={4} strokeLinecap="round" />{m === 0 || m === 5 || m === 11 ? <text {...label(c, 32, 600)} fill={c.dim} x={clamp(q[0], 44, 806)} y={base + 54} textAnchor="middle">{m + 1}월</text> : null}</g>)}
      <line x1={x0} y1={flat} x2={mix(x0, x1 - 128, outCubic(seg(t, 14, 40)))} y2={flat} stroke={c.dim} strokeWidth={4} strokeDasharray="4 14" strokeLinecap="round" />
      <text {...label(c, 32, 600)} fill={c.dim} x={x1} y={flat + 11} textAnchor="end" opacity={step(t, 36, 4)}>읽고 끝</text>
      <path d={poly(line)} fill="none" stroke={c.accent} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${p} 2`} />
      {pts.map((q, m) => { const s = step(t, 18 + (D - 48) * (0.5 + 0.5 * Math.cbrt((m / 11) * 2 - 1)) , 3, 0.6); return m / 11 <= p + 0.001 ? <circle key={m} cx={q[0]} cy={q[1]} r={7 * Math.min(1, s + 0.4)} fill={c.bg} stroke={c.accent} strokeWidth={4} /> : null; })}
      {p > 0 ? <g><circle cx={head[0]} cy={head[1]} r={16 + 16 * frac(t / 22)} fill="none" stroke={c.accent} strokeWidth={3} opacity={1 - frac(t / 22)} /><circle cx={head[0]} cy={head[1]} r={15} fill={c.accent} /></g> : null}
      <text {...label(c, 42, 900)} fill={c.accent} x={x1 - 40} y={56} textAnchor="end" opacity={done} transform={`translate(0 ${12 * (1 - done)})`}>1년 내내, 같은 속도</text>
    </g>
  );
};

/** 2 · 끝까지 묻는 습관 — a page of answers is read line by line; a wrong number and a guess do not get through */
export const Ask: React.FC<GP> = ({ t, h, c }) => {
  const rows = [640, 560, 500, 520, 380], gap = Math.min(78, (h - 60) / 5), y0 = 26;
  const scan = mix(y0 - 22, y0 + 4 * gap + 56, inOut(seg(t, 18, 86)));
  const hit = (i: number) => step(t, 18 + 68 * ((i + 0.5) / 5.1), 3.5, 0.6);
  return (
    <g>
      {rows.map((w, i) => <rect key={i} x={0} y={y0 + i * gap} width={w * outExpo(seg(t, 10 + i * 2, 26 + i * 2))} height={34} rx={17} fill={c.soft} />)}
      {/* the wrong number */}
      <g opacity={Math.min(1, hit(1) * 2)}>
        <rect x={250} y={y0 + gap} width={190} height={34} rx={17} fill={c.accent} />
        <line x1={236} y1={y0 + gap + 17} x2={236 + 218 * outExpo(seg(t, 18 + 68 * (1.5 / 5.1) + 3, 18 + 68 * (1.5 / 5.1) + 13))} y2={y0 + gap + 17} stroke={c.ink} strokeWidth={6} strokeLinecap="round" />
      </g>
      <g transform={`translate(600 ${y0 + gap + 17}) scale(${hit(1)})`}><rect x={0} y={-33} width={206} height={66} rx={33} fill="none" stroke={c.accent} strokeWidth={4} /><text {...label(c, 36)} fill={c.accent} x={103} y={13} textAnchor="middle">틀린 숫자</text></g>
      {/* the guess written as a fact */}
      <rect x={120} y={y0 + 3 * gap - 5} width={230} height={44} rx={22} fill={c.bg} stroke={c.accent} strokeWidth={4} strokeDasharray="10 9" opacity={Math.min(1, hit(3) * 2)} />
      <g transform={`translate(560 ${y0 + 3 * gap + 17}) scale(${hit(3)})`}><rect x={0} y={-33} width={132} height={66} rx={33} fill="none" stroke={c.accent} strokeWidth={4} /><text {...label(c, 36)} fill={c.accent} x={66} y={13} textAnchor="middle">추측</text></g>
      {/* the reader */}
      {t > 16 && t < 92 ? <g opacity={Math.min(1, (t - 16) / 4, (92 - t) / 5)}><line x1={2} y1={scan} x2={770} y2={scan} stroke={c.ink} strokeWidth={3} strokeLinecap="round" /><circle cx={806} cy={scan} r={30} fill={c.ink} /><text {...label(c, 36, 900)} fill={c.bg} x={806} y={scan + 13} textAnchor="middle">?</text></g> : null}
    </g>
  );
};

/** 3 · 틀을 만드는 힘 — loose dots find their places in three frames: a name, a structure, a principle */
export const Frame: React.FC<GP> = ({ t, h, c }) => {
  const names = ["이름", "구조", "원칙"], size = Math.min(256, h - 110), top = 14, cx = [132, 425, 718], cell = size / 3.6;
  return (
    <g>
      {cx.map((x, g) => { const d = outExpo(seg(t, 56 + g * 7, 84 + g * 7)), s = step(t, 70 + g * 7, 4, 0.7); return (
        <g key={g}>
          {d > 0 ? <rect x={x - size / 2} y={top} width={size} height={size} rx={30} fill="none" stroke={c.accent} strokeWidth={6} pathLength={1} strokeDasharray={`${d} 2`} strokeLinecap="round" /> : null}
          <text {...label(c, 42, 900)} x={x} y={top + size + 62} textAnchor="middle" opacity={Math.min(1, s)} transform={`translate(0 ${10 * (1 - s)})`}>{names[g]}</text>
        </g>); })}
      {Array.from({ length: 27 }, (_, i) => {
        const g = i % 3, k = Math.floor(i / 3), tx = cx[g] + ((k % 3) - 1) * cell, ty = top + size / 2 + (Math.floor(k / 3) - 1) * cell;
        const sx = 30 + 790 * rnd(i, 3) + 14 * Math.sin(t / 13 + i), sy = 10 + (h - 40) * rnd(i, 7) + 12 * Math.cos(t / 11 + i * 1.7);
        const e = inOut(seg(t, 26 + rnd(i, 5) * 14, 58 + rnd(i, 5) * 14)), a = step(t, 8 + i * 0.5, 3, 0.7);
        return <circle key={i} cx={mix(sx, tx, e)} cy={mix(sy, ty, e)} r={11 * a} fill={e > 0.98 ? c.ink : c.ink} opacity={mix(0.55, 1, e)} />;
      })}
    </g>
  );
};

/** 4 · 넘나드는 폭 — five fields, one line through all of them, and somebody who keeps crossing over */
export const Breadth: React.FC<GP> = ({ t, h, c }) => {
  const names = ["전략", "UX", "손익", "시스템 구조", "영상"], mid = h / 2 - 6, amp = Math.min(74, h / 2 - 96);
  const nodes = names.map((_, i) => [62 + i * 181.5, mid + (i % 2 ? amp : -amp)]);
  const line = through(nodes, 18), p = inOut(seg(t, 18, 74));
  const back = t > 78 ? 0.5 - 0.5 * Math.cos((t - 78) / 17) : 0, runner = along(line, t > 78 ? 1 - back : p);
  return (
    <g>
      <path d={poly(line)} fill="none" stroke={c.soft} strokeWidth={6} strokeLinecap="round" opacity={step(t, 10, 4)} />
      <path d={poly(line)} fill="none" stroke={c.accent} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${p} 2`} />
      {nodes.map((q, i) => { const on = smooth(clamp((p * 4 - i) * 5 + 1)), a = step(t, 10 + i * 3, 4, 0.7); return (
        <g key={i}>
          <circle cx={q[0]} cy={q[1]} r={(26 + 5 * on) * a} fill={on > 0.5 ? c.accent : c.bg} stroke={on > 0.5 ? c.accent : c.ink} strokeWidth={5} />
          <text {...label(c, 38, 800)} x={clamp(q[0], 46, 790)} y={i % 2 ? q[1] + 84 : q[1] - 54} textAnchor="middle" opacity={a}>{names[i]}</text>
        </g>); })}
      {p > 0.02 ? <circle cx={runner[0]} cy={runner[1]} r={13} fill={c.ink} stroke={c.bg} strokeWidth={5} /> : null}
    </g>
  );
};

/** 5 · 혼자 알고 끝내지 않은 것 — what one person knows goes out as a standard, a guide, a tool, and reaches everybody */
export const Share: React.FC<GP> = ({ t, h, c }) => {
  const cx = 425, cy = h / 2, ry = h / 2 - 30, rx = 372, names = ["표준", "가이드", "도구"], ang = [-90, 150, 30];
  return (
    <g>
      {[0, 1, 2].map((k) => { const u = frac((t - 18) / 54 + k / 3); return t > 18 ? <ellipse key={k} cx={cx} cy={cy} rx={mix(34, rx, u)} ry={mix(34, ry, u)} fill="none" stroke={c.accent} strokeWidth={3} opacity={0.7 * (1 - u)} /> : null; })}
      {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a), s = step(t, 10 + i * 1.5, 3.5, 0.7), on = step(t, 54 + ((i * 7) % 10) * 4, 3.5, 0.6);
        return <g key={i}><circle cx={x} cy={y} r={15 * s} fill={c.bg} stroke={c.ink} strokeWidth={4} /><circle cx={x} cy={y} r={15 * on} fill={c.accent} /></g>; })}
      {names.map((n, i) => { const e = outExpo(seg(t, 24 + i * 9, 46 + i * 9)), a = (ang[i] * Math.PI) / 180, r = Math.min(160, ry - 44), x = cx + r * 1.45 * Math.cos(a) * e, y = cy + r * Math.sin(a) * e, w = n.length * 38 + 56;
        return e > 0 ? <g key={i}><line x1={cx} y1={cy} x2={x} y2={y} stroke={c.accent} strokeWidth={4} opacity={0.5} /><g transform={`translate(${x} ${y}) scale(${Math.min(1, e * 1.4)})`}><rect x={-w / 2} y={-34} width={w} height={68} rx={34} fill={c.bg} stroke={c.accent} strokeWidth={4} /><text {...label(c, 38, 800)} x={0} y={14} textAnchor="middle">{n}</text></g></g> : null; })}
      <circle cx={cx} cy={cy} r={34 * step(t, 8, 4, 0.6)} fill={c.accent} />
    </g>
  );
};
