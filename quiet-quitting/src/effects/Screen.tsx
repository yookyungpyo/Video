import React from "react";
import { staticFile } from "remotion";
import { INT } from "../config";
import { H, W, rnd } from "../theme";

/** film grain: one tile, at another place on every frame */
export const Grain: React.FC<{ f: number; amount?: number }> = ({ f, amount = 1 }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, backgroundImage: `url(${staticFile("fx/grain.png")})`, backgroundSize: "720px 720px", backgroundPosition: `${Math.round(rnd(f * 3 + 1) * 720)}px ${Math.round(rnd(f * 3 + 2) * 720)}px`, mixBlendMode: "overlay", opacity: 0.15 * amount * INT.grain }} />
);

export const Vignette: React.FC<{ a?: number }> = ({ a = 0.5 }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: `radial-gradient(ellipse 75% 62% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,${a * 0.55}) 82%, rgba(0,0,0,${a}) 100%)` }} />
);

/** the whole screen in one colour for a moment */
export const Flash: React.FC<{ a: number; rgb?: string; blend?: "screen" | "normal" }> = ({ a, rgb = "255,255,255", blend = "screen" }) =>
  a <= 0.004 ? null : <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: `rgba(${rgb},${Math.min(1, a * INT.flash)})`, mixBlendMode: blend }} />;

/** a tint over the picture (colour temperature) */
export const Tint: React.FC<{ a: number; rgb: string; blend?: "soft-light" | "color" | "multiply" | "screen" | "overlay" }> = ({ a, rgb, blend = "soft-light" }) =>
  a <= 0.004 ? null : <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: `rgba(${rgb},${Math.min(1, a)})`, mixBlendMode: blend }} />;

/** a band of light travelling over the picture (reflection on glass). p = 0 → 1 across the screen */
export const LightSweep: React.FC<{ p: number; a?: number; angle?: number; width?: number; rgb?: string }> = ({ p, a = 0.5, angle = 115, width = 420, rgb = "255,236,196" }) => {
  if (p <= 0 || p >= 1) return null;
  const x = -900 + p * (W + 1800), fade = Math.sin(Math.PI * p);
  return <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", mixBlendMode: "screen", opacity: fade * a }}>
    <div style={{ position: "absolute", left: x - width / 2, top: -500, width, height: H + 1000, transform: `rotate(${angle - 90}deg)`, background: `linear-gradient(to right, rgba(${rgb},0) 0%, rgba(${rgb},0.55) 35%, rgba(255,255,255,0.95) 50%, rgba(${rgb},0.55) 65%, rgba(${rgb},0) 100%)` }} />
  </div>;
};

/** a restrained lens flare for a light at (x, y) on the screen: glow, a thin streak, three ghosts on the line through the middle */
export const Flare: React.FC<{ x: number; y: number; a: number }> = ({ x, y, a }) => {
  if (a <= 0.01) return null;
  const cx = W / 2, cy = H / 2, ghosts = [[0.45, 70, 0.1], [0.9, 130, 0.07], [1.5, 46, 0.12]];
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", mixBlendMode: "screen", opacity: Math.min(1, a) }}>
      <div style={{ position: "absolute", left: x - 520, top: y - 520, width: 1040, height: 1040, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,226,170,0.62) 0%, rgba(255,190,110,0.26) 22%, rgba(255,160,80,0.08) 46%, rgba(255,160,80,0) 70%)" }} />
      <div style={{ position: "absolute", left: x - 900, top: y - 5, width: 1800, height: 10, background: "radial-gradient(ellipse 50% 50% at 50% 50%, rgba(255,236,200,0.75) 0%, rgba(255,210,150,0.22) 45%, rgba(255,210,150,0) 100%)" }} />
      {ghosts.map(([k, r, o], i) => <div key={i} style={{ position: "absolute", left: x + (cx - x) * 2 * k - r, top: y + (cy - y) * 2 * k - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,200,140,0) 55%, rgba(255,200,140,${o}) 72%, rgba(255,200,140,0) 100%)` }} />)}
    </div>
  );
};

/** warm dots of light drifting in the air (the perfect-advert look of scene 5) */
export const Bokeh: React.FC<{ f: number; a: number; n?: number }> = ({ f, a, n = 16 }) =>
  a <= 0.01 ? null : (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", mixBlendMode: "screen", opacity: a }}>
      {Array.from({ length: Math.round(n * INT.particles) }, (_, i) => {
        const r = 14 + 60 * rnd(i * 5 + 1) ** 2, x = rnd(i * 5 + 2) * W + Math.sin(f * 0.02 + i) * 40 + f * (0.2 + rnd(i) * 0.5), y = rnd(i * 5 + 3) * H - f * (0.25 + rnd(i * 5 + 4) * 0.6);
        const o = 0.1 + 0.2 * rnd(i * 7) * (0.6 + 0.4 * Math.sin(f * 0.07 + i * 2.1));
        return <div key={i} style={{ position: "absolute", left: ((x % W) + W) % W - r, top: ((y % H) + H) % H - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,214,150,${o}) 0%, rgba(255,196,120,${o * 0.7}) 55%, rgba(255,196,120,0) 72%)` }} />;
      })}
    </div>
  );

/** tape running backwards: pale bands racing up the screen and a few torn lines */
export const Rewind: React.FC<{ p: number; f: number }> = ({ p, f }) => {
  if (p <= 0 || p >= 1) return null;
  const a = Math.sin(Math.PI * p);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden", opacity: a }}>
      {[0, 1, 2].map((i) => { const y = ((1 - ((p * 2.2 + i * 0.37) % 1)) * (H + 300)) - 150; return <div key={i} style={{ position: "absolute", left: 0, top: y, width: W, height: 70 + i * 36, background: "linear-gradient(to bottom, rgba(210,225,255,0) 0%, rgba(210,225,255,0.42) 50%, rgba(210,225,255,0) 100%)", mixBlendMode: "screen" }} />; })}
      {Array.from({ length: 12 }, (_, i) => <div key={`l${i}`} style={{ position: "absolute", left: 0, top: rnd(f * 13 + i) * H, width: W, height: 2 + rnd(f + i * 3) * 5, background: `rgba(235,240,255,${0.18 + 0.3 * rnd(f * 7 + i)})` }} />)}
    </div>
  );
};

/** a column of the office passing right in front of the lens (object wipe). x = its left edge */
export const Pillar: React.FC<{ x: number; width?: number }> = ({ x, width = 460 }) =>
  x > W + 40 || x < -width - 40 ? null : (
    <div style={{ position: "absolute", left: x - 60, top: -40, width: width + 120, height: H + 80, background: "linear-gradient(to right, rgba(10,10,12,0) 0%, rgba(14,13,13,0.97) 13%, rgba(26,24,22,1) 30%, rgba(44,40,36,1) 47%, rgba(22,21,20,1) 60%, rgba(12,12,13,0.98) 86%, rgba(10,10,12,0) 100%)" }}>
      <div style={{ position: "absolute", left: "45%", top: 0, width: 5, height: "100%", background: "linear-gradient(to right, rgba(255,214,160,0), rgba(255,214,160,0.2), rgba(255,214,160,0))" }} />
    </div>
  );
