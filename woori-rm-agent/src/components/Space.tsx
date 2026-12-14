import React from "react";
import { Img, staticFile } from "remotion";
import { BG, BLUE, BLUE_RGB, H, KR, LINE, MUTE, NAVY, NAVY_RGB, SHADOW, SHADOW_SOFT, SOFT, T, VIOLET, VIOLET_RGB, W, WHITE, easeExpo, hit, mix, ramp, rnd, spring } from "../theme";

/** the slow drift of the whole space: layers further back move less (parallax) */
export const drift = (g: number, depth = 1): [number, number] => [Math.sin(g * 0.0045) * 26 * depth, Math.cos(g * 0.0036) * 14 * depth];

/** The space everything stands in: a bright, quiet room — soft fields of colour, a floor that runs into the distance,
 *  a few panes of glass at different depths. */
export const Backdrop: React.FC<{ g: number; dim?: number }> = ({ g, dim = 0 }) => {
  const [dx, dy] = drift(g, 1);
  return (
    <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${BG} 0%, #EAF3FA 62%, #DDEBF6 100%)`, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: -260 + dx * 0.5, top: -320 + dy * 0.5, width: 1100, height: 900, borderRadius: "50%", background: `radial-gradient(circle, rgba(${BLUE_RGB},0.10) 0%, rgba(${BLUE_RGB},0) 68%)` }} />
      <div style={{ position: "absolute", left: 1180 - dx * 0.7, top: 120 - dy * 0.7, width: 1100, height: 1000, borderRadius: "50%", background: `radial-gradient(circle, rgba(${VIOLET_RGB},0.10) 0%, rgba(${VIOLET_RGB},0) 66%)` }} />
      <div style={{ position: "absolute", left: 300 + dx * 0.3, top: 620 + dy * 0.3, width: 1400, height: 700, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 70%)` }} />
      {/* the floor */}
      <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: 0.55 }}>
        <defs>
          <linearGradient id="floorfade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={LINE} stopOpacity="0" /><stop offset="1" stopColor={LINE} stopOpacity="0.9" /></linearGradient>
        </defs>
        {Array.from({ length: 15 }, (_, i) => { const x = (i - 7) * 190 + dx * 0.6; return <line key={`v${i}`} x1={W / 2 + x * 0.34} y1={690} x2={W / 2 + x * 1.9} y2={H} stroke="url(#floorfade)" strokeWidth={1.5} />; })}
        {Array.from({ length: 7 }, (_, i) => { const t = ((i + (g * 0.004) % 1) / 7) ** 2.1, y = 690 + t * 390; return <line key={`h${i}`} x1={0} y1={y} x2={W} y2={y} stroke={LINE} strokeOpacity={0.15 + 0.6 * t} strokeWidth={1.5} />; })}
      </svg>
      {/* panes of glass at different depths */}
      {[[150, 170, 250, 160, 0.35, 0.5], [1520, 130, 300, 190, 0.5, 0.55], [1640, 560, 210, 140, 0.8, 0.4], [70, 600, 190, 130, 0.7, 0.42], [900, 80, 180, 110, 0.25, 0.35]].map(([x, y, w, h, d, a], i) => (
        <div key={i} style={{ position: "absolute", left: x + dx * d * 1.6 + Math.sin(g * 0.008 + i * 2) * 6, top: y + dy * d * 1.6 + Math.cos(g * 0.007 + i) * 8, width: w, height: h, borderRadius: 26, background: `linear-gradient(140deg, rgba(255,255,255,${a}) 0%, rgba(255,255,255,${a * 0.35}) 100%)`, border: "1.5px solid rgba(255,255,255,0.85)", boxShadow: `0 20px 50px rgba(${NAVY_RGB},0.05)`, opacity: 1 - 0.7 * dim }} />
      ))}
      {dim > 0 ? <div style={{ position: "absolute", inset: 0, background: `rgba(${NAVY_RGB},${0.05 * dim})` }} /> : null}
    </div>
  );
};

/** a white card of the new graphics */
export const Card: React.FC<{ x: number; y: number; w: number; h?: number; r?: number; opacity?: number; transform?: string; pad?: number | string; soft?: boolean; bg?: string; border?: string; origin?: string; children?: React.ReactNode }> = ({ x, y, w, h, r = 26, opacity = 1, transform, pad = 0, soft, bg = WHITE, border = `1.5px solid #DDEAF4`, origin = "50% 50%", children }) =>
  opacity <= 0.003 ? null : <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: r, background: bg, border, boxShadow: soft ? SHADOW_SOFT : SHADOW, opacity, transform, transformOrigin: origin, padding: pad, boxSizing: "border-box" }}>{children}</div>;

/** a card pops in: scale and opacity from a frame */
export const pop = (f: number, at: number, from = 0.86) => { const v = spring(f, at); return { opacity: Math.min(1, v * 1.8), transform: `scale(${mix(from, 1, Math.min(1.08, v))})` }; };

/** one of the supplied vector graphics */
export const Gfx: React.FC<{ name: string; x: number; y: number; size: number; opacity?: number; transform?: string; filter?: string }> = ({ name, x, y, size, opacity = 1, transform, filter }) =>
  opacity <= 0.003 ? null : <Img src={staticFile(`graphics/${name}.svg`)} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, opacity, transform, filter }} />;

