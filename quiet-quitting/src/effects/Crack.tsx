import React from "react";
import { Img, staticFile } from "remotion";
import { INT } from "../config";
import { RED_RGB } from "../theme";
import { layer } from "../components/Plate";

type Size = { w: number; h: number };
const full = (s: Size): React.CSSProperties => ({ position: "absolute", left: 0, top: 0, width: s.w, height: s.h });
/** a round opening in the picture's pixels: everything nearer than r to the seed shows */
const within = (s: Size, seed: [number, number], r: number, soft = 90) => `radial-gradient(circle at ${seed[0] * s.w}px ${seed[1] * s.h}px, #000 ${Math.max(0, r - soft)}px, rgba(0,0,0,0) ${Math.max(1, r)}px)`;

/** Scenes 8–10. The plate under this is the picture with its glowing cracks put out; this lays the picture's own
 *  glow back over it — as far as `r` px from `seed` (the glow spreads along the real cracks) — and a bloom on top
 *  that pulses. With r large and bloom 0 the result is exactly the original picture. */
export const GlowCracks: React.FC<{ n: number; size: Size; seed: [number, number]; r: number; bloom: number; soft?: number }> = ({ n, size, seed, r, bloom, soft = 110 }) => {
  if (r <= 1) return null;
  const m = r > 4000 ? undefined : within(size, seed, r, soft);
  return (
    <>
      <Img src={staticFile(layer(n, "glow"))} style={{ ...full(size), WebkitMaskImage: m, maskImage: m }} />
      {bloom > 0.01 ? <Img src={staticFile(layer(n, "bloom", "jpg"))} style={{ ...full(size), mixBlendMode: "screen", opacity: Math.min(1, bloom * INT.glow), WebkitMaskImage: m, maskImage: m }} /> : null}
      {bloom > 1 ? <Img src={staticFile(layer(n, "bloom", "jpg"))} style={{ ...full(size), mixBlendMode: "screen", opacity: Math.min(1, (bloom - 1) * INT.glow), WebkitMaskImage: m, maskImage: m, transformOrigin: `${seed[0] * 100}% ${seed[1] * 100}%`, transform: "scale(1.03)" }} /> : null}
    </>
  );
};

/** Scene 7. The plate under this is the foundation healed; the real crack of the picture opens as far as `r` px
 *  from the foot of the column, and red light runs along it: bright at the tip (`tip`), a low glow behind it (`ember`). */
export const Crack7: React.FC<{ size: Size; seed: [number, number]; r: number; tip: number; ember: number }> = ({ size, seed, r, tip, ember }) => {
  if (r <= 1) return null;
  const X = seed[0] * size.w, Y = seed[1] * size.h;
  const open = within(size, seed, r, 26);
  const front = `radial-gradient(circle at ${X}px ${Y}px, rgba(0,0,0,0) ${Math.max(0, r - 260)}px, #000 ${Math.max(0, r - 60)}px, #000 ${r}px, rgba(0,0,0,0) ${r + 8}px)`;
  return (
    <>
      <Img src={staticFile("scenes/hd/scene_07.jpg")} style={{ ...full(size), WebkitMaskImage: open, maskImage: open }} />
      {ember > 0.01 ? <Img src={staticFile(layer(7, "crack"))} style={{ ...full(size), mixBlendMode: "screen", opacity: Math.min(1, ember * INT.glow), WebkitMaskImage: open, maskImage: open }} /> : null}
      {tip > 0.01 ? <Img src={staticFile(layer(7, "crack"))} style={{ ...full(size), mixBlendMode: "screen", opacity: Math.min(1, tip * INT.glow), WebkitMaskImage: front, maskImage: front, filter: "brightness(1.5)" }} /> : null}
    </>
  );
};

/** a pressure wave running out from a point of the picture: p = 0 → 1 */
export const Shockwave: React.FC<{ size: Size; at: [number, number]; p: number; radius?: number; rgb?: string }> = ({ size, at, p, radius = 1500, rgb = "255,150,110" }) => {
  if (p <= 0 || p >= 1) return null;
  const ring = (k: number, wdt: number, o: number) => {
    const r = radius * Math.min(1, p * k), a = (1 - p) ** 1.5 * o;
    return <div style={{ position: "absolute", left: at[0] * size.w - r, top: at[1] * size.h - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(${rgb},0) ${Math.max(0, 70 - wdt)}%, rgba(${rgb},${a * 0.5}) ${70 - wdt / 3}%, rgba(255,240,225,${a}) 69.5%, rgba(${rgb},0) 71%)`, mixBlendMode: "screen" }} />;
  };
  return <>{ring(1.42, 16, 0.9)}{ring(1.0, 9, 0.5)}</>;
};

/** a soft light source in the picture (red by default) */
export const Light: React.FC<{ size: Size; at: [number, number]; r: number; a: number; rgb?: string }> = ({ size, at, r, a, rgb = RED_RGB }) =>
  a <= 0.004 || r <= 1 ? null : <div style={{ position: "absolute", left: at[0] * size.w - r, top: at[1] * size.h - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(${rgb},${Math.min(1, a)}) 0%, rgba(${rgb},${Math.min(1, a) * 0.4}) 34%, rgba(${rgb},0) 70%)`, mixBlendMode: "screen" }} />;
