import React from "react";
import { Img, interpolate, staticFile } from "remotion";
import { IMAGES } from "../data";
import { CREAM, H, INK, ORANGE, PAPER, SANS, W, clamp, easeSine } from "../theme";

// The pieces of the comic page: paper, a framed panel with a 2D camera inside, lettering with a thick outline,
// star bursts, speed lines, stickers. Nobody is redrawn; a scene is one picture seen through its panel.

// ------------------------------------------------------------------ paper ----
/** Cream paper with a halftone dot screen that drifts slowly. */
export const Page: React.FC<{ g: number; dot?: string }> = ({ g, dot = "rgba(14,110,108,0.16)" }) => (
  <>
    <div style={{ position: "absolute", inset: 0, background: CREAM }} />
    <div style={{ position: "absolute", inset: -40, backgroundImage: `radial-gradient(circle, ${dot} 3.2px, transparent 3.8px)`, backgroundSize: "22px 22px", transform: `translate(${((g * 0.25) % 22).toFixed(2)}px, ${((g * 0.16) % 22).toFixed(2)}px) rotate(-8deg)` }} />
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 80% 70% at 50% 50%, transparent 55%, rgba(120,70,20,0.16) 100%)" }} />
  </>
);

// ------------------------------------------------------------------ panel ----
/** camera inside a panel: zoom (1 = the picture just covers the panel) and the point of the picture (0–1) at its centre */
export type Pose = { z: number; x: number; y: number };
export type Key = [number, Pose, ((t: number) => number)?];
export type Box = { x: number; y: number; w: number; h: number; rot?: number; scale?: number };

export const track = (g: number, keys: Key[]): Pose => {
  if (g <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [f0, a] = keys[i];
    const [f1, b, ease] = keys[i + 1];
    if (g <= f1) {
      const t = interpolate(g, [f0, f1], [0, 1], { ...clamp, easing: ease ?? easeSine });
      return { z: a.z + (b.z - a.z) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
  }
  return keys[keys.length - 1][1];
};
/** Picture placement inside a panel of w × h (panel px). The picture always covers the panel and is never stretched. */
export const place = (n: number, p: Pose, w: number, h: number) => {
  const a = IMAGES[n].aspect;
  const cover = Math.max(w, h * a);
  const wi = cover * Math.max(1, p.z), hi = wi / a;
  const ox = Math.min(0, Math.max(w - wi, w / 2 - p.x * wi));
  const oy = Math.min(0, Math.max(h - hi, h / 2 - p.y * hi));
  return { wi, hi, ox, oy, w, h, P: (x: number, y: number) => [ox + x * wi, oy + y * hi] as [number, number] };
};
export type Placement = ReturnType<typeof place>;
export const FRAME = 10;      // thickness of the black panel frame

/**
 * A comic panel: thick black frame, a coloured block shadow, the picture inside moved by the camera.
 * fx is drawn over the picture (panel px), clipped by the frame.
 */
export const Panel: React.FC<{
  n: number; box: Box; pose: Pose; shadow?: string; alpha?: number; clip?: string; blur?: number; filter?: string;
  fx?: (p: Placement) => React.ReactNode;
}> = ({ n, box, pose, shadow = INK, alpha = 1, clip, blur, filter, fx }) => {
  if (alpha <= 0.003) return null;
  const iw = box.w - 2 * FRAME, ih = box.h - 2 * FRAME;
  const p = place(n, pose, iw, ih);
  const f = [filter, blur && blur > 0.2 ? `blur(${blur.toFixed(1)}px)` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w, height: box.h, transform: `rotate(${(box.rot ?? 0).toFixed(3)}deg) scale(${(box.scale ?? 1).toFixed(4)})`, opacity: alpha, clipPath: clip }}>
      <div style={{ position: "absolute", left: 16, top: 16, width: box.w, height: box.h, background: shadow }} />
      <div style={{ position: "absolute", inset: 0, background: INK }} />
      <div style={{ position: "absolute", left: FRAME, top: FRAME, width: iw, height: ih, overflow: "hidden", background: CREAM }}>
        <Img src={staticFile(IMAGES[n].file)} style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, maxWidth: "none", filter: f }} />
        {fx?.(p)}
      </div>
    </div>
  );
};