/** A person (the supplied rm.svg / customer.svg): x = middle, y = where the body ends. Breathes a little; a soft shadow under it. */
export const Person: React.FC<{ kind: "rm" | "customer"; x: number; y: number; size: number; g: number; opacity?: number; name?: string; role?: string; scale?: number; dx?: number }> = ({ kind, x, y, size, g, opacity = 1, name, role, scale = 1, dx = 0 }) => {
  if (opacity <= 0.003) return null;
  const s = size * scale, bob = Math.sin(g * 0.06 + (kind === "rm" ? 0 : 2)) * 4;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity, transform: `translateX(${dx}px)` }}>
      <div style={{ position: "absolute", left: x - s * 0.36, top: y - s * 0.075, width: s * 0.72, height: s * 0.11, borderRadius: "50%", background: `radial-gradient(ellipse, rgba(${NAVY_RGB},0.22) 0%, rgba(${NAVY_RGB},0) 70%)` }} />
      <Img src={staticFile(`graphics/${kind}.svg`)} style={{ position: "absolute", left: x - s / 2, top: y - s * 0.94 + bob, width: s, height: s, filter: `drop-shadow(0 18px 22px rgba(${NAVY_RGB},0.16))` }} />
      {name ? (
        <div style={{ position: "absolute", left: x - 160, top: y + 18, width: 320, textAlign: "center" }}>
          <div style={{ display: "inline-block", padding: "9px 22px", borderRadius: 999, background: WHITE, boxShadow: SHADOW_SOFT, ...T(26, 700) }}>{name}{role ? <span style={{ marginLeft: 10, ...T(22, 500, MUTE) }}>{role}</span> : null}</div>
        </div>
      ) : null}
    </div>
  );
};

/** the RM seen from behind (new graphic in the same flat style) */
export const Back: React.FC<{ x: number; y: number; size: number; opacity?: number; blur?: number }> = ({ x, y, size, opacity = 1, blur = 0 }) =>
  opacity <= 0.003 ? null : (
    <svg viewBox="0 0 400 400" width={size} height={size} style={{ position: "absolute", left: x - size / 2, top: y - size * 0.94, opacity, filter: `drop-shadow(0 22px 26px rgba(${NAVY_RGB},0.2))${blur ? ` blur(${blur}px)` : ""}` }}>
      <rect x="104" y="218" width="192" height="170" rx="65" fill={NAVY} />
      <rect x="133" y="60" width="134" height="170" rx="65" fill="#0A2F54" />
      <rect x="170" y="212" width="60" height="26" rx="10" fill="#E8D8CC" />
    </svg>
  );

