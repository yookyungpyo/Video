// The picture side of the film: a full-width "plate" that melts into the black page, a 2D camera inside it,
// an optional cut-out of the figure on its own layer (parallax, typography between the layers), and light.
import React from "react";
import { Img, interpolate, staticFile } from "remotion";
import { IMAGES } from "../data";
import { BLACK, BLUE, W, easeSine } from "../theme";

export type Pose = { z: number; x: number; y: number };        // zoom (1 = the picture fills the plate), centre in 0–1 of the picture
export const P = (z: number, x: number, y: number): Pose => ({ z, x, y });
export type Key = [number, Pose, ((t: number) => number)?];
export type Box = { y: number; h: number };
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** camera path: [frame, pose, easing into this key] */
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
/** Picture placement inside a plate of w × h. The picture always covers the plate and is never stretched. */
export const place = (n: number, p: Pose, w: number, h: number) => {
  const a = IMAGES[n].aspect;
  const cover = Math.max(w, h * a);
  const wi = cover * Math.max(1, p.z), hi = wi / a;
  const ox = Math.min(0, Math.max(w - wi, w / 2 - p.x * wi));
  const oy = Math.min(0, Math.max(h - hi, h / 2 - p.y * hi));
  return { wi, hi, ox, oy, w, h, P: (x: number, y: number) => [ox + x * wi, oy + y * hi] as [number, number] };
};
export type Placement = ReturnType<typeof place>;
export type Look = { dim?: number; blur?: number; sat?: number; edge?: number };   // brightness 0–1.., blur px, saturation, blur of the rim (depth of field)

const fade = (top: number, bottom: number) => `linear-gradient(to bottom, transparent 0px, #000 ${top}px, #000 calc(100% - ${bottom}px), transparent 100%)`;

/** One layer of the plate. layer: "bg" the picture (or the picture without the figure), "fg" the cut-out figure, "fx" no picture (effects only). */
export const Plate: React.FC<{ n: number; box: Box; pose: Pose; layer: "bg" | "fg" | "fx"; look?: Look; parallax?: number; fadeTop?: number; fadeBottom?: number; alpha?: number; children?: (p: Placement) => React.ReactNode }> =
  ({ n, box, pose, layer, look = {}, parallax = 1, fadeTop = 70, fadeBottom = 120, alpha = 1, children }) => {
    const im = IMAGES[n];
    const src = layer === "fg" ? im.fg : layer === "bg" ? (parallax !== 1 && im.plate ? im.plate : im.file) : null;
    // the far layer moves less than the camera: that is the parallax
    const ps = layer === "bg" && parallax !== 1 ? { z: 1 + (pose.z - 1) * parallax, x: 0.5 + (pose.x - 0.5) * parallax, y: 0.5 + (pose.y - 0.5) * parallax } : pose;
    const p = place(n, ps, W, box.h);
    const f = [look.dim !== undefined && look.dim !== 1 ? `brightness(${look.dim.toFixed(3)})` : "", look.sat !== undefined && look.sat !== 1 ? `saturate(${look.sat.toFixed(3)})` : "", look.blur && look.blur > 0.15 ? `blur(${look.blur.toFixed(1)}px)` : ""].filter(Boolean).join(" ") || undefined;
    const m = fade(fadeTop, fadeBottom);
    const img: React.CSSProperties = { position: "absolute", left: p.ox, top: p.oy, width: p.wi, height: p.hi, maxWidth: "none" };
    return (
      <div style={{ position: "absolute", left: 0, top: box.y, width: W, height: box.h, overflow: "hidden", opacity: alpha, WebkitMaskImage: m, maskImage: m }}>
        {src && <Img src={staticFile(src)} style={{ ...img, filter: f }} />}
        {src && layer === "bg" && look.edge && look.edge > 0.3 ? (
          <Img src={staticFile(src)} style={{ ...img, filter: [f, `blur(${look.edge.toFixed(1)}px)`].filter(Boolean).join(" "), WebkitMaskImage: "radial-gradient(ellipse 62% 62% at 50% 50%, transparent 52%, #000 100%)", maskImage: "radial-gradient(ellipse 62% 62% at 50% 50%, transparent 52%, #000 100%)" }} />
        ) : null}
        {children?.(p)}
      </div>
    );
  };