/** A small panel that shows one part of a picture (crop x0, y0, x1, y1) — used for repeated objects and details. */
export const Mini: React.FC<{ n: number; crop: number[]; x: number; y: number; w: number; rot?: number; scale?: number; alpha?: number; shadow?: string }> = ({ n, crop, x, y, w, rot = 0, scale = 1, alpha = 1, shadow = INK }) => {
  if (alpha <= 0.003 || scale <= 0.003) return null;
  const a = IMAGES[n].aspect;
  const cw = crop[2] - crop[0], chh = crop[3] - crop[1];
  const h = (w * chh) / (cw * a);
  const wi = w / cw, hi = wi / a;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`, opacity: alpha }}>
      <div style={{ position: "absolute", left: 8, top: 8, width: w, height: h, background: shadow }} />
      <div style={{ position: "absolute", inset: 0, overflow: "hidden", border: `6px solid ${INK}`, boxSizing: "border-box", background: CREAM }}>
        <Img src={staticFile(IMAGES[n].file)} style={{ position: "absolute", left: -crop[0] * wi - 6, top: -crop[1] * hi - 6, width: wi, height: hi, maxWidth: "none" }} />
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ lettering ----
/**
 * Comic lettering: a coloured fill, a thick black outline and a hard black shadow.
 * Position it with `style` (absolute) or put it in a flex row; `scale`, `rot` and `alpha` animate it.
 */
export const K: React.FC<{
  size: number; fill?: string; stroke?: string; sw?: number; shadow?: number; weight?: number; rot?: number; scale?: number; alpha?: number;
  origin?: string; spacing?: string; style?: React.CSSProperties; children: React.ReactNode;
}> = ({ size, fill = ORANGE, stroke = INK, sw, shadow, weight = 800, rot = 0, scale = 1, alpha = 1, origin = "center center", spacing = "-0.02em", style, children }) => {
  if (alpha <= 0.003 || scale <= 0.003) return null;
  const s = sw ?? Math.max(8, size * 0.11);
  const sh = shadow ?? Math.max(5, size * 0.06);
  const base: React.CSSProperties = { fontFamily: SANS, fontWeight: weight, fontSize: size, lineHeight: 1.08, letterSpacing: spacing, whiteSpace: "pre" };
  return (
    <div style={{ position: "relative", display: "inline-block", transform: `rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`, transformOrigin: origin, opacity: alpha, ...style }}>
      <div style={{ ...base, position: "absolute", left: sh, top: sh, color: stroke, WebkitTextStroke: `${s}px ${stroke}` }}>{children}</div>
      <div style={{ ...base, position: "absolute", left: 0, top: 0, color: stroke, WebkitTextStroke: `${s}px ${stroke}` }}>{children}</div>
      <div style={{ ...base, position: "relative", color: fill }}>{children}</div>
    </div>
  );
};

/** A caption sticker: a box with a black frame and a hard shadow. */
export const Sticker: React.FC<{
  bg?: string; color?: string; size?: number; pad?: string; rot?: number; scale?: number; alpha?: number; shadow?: string; origin?: string; weight?: number;
  style?: React.CSSProperties; children: React.ReactNode;
}> = ({ bg = PAPER, color = INK, size = 52, pad = "12px 24px", rot = 0, scale = 1, alpha = 1, shadow = INK, origin = "center center", weight = 800, style, children }) => {
  if (alpha <= 0.003 || scale <= 0.003) return null;
  return (
    <div style={{ display: "inline-block", fontFamily: SANS, fontWeight: weight, fontSize: size, lineHeight: 1.18, letterSpacing: "-0.02em", color, background: bg, border: `6px solid ${INK}`, padding: pad, whiteSpace: "pre",
      boxShadow: `8px 8px 0 ${shadow}`, transform: `rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(4)})`, transformOrigin: origin, opacity: alpha, ...style }}>
      {children}
    </div>
  );
};

// ------------------------------------------------------------------ shapes ----
/** A comic star burst centred on (cx, cy). */
export const Burst: React.FC<{ cx: number; cy: number; r: number; points?: number; inner?: number; fill?: string; stroke?: string; sw?: number; rot?: number; scale?: number; alpha?: number }> = ({ cx, cy, r, points = 14, inner = 0.66, fill = ORANGE, stroke = INK, sw = 7, rot = 0, scale = 1, alpha = 1 }) => {
  if (alpha <= 0.003 || scale <= 0.003) return null;
  const pts = Array.from({ length: points * 2 }, (_, i) => {
    const a = (i / (points * 2)) * Math.PI * 2;
    const rr = r * (i % 2 ? inner : 1) * (1 + 0.08 * Math.sin(i * 2.7));
    return `${(Math.cos(a) * rr).toFixed(1)},${(Math.sin(a) * rr).toFixed(1)}`;
  }).join(" ");
  return (
    <svg width={1} height={1} style={{ position: "absolute", left: cx, top: cy, overflow: "visible", opacity: alpha }}>
      <g transform={`rotate(${rot.toFixed(2)}) scale(${scale.toFixed(4)})`}>
        <polygon points={pts} transform="translate(8,8)" fill={INK} />
        <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      </g>
    </svg>
  );
};
/** Radial speed lines around (cx, cy) inside a w × h area — thin wedges that flicker round. */
export const SpeedLines: React.FC<{ cx: number; cy: number; w: number; h: number; g: number; color?: string; alpha?: number; count?: number; hole?: number }> = ({ cx, cy, w, h, g, color = PAPER, alpha = 0.6, count = 28, hole = 0.34 }) => {
  if (alpha <= 0.003) return null;
  const R = Math.hypot(w, h);
  const step = Math.floor(g / 2);
  return (
    <svg width={w} height={h} style={{ position: "absolute", left: 0, top: 0, opacity: alpha }}>
      {Array.from({ length: count }, (_, i) => {
        const a = ((i + 0.5 * (step % 2)) / count) * Math.PI * 2 + 0.31 * Math.sin(i * 12.9 + step);
        const wd = 0.012 + 0.03 * Math.abs(Math.sin(i * 7.3 + step * 1.7));
        const r0 = R * (hole + 0.16 * Math.abs(Math.sin(i * 3.1 + step * 0.9)));
        const p = (ang: number, r: number) => `${(cx + Math.cos(ang) * r).toFixed(1)},${(cy + Math.sin(ang) * r).toFixed(1)}`;
        return <polygon key={i} points={`${p(a, r0)} ${p(a - wd, R)} ${p(a + wd, R)}`} fill={color} />;
      })}
    </svg>
  );
};
/** A fat comic arrow from (x0, y0) to (x1, y1), drawn up to t (0–1). */
export const Arrow: React.FC<{ x0: number; y0: number; x1: number; y1: number; t?: number; color?: string; width?: number }> = ({ x0, y0, x1, y1, t = 1, color = ORANGE, width = 22 }) => {
  if (t <= 0.02) return null;
  const ex = x0 + (x1 - x0) * t, ey = y0 + (y1 - y0) * t;
  const a = Math.atan2(y1 - y0, x1 - x0);
  const hd = width * 1.5;
  const bx = ex - Math.cos(a) * hd, by = ey - Math.sin(a) * hd;
  const nx = -Math.sin(a), ny = Math.cos(a);
  const pts = `${x0 + nx * width / 2},${y0 + ny * width / 2} ${bx + nx * width / 2},${by + ny * width / 2} ${bx + nx * width * 1.2},${by + ny * width * 1.2} ${ex},${ey} ${bx - nx * width * 1.2},${by - ny * width * 1.2} ${bx - nx * width / 2},${by - ny * width / 2} ${x0 - nx * width / 2},${y0 - ny * width / 2}`;
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
      <polygon points={pts} transform="translate(6,6)" fill={INK} />
      <polygon points={pts} fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    </svg>
  );
};
/** Ink dots that grow until they cover an area (t 0 → 1) — the halftone dissolve. */
export const Halftone: React.FC<{ box: Box; t: number; color?: string }> = ({ box, t, color = INK }) => {
  if (t <= 0.01) return null;
  const r = Math.min(76, t * 76);
  return <div style={{ position: "absolute", left: box.x, top: box.y, width: box.w + 16, height: box.h + 16, backgroundImage: `radial-gradient(circle, ${color} ${r.toFixed(1)}%, transparent ${(r + 2).toFixed(1)}%)`, backgroundSize: "34px 34px" }} />;
};