/** The AI Agent: the supplied orb, with a slow ring and a breathing light around it. */
export const Orb: React.FC<{ x: number; y: number; size: number; g: number; opacity?: number; scale?: number }> = ({ x, y, size, g, opacity = 1, scale = 1 }) => {
  if (opacity <= 0.003) return null;
  const s = size * scale, b = 0.5 + 0.5 * Math.sin(g * 0.09);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity }}>
      <div style={{ position: "absolute", left: x - s * 1.1, top: y - s * 1.1, width: s * 2.2, height: s * 2.2, borderRadius: "50%", background: `radial-gradient(circle, rgba(${VIOLET_RGB},${0.2 + 0.1 * b}) 0%, rgba(${BLUE_RGB},0.08) 42%, rgba(${BLUE_RGB},0) 68%)` }} />
      <svg width={s * 1.7} height={s * 1.7} viewBox="-100 -100 200 200" style={{ position: "absolute", left: x - s * 0.85, top: y - s * 0.85, transform: `rotate(${g * 0.9}deg)` }}>
        <circle r="78" fill="none" stroke={VIOLET} strokeOpacity="0.35" strokeWidth="1.2" strokeDasharray="60 430" strokeLinecap="round" />
        <circle r="66" fill="none" stroke={BLUE} strokeOpacity="0.3" strokeWidth="1" strokeDasharray="30 385" strokeDashoffset="140" strokeLinecap="round" />
      </svg>
      <Img src={staticFile("graphics/agent.svg")} style={{ position: "absolute", left: x - s / 2, top: y - s / 2, width: s, height: s, transform: `scale(${1 + 0.03 * b})`, filter: `drop-shadow(0 14px 24px rgba(${VIOLET_RGB},0.3))` }} />
    </div>
  );
};

/** a speech bubble: `tail` says on which lower side the speaker stands */
export const Bubble: React.FC<{ x: number; y: number; w: number; text: string; f: number; at: number; tail?: "left" | "right" | "none"; size?: number; tone?: "white" | "navy" }> = ({ x, y, w, text, f, at, tail = "left", size = 34, tone = "white" }) => {
  const v = spring(f, at);
  if (v <= 0.003) return null;
  const bg = tone === "navy" ? NAVY : WHITE, fg = tone === "navy" ? WHITE : NAVY;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, opacity: Math.min(1, v * 1.8), transform: `translateY(${(1 - Math.min(1, v)) * 18}px) scale(${mix(0.9, 1, Math.min(1.06, v))})`, transformOrigin: tail === "right" ? "85% 100%" : "15% 100%" }}>
      <div style={{ padding: "24px 32px", borderRadius: 28, background: bg, boxShadow: SHADOW, ...T(size, 700, fg), whiteSpace: "pre-line", lineHeight: 1.42 }}>{text}</div>
      {tail !== "none" ? <div style={{ position: "absolute", left: tail === "left" ? 56 : undefined, right: tail === "right" ? 56 : undefined, bottom: -15, width: 30, height: 30, background: bg, transform: "rotate(45deg)", borderRadius: 6 }} /> : null}
    </div>
  );
};

