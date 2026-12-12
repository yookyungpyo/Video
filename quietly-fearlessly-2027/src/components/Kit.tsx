// The building blocks every scene is made of: type set by its capital height, hairlines, light, particles, blur.
import React from "react";
import { ANTON, CAP_TOP, IVORY, KR, W, H, rnd } from "../theme";

/** A line of Anton, placed by the top-left corner of its capitals. size = font size; outline = stroke only. */
export const Cap: React.FC<{ x: number; y: number; size: number; color?: string; outline?: number; ls?: number; opacity?: number; blur?: number; style?: React.CSSProperties; children: string }> =
  ({ x, y, size, color = IVORY, outline, ls = 0, opacity = 1, blur = 0, style, children }) =>
    opacity <= 0.003 ? null : (
      <div style={{ position: "absolute", left: x, top: y - CAP_TOP * size, fontFamily: ANTON, fontSize: size, lineHeight: 1, whiteSpace: "pre", letterSpacing: `${ls}em`, opacity,
        color: outline ? "transparent" : color, WebkitTextStroke: outline ? `${outline}px ${color}` : undefined, filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined, ...style }}>{children}</div>
    );

/** Korean sub copy */
export const Sub: React.FC<{ x: number; y: number; size?: number; color?: string; opacity?: number; align?: "left" | "center"; ls?: number; weight?: number; style?: React.CSSProperties; children: string }> =
  ({ x, y, size = 46, color = IVORY, opacity = 1, align = "left", ls = 0.02, weight = 500, style, children }) =>
    opacity <= 0.003 ? null : <div style={{ position: "absolute", left: x, top: y, transform: align === "center" ? "translateX(-50%)" : undefined, fontFamily: KR, fontWeight: weight, fontSize: size, lineHeight: 1.2, letterSpacing: `${ls}em`, whiteSpace: "pre", color, opacity, ...style }}>{children}</div>;

/** a hairline from (x, y), w × h px */
export const Rule: React.FC<{ x: number; y: number; w: number; h?: number; color?: string; opacity?: number; glow?: number }> = ({ x, y, w, h = 3, color = IVORY, opacity = 1, glow = 0 }) =>
  opacity <= 0.003 || w <= 0 || h <= 0 ? null : <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: color, opacity, boxShadow: glow ? `0 0 ${glow}px ${glow / 3}px rgba(244,244,240,0.55)` : undefined }} />;

/** soft light */
export const Light: React.FC<{ x: number; y: number; r: number; color?: string; opacity?: number; squash?: number }> = ({ x, y, r, color = "rgba(244,244,240,0.9)", opacity = 1, squash = 1 }) =>
  opacity <= 0.003 || r <= 0 ? null : <div style={{ position: "absolute", left: x - r, top: y - r * squash, width: 2 * r, height: 2 * r * squash, borderRadius: "50%", background: `radial-gradient(closest-side, ${color}, transparent)`, opacity: Math.min(1, opacity) }} />;

/** A few fine particles drifting in depth. pull = 0…1 draws them towards the centre, push = 0…1 throws them outward. */
export const Dust: React.FC<{ f: number; n?: number; opacity?: number; pull?: number; push?: number; seed?: number; color?: string }> = ({ f, n = 46, opacity = 1, pull = 0, push = 0, seed = 1, color = IVORY }) =>
  opacity <= 0.003 ? null : (
    <>
      {Array.from({ length: n }, (_, i) => {
        const z = 0.3 + 0.7 * rnd(i, seed), a = rnd(i, seed + 1) * Math.PI * 2;
        let x = rnd(i, seed + 2) * W + Math.sin(f * 0.006 * z + a) * 40 * z + f * 0.12 * z * (rnd(i, seed + 5) - 0.5);
        let y = ((rnd(i, seed + 3) * H - f * 0.35 * z) % H + H) % H;
        const k = 1 - pull + push * 1.6;
        x = W / 2 + (x - W / 2) * k; y = H / 2 + (y - H / 2) * k;
        const tw = 0.45 + 0.55 * Math.sin(f * 0.05 * (0.5 + rnd(i, seed + 4)) + a);
        const s = 1.2 + 2.6 * z;
        return <div key={i} style={{ position: "absolute", left: x, top: y, width: s, height: s, borderRadius: "50%", background: color, opacity: opacity * tw * z * 0.8, filter: z > 0.8 ? "blur(1px)" : undefined }} />;
      })}
    </>
  );

