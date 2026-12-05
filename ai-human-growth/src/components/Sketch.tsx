import React from "react";
import { Img, interpolate, staticFile } from "remotion";
import { IMAGES } from "../data";
import { STAGE, STAGE_H, W, clamp, easeSine } from "../theme";

// The drawing on the page. Nobody is redrawn: a scene is one picture (black pen) plus its orange accents as a
// second picture on top, moved by a 2D camera. Small parts can be lifted and moved on their own (Patch).

/** camera: zoom (1 = the whole picture across the full width) and the point of the picture (0–1) at the stage centre */
export type Pose = { z: number; x: number; y: number };
export type Key = [number, Pose, ((t: number) => number)?];
/** a part of the picture (box x0, y0, x1, y1 in picture coordinates) that moves on its own */
export type Patch = { box: number[]; origin?: [number, number]; transform: string; opacity?: number };
export type Accent = { reveal?: number; from?: number; center: [number, number]; scale?: number; opacity?: number; transform?: string };
export type Look = {
  alpha?: number;
  shiftX?: number; shiftY?: number; rot?: number;      // px, px, deg — of the whole drawing
  blur?: number; blurY?: number;                       // soft focus · vertical motion blur (px)
  stageClip?: string;                                  // clip-path of the stage (mask reveals: drawing on, doors)
  picClip?: string;                                    // clip-path of the picture itself (split screen)
  boil?: number | null;                                // which "boil" filter (the pen line trembles); null = none
  accent?: Accent;                                     // the orange: swept on around a centre, pulsing
  patches?: Patch[];
  overlay?: (p: Placement) => React.ReactNode;         // pen strokes drawn over the picture (stage px)
};

/** Eases between camera keys (the easing of a segment is given on the key that ends it), holds outside them. */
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

/** Where the picture sits on the stage (stage px). P: picture point → stage px. */
export const place = (n: number, p: Pose) => {
  const wi = W * p.z, hi = (W * p.z) / IMAGES[n].aspect;
  const ox = W / 2 - p.x * wi, oy = STAGE_H / 2 - p.y * hi;
  return { z: p.z, wi, hi, ox, oy, P: (x: number, y: number) => [ox + x * wi, oy + y * hi] as [number, number] };
};
export type Placement = ReturnType<typeof place>;

// the picture has no visible edge: its four sides melt into the paper; so do the top and bottom of the stage
const EDGE_X = "linear-gradient(to right, transparent 0%, #000 4%, #000 96%, transparent 100%)";
const EDGE_Y = "linear-gradient(to bottom, transparent 0%, #000 5%, #000 95%, transparent 100%)";
const STAGE_EDGE = "linear-gradient(to bottom, transparent 0%, #000 4%, #000 96%, transparent 100%)";
const BOILS = 4;

/** SVG filters used by the drawings: the trembling pen line ("boil") and the vertical motion blur. */
export const SketchDefs: React.FC<{ blurY?: number }> = ({ blurY = 0 }) => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      {Array.from({ length: BOILS }, (_, k) => (
        <filter key={k} id={`boil-${k}`} x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed={11 + k * 7} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      ))}
      <filter id="blur-y" x="-5%" y="-30%" width="110%" height="160%">
        <feGaussianBlur stdDeviation={`0 ${Math.max(0, blurY).toFixed(1)}`} />
      </filter>
    </defs>
  </svg>
);
/** the boil filter for frame g: a new one every four frames (7.5 drawings a second) */
export const boilAt = (g: number) => Math.floor(g / 4) % BOILS;