/** a small label */
export const Chip: React.FC<{ x: number; y: number; text: string; tone?: "navy" | "violet" | "white" | "ghost" | "blue"; size?: number; opacity?: number; transform?: string; align?: "left" | "center" | "right"; dot?: boolean }> = ({ x, y, text, tone = "white", size = 24, opacity = 1, transform = "", align = "left", dot }) => {
  if (opacity <= 0.003) return null;
  const bg = tone === "navy" ? NAVY : tone === "violet" ? VIOLET : tone === "blue" ? BLUE : tone === "ghost" ? "rgba(255,255,255,0.6)" : WHITE, fg = tone === "white" || tone === "ghost" ? NAVY : WHITE;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(${align === "center" ? "-50%" : align === "right" ? "-100%" : "0"}, -50%) ${transform}`, opacity, padding: `${size * 0.36}px ${size * 0.8}px`, borderRadius: 999, background: bg, border: tone === "ghost" ? `1.5px solid ${LINE}` : undefined, boxShadow: tone === "ghost" ? undefined : SHADOW_SOFT, ...T(size, 700, fg), display: "flex", alignItems: "center", gap: size * 0.4 }}>
      {dot ? <span style={{ width: size * 0.42, height: size * 0.42, borderRadius: "50%", background: tone === "white" || tone === "ghost" ? VIOLET : WHITE }} /> : null}
      {text}
    </div>
  );
};

/** every card that is an idea and not a real screen of the bank carries this mark */
export const Concept: React.FC<{ x: number; y: number; opacity?: number; text?: string }> = ({ x, y, opacity = 1, text = "개념 이미지" }) =>
  opacity <= 0.003 ? null : <div style={{ position: "absolute", left: x, top: y, opacity, padding: "5px 14px", borderRadius: 8, border: `1.5px dashed ${MUTE}`, background: "rgba(255,255,255,0.7)", ...T(18, 600, MUTE), letterSpacing: "0.02em" }}>{text}</div>;

/** grey bars standing for text on a concept card */
export const Bars: React.FC<{ x: number; y: number; w: number; n?: number; gap?: number; h?: number; colour?: string; f?: number; at?: number; step?: number }> = ({ x, y, w, n = 3, gap = 22, h = 10, colour = LINE, f = 1e6, at = 0, step = 4 }) => (
  <>
    {Array.from({ length: n }, (_, i) => <div key={i} style={{ position: "absolute", left: x, top: y + i * gap, width: w * (i === n - 1 ? 0.62 : 1 - 0.12 * rnd(i + n)) * ramp(f, at + i * step, at + i * step + 10, easeExpo), height: h, borderRadius: h / 2, background: colour }} />)}
  </>
);

/** A line that carries something from one point to another: it draws itself (p), and a light travels along it (t, 0–1; several with `n`). */
export const Flow: React.FC<{ pts: number[][]; p?: number; t?: number; n?: number; colour?: string; width?: number; dash?: boolean; opacity?: number; curve?: number }> = ({ pts, p = 1, t, n = 1, colour = VIOLET, width = 3, dash, opacity = 1, curve = 0.5 }) => {
  if (p <= 0.001 || opacity <= 0.003) return null;
  let d = `M${pts[0][0]} ${pts[0][1]}`, len = 0;
  const segs: { a: number[]; b: number[]; c1: number[]; c2: number[]; l: number }[] = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], horiz = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
    const c1 = horiz ? [mix(a[0], b[0], curve), a[1]] : [a[0], mix(a[1], b[1], curve)], c2 = horiz ? [mix(a[0], b[0], 1 - curve), b[1]] : [b[0], mix(a[1], b[1], 1 - curve)];
    d += ` C${c1[0]} ${c1[1]} ${c2[0]} ${c2[1]} ${b[0]} ${b[1]}`;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.12;
    segs.push({ a, b, c1, c2, l });
    len += l;
  }
  const at = (u: number) => {                                  // the point at fraction u of the whole line
    let left = Math.max(0, Math.min(1, u)) * len;
    for (const s of segs) {
      if (left <= s.l || s === segs[segs.length - 1]) { const k = Math.min(1, left / s.l), m = 1 - k; return [m * m * m * s.a[0] + 3 * m * m * k * s.c1[0] + 3 * m * k * k * s.c2[0] + k * k * k * s.b[0], m * m * m * s.a[1] + 3 * m * m * k * s.c1[1] + 3 * m * k * k * s.c2[1] + k * k * k * s.b[1]]; }
      left -= s.l;
    }
    return pts[pts.length - 1];
  };
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity, overflow: "visible" }}>
      <path d={d} fill="none" stroke={colour} strokeOpacity={0.35} strokeWidth={width} strokeLinecap="round" pathLength={1} strokeDasharray={dash ? undefined : "1 1"} strokeDashoffset={dash ? undefined : 1 - p} style={dash ? { strokeDasharray: "2 10", opacity: p } : undefined} />
      {t !== undefined ? Array.from({ length: n }, (_, i) => { const u = (((t + i / n) % 1) + 1) % 1; if (u > p) return null; const [x, y] = at(u); return <g key={i}><circle cx={x} cy={y} r={width * 3.2} fill={colour} opacity={0.18} /><circle cx={x} cy={y} r={width * 1.5} fill={colour} /></g>; }) : null}
    </svg>
  );
};

/** a tick in a circle (the supplied check.svg), drawn in */
export const Check: React.FC<{ x: number; y: number; size: number; f: number; at: number }> = ({ x, y, size, f, at }) => {
  const v = spring(f, at, 0.3, 1.1);
  return v <= 0.003 ? null : <Img src={staticFile("graphics/check.svg")} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, opacity: Math.min(1, v * 2), transform: `scale(${Math.min(1.15, v)})`, filter: `drop-shadow(0 8px 14px rgba(${VIOLET_RGB},0.3))` }} />;
};

/** a clock whose hands go round (new graphic after the supplied clock.svg) */
export const Clock: React.FC<{ x: number; y: number; size: number; turn: number; opacity?: number }> = ({ x, y, size, turn, opacity = 1 }) =>
  opacity <= 0.003 ? null : (
    <svg viewBox="0 0 400 400" width={size} height={size} style={{ position: "absolute", left: x - size / 2, top: y - size / 2, opacity, filter: `drop-shadow(0 14px 22px rgba(${NAVY_RGB},0.14))` }}>
      <circle cx="200" cy="200" r="145" fill={WHITE} stroke={NAVY} strokeWidth="18" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1="200" y1="78" x2="200" y2={i % 3 === 0 ? 100 : 90} stroke={LINE} strokeWidth="8" strokeLinecap="round" transform={`rotate(${i * 30} 200 200)`} />)}
      <line x1="200" y1="200" x2="200" y2="112" stroke={NAVY} strokeWidth="15" strokeLinecap="round" transform={`rotate(${turn * 30} 200 200)`} />
      <line x1="200" y1="200" x2="200" y2="88" stroke={VIOLET} strokeWidth="13" strokeLinecap="round" transform={`rotate(${turn * 360} 200 200)`} />
      <circle cx="200" cy="200" r="13" fill={NAVY} />
    </svg>
  );

/** a headline of the new graphics: words come up one after the other */
export const Words: React.FC<{ x: number; y: number; text: string; f: number; at: number; step?: number; size?: number; weight?: number; colour?: string; align?: "left" | "center"; accent?: string[]; w?: number }> = ({ x, y, text, f, at, step = 5, size = 64, weight = 800, colour = NAVY, align = "center", accent = [], w = 1600 }) => (
  <div style={{ position: "absolute", left: align === "center" ? x - w / 2 : x, top: y, width: w, textAlign: align, ...T(size, weight, colour) }}>
    {text.split(" ").map((word, i) => { const v = ramp(f, at + i * step, at + i * step + 10, easeExpo); return <span key={i} style={{ display: "inline-block", marginRight: "0.26em", opacity: v, transform: `translateY(${(1 - v) * 0.35}em)`, color: accent.some((a) => word.includes(a)) ? VIOLET : undefined }}>{word}</span>; })}
  </div>
);

/** a small mark for BEFORE scenes */
export const Before: React.FC<{ f: number; at?: number; out?: number }> = ({ f, at = 4, out = 1e6 }) => <Chip x={96} y={150} text="BEFORE" tone="ghost" size={22} opacity={ramp(f, at, at + 8) * (1 - ramp(f, out - 8, out))} />;

export { hit, SOFT, KR };