/** SVG filters for blur in one direction only (motion blur along the direction of travel): filter: url(#hb12) / url(#vb12) */
export const BLURS = [3, 6, 12, 20, 32, 50];
export const BlurDefs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      {BLURS.map((s) => <filter key={`h${s}`} id={`hb${s}`} x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation={`${s} 0`} /></filter>)}
      {BLURS.map((s) => <filter key={`v${s}`} id={`vb${s}`} x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation={`0 ${s}`} /></filter>)}
    </defs>
  </svg>
);
/** the filter for a speed in px per frame (shutter half open) */
export const smear = (axis: "h" | "v", pxPerFrame: number) => { const s = Math.abs(pxPerFrame) * 0.28; if (s < 1.5) return undefined; const pick = BLURS.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) ? b : a)); return `url(#${axis}b${pick})`; };

// ── Lock-ups: lines of capitals justified to one width ──────────────────────────────────────────────────────────
import { BLOCK, CAP, fit, outExpo, inExpo, ramp } from "../theme";
export type Line = { t: string; size: number; cap: number; y: number };
/** sizes and positions of a justified lock-up whose first line starts at y */
export const lockup = (texts: string[], y: number, w: number = BLOCK.w, gap = 26): Line[] => {
  const out: Line[] = [];
  let top = y;
  for (const t of texts) { const size = fit(t, w); out.push({ t, size, cap: CAP * size, y: top }); top += CAP * size + gap; }
  return out;
};
/** One line that rises out of its own box (a mask) on frame `at` and sinks back on `out`. */
export const RiseLine: React.FC<{ f: number; at: number; out?: number; x: number; line: Line; color?: string; len?: number; children?: string; from?: "below" | "above" }> = ({ f, at, out, x, line, color = IVORY, len = 16, children, from = "below" }) => {
  if (f < at || (out !== undefined && f >= out + 12)) return null;
  const tin = ramp(f, at, at + len, outExpo), tout = out === undefined ? 0 : ramp(f, out, out + 12, inExpo);
  const dir = from === "below" ? 1 : -1;
  const off = dir * (1 - tin) * (line.cap + 16) + dir * tout * (line.cap + 16);
  return (
    <div style={{ position: "absolute", left: x - 30, top: line.y - 6, width: 2400, height: line.cap + 12, overflow: "hidden" }}>
      <Cap x={30} y={6 + off} size={line.size} color={color}>{children ?? line.t}</Cap>
    </div>
  );
};
/** Korean sub copy that slides out from under a line above it */
export const SubIn: React.FC<{ f: number; at: number; out?: number; x: number; y: number; size?: number; color?: string; children: string }> = ({ f, at, out, x, y, size = 46, color = IVORY, children }) => {
  if (f < at || (out !== undefined && f >= out + 10)) return null;
  const tin = ramp(f, at, at + 14, outExpo), tout = out === undefined ? 0 : ramp(f, out, out + 10, inExpo);
  return (
    <div style={{ position: "absolute", left: x - 10, top: y - 4, width: 1600, height: size * 1.3 + 8, overflow: "hidden" }}>
      <Sub x={10} y={4 - (1 - tin) * (size * 1.4) - tout * (size * 1.4)} size={size} color={color} opacity={0.88}>{children}</Sub>
    </div>
  );
};

/** Film grain: fine noise that changes on every frame. It keeps the dark gradients from banding and the black alive. */
export const Grain: React.FC<{ f: number; opacity?: number }> = ({ f, opacity = 0.04 }) => (
  <svg width={W / 2} height={H / 2} style={{ position: "absolute", left: 0, top: 0, transformOrigin: "0 0", transform: "scale(2)", opacity, pointerEvents: "none" }}>
    <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={1} seed={Math.floor(f) % 997} /><feColorMatrix type="saturate" values="0" /></filter>
    <rect width="100%" height="100%" filter="url(#grain)" />
  </svg>
);