// ---- light ---------------------------------------------------------------------------------------------------
/** a soft light (screen blend) at x, y */
export const Glow: React.FC<{ x: number; y: number; r: number; color?: string; alpha?: number; squash?: number }> = ({ x, y, r, color = BLUE, alpha = 1, squash = 1 }) =>
  alpha <= 0.004 ? null : <div style={{ position: "absolute", left: x - r, top: y - r * squash, width: 2 * r, height: 2 * r * squash, borderRadius: "50%", background: `radial-gradient(closest-side, ${color}, transparent)`, opacity: alpha, mixBlendMode: "screen" }} />;
/** everything outside the ellipse goes dark: a spotlight */
export const Spot: React.FC<{ x: number; y: number; rx: number; ry: number; alpha: number }> = ({ x, y, rx, ry, alpha }) =>
  alpha <= 0.004 ? null : <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse ${rx}px ${ry}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, transparent 55%, rgba(8,9,11,${(0.94 * alpha).toFixed(3)}) 130%)` }} />;
/** a thin ring */
export const Ring: React.FC<{ x: number; y: number; r: number; w?: number; color?: string; alpha?: number; dash?: string; rot?: number; glow?: boolean }> = ({ x, y, r, w = 3, color = BLUE, alpha = 1, dash, rot = 0, glow = true }) =>
  alpha <= 0.004 || r <= 0.5 ? null : (
    <svg width={1} height={1} style={{ position: "absolute", left: x, top: y, overflow: "visible", opacity: alpha, filter: glow ? `drop-shadow(0 0 10px ${color})` : undefined }}>
      <circle r={r} fill="none" stroke={color} strokeWidth={w} strokeDasharray={dash} transform={`rotate(${rot.toFixed(2)})`} />
    </svg>
  );
/** a line that draws itself: t 0 → 1, with a bright head */
export const Draw: React.FC<{ d: string; t: number; w?: number; color?: string; alpha?: number; head?: boolean; glow?: number }> = ({ d, t, w = 3, color = BLUE, alpha = 1, head = false, glow = 8 }) =>
  t <= 0.001 || alpha <= 0.004 ? null : (
    <svg width={1} height={1} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: alpha, filter: glow ? `drop-shadow(0 0 ${glow}px ${color})` : undefined }}>
      <path d={d} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - Math.min(1, t)} />
      {head && t < 1 && <path d={d} fill="none" stroke="#fff" strokeWidth={w + 5} strokeLinecap="round" pathLength={1} strokeDasharray="0.001 1" strokeDashoffset={-(Math.min(1, t) - 0.001)} />}
    </svg>
  );
/** a band of light that crosses an area: t 0 → 1 */
export const Sweep: React.FC<{ t: number; x?: number; y?: number; w?: number; h?: number; color?: string; alpha?: number; width?: number }> = ({ t, x = 0, y = 0, w = W, h = 1920, color = "rgba(150,215,255,1)", alpha = 0.5, width = 0.3 }) => {
  if (t <= 0 || t >= 1) return null;
  const c = -width + t * (1 + 2 * width);
  const s = (v: number) => `${(v * 100).toFixed(2)}%`;
  return <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: `linear-gradient(105deg, transparent ${s(c - width)}, ${color} ${s(c)}, transparent ${s(c + width)})`, opacity: alpha * Math.sin(Math.PI * t), mixBlendMode: "screen", WebkitMaskImage: "linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent)", maskImage: "linear-gradient(to bottom, transparent, #000 22%, #000 78%, transparent)" }} />;
};
/** film grain over the whole frame */
export const Grain: React.FC<{ g: number }> = ({ g }) => (
  <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${staticFile("grain.png")})`, backgroundSize: "360px 360px", backgroundPosition: `${(g * 97) % 360}px ${(g * 61) % 360}px`, opacity: 0.055, mixBlendMode: "screen" }} />
);
export const Page: React.FC = () => <div style={{ position: "absolute", inset: 0, background: BLACK }} />;