export const Sketch: React.FC<{ n: number; pose: Pose; look?: Look }> = ({ n, pose, look = {} }) => {
  const alpha = look.alpha ?? 1;
  if (alpha <= 0.003) return null;
  const img = IMAGES[n];
  const p = place(n, pose);
  const filters = [look.boil != null ? `url(#boil-${look.boil})` : "", look.blurY && look.blurY > 0.3 ? "url(#blur-y)" : "", look.blur && look.blur > 0.2 ? `blur(${look.blur.toFixed(1)}px)` : ""].filter(Boolean).join(" ") || undefined;
  const move = `translate(${(look.shiftX ?? 0).toFixed(1)}px, ${(look.shiftY ?? 0).toFixed(1)}px) rotate(${(look.rot ?? 0).toFixed(2)}deg)`;
  const src = staticFile(img.file);
  const a = look.accent;
  const sweepFrom = a?.from ?? -90;
  const sweep = a && a.reveal !== undefined && a.reveal < 1
    ? `conic-gradient(from ${sweepFrom}deg at ${(a.center[0] * 100).toFixed(1)}% ${(a.center[1] * 100).toFixed(1)}%, #000 0deg, #000 ${(a.reveal * 360).toFixed(1)}deg, transparent ${(a.reveal * 360 + 0.5).toFixed(1)}deg)`
    : undefined;
  return (
    <div style={{ position: "absolute", left: 0, top: STAGE.top, width: W, height: STAGE_H, overflow: "hidden", opacity: alpha, mixBlendMode: "multiply", clipPath: look.stageClip, WebkitMaskImage: STAGE_EDGE, maskImage: STAGE_EDGE }}>
      <div style={{ position: "absolute", inset: 0, transform: move, transformOrigin: "50% 50%", filter: filters }}>
        <div style={{ position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, clipPath: look.picClip,
          WebkitMaskImage: `${EDGE_X}, ${EDGE_Y}`, maskImage: `${EDGE_X}, ${EDGE_Y}`, WebkitMaskComposite: "source-in", maskComposite: "intersect" } as React.CSSProperties}>
          <Img src={src} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%" }} />
          {(look.patches ?? []).map((pt, i) => {
            const [x0, y0, x1, y1] = pt.box;
            const o = pt.origin ?? [(x0 + x1) / 2, (y0 + y1) / 2];
            return (
              <React.Fragment key={i}>
                <div style={{ position: "absolute", left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${(x1 - x0) * 100}%`, height: `${(y1 - y0) * 100}%`, background: "#fff" }} />
                <div style={{ position: "absolute", inset: 0, transformOrigin: `${o[0] * 100}% ${o[1] * 100}%`, transform: pt.transform, opacity: pt.opacity ?? 1 }}>
                  <Img src={src} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", clipPath: `inset(${y0 * 100}% ${(1 - x1) * 100}% ${(1 - y1) * 100}% ${x0 * 100}%)` }} />
                </div>
              </React.Fragment>
            );
          })}
          {img.accent && a && (a.opacity ?? 1) > 0.003 && (a.reveal === undefined || a.reveal > 0.003) && (
            <div style={{ position: "absolute", inset: 0, transformOrigin: `${a.center[0] * 100}% ${a.center[1] * 100}%`, transform: `${a.transform ?? ""} scale(${(a.scale ?? 1).toFixed(4)})`, opacity: a.opacity ?? 1 }}>
              <Img src={staticFile(img.accent)} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", WebkitMaskImage: sweep, maskImage: sweep }} />
            </div>
          )}
        </div>
        {look.overlay?.(p)}
      </div>
    </div>
  );
};

/**
 * Drawing on: a clip-path that grows like a broad marker going back and forth over the stage, top to bottom
 * (t 0 → 1). Put the returned id into look.stageClip as url(#id); render <DrawOn> somewhere in the frame.
 */
export const DrawOn: React.FC<{ id: string; t: number; bands?: number }> = ({ id, t, bands = 7 }) => {
  const th = (STAGE_H / bands) * 1.7, slope = -0.1;
  const polys: string[] = [];
  for (let i = 0; i < bands; i++) {
    const k = Math.min(1, Math.max(0, t * (bands + 0.6) - i));
    if (k <= 0) break;
    const ltr = i % 2 === 0;
    const xa = ltr ? -60 : W + 60;
    const xb = xa + (ltr ? 1 : -1) * (W + 120) * k;
    const yc = (i + 0.5) * (STAGE_H / bands);
    const y = (x: number) => yc + slope * (x - W / 2);
    polys.push(`${xa},${y(xa) - th / 2} ${xb},${y(xb) - th / 2} ${xb},${y(xb) + th / 2} ${xa},${y(xa) + th / 2}`);
  }
  return (
    <svg width={0} height={0} style={{ position: "absolute" }}>
      <defs>
        <clipPath id={id} clipPathUnits="userSpaceOnUse">
          {polys.length ? polys.map((pts, i) => <polygon key={i} points={pts} />) : <rect x={0} y={0} width={0} height={0} />}
        </clipPath>
      </defs>
    </svg>
  );
};

/** A pen stroke that draws itself (t 0 → 1). d is in stage px. */
export const Stroke: React.FC<{ d: string; t: number; color: string; width?: number; opacity?: number; dash?: string }> = ({ d, t, color, width = 6, opacity = 1, dash }) => {
  if (t <= 0 || opacity <= 0.003) return null;
  return (
    <svg width={W} height={STAGE_H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
      {dash
        ? <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} opacity={opacity * Math.min(1, t * 3)} />
        : <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, t)} opacity={opacity} />}
    </svg>
  );
};
/** a hand-drawn loop around a point (stage px): not quite closed, not quite round */
export const loop = (cx: number, cy: number, rx: number, ry: number) =>
  `M ${cx - rx * 0.95},${cy - ry * 0.25} C ${cx - rx * 0.9},${cy - ry * 1.15} ${cx + rx * 0.95},${cy - ry * 1.2} ${cx + rx},${cy - ry * 0.05} C ${cx + rx * 1.05},${cy + ry * 1.1} ${cx - rx * 0.85},${cy + ry * 1.2} ${cx - rx * 1.02},${cy + ry * 0.1} C ${cx - rx * 1.08},${cy - ry * 0.5} ${cx - rx * 0.7},${cy - ry * 0.95} ${cx - rx * 0.2},${cy - ry * 1.08}`;
