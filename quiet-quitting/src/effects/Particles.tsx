import React from "react";
import { INT } from "../config";
import { H, W, rnd } from "../theme";

export type Burst = { at: number; x: number; y: number; n: number; power?: number; spread?: number; up?: number };
const SHAPES = ["polygon(8% 30%, 55% 0%, 100% 38%, 80% 100%, 18% 86%)", "polygon(0% 45%, 40% 4%, 96% 20%, 100% 80%, 36% 100%)", "polygon(20% 0%, 100% 28%, 72% 100%, 0% 70%)", "polygon(50% 0%, 100% 60%, 60% 100%, 0% 74%, 10% 20%)"];
const TONES = ["#9a938a", "#6f6962", "#4a4541", "#2b2826", "#b3aba0"];

/** Concrete chips thrown out of the picture and falling. Positions are in the picture's own pixels (so the debris
 *  belongs to the room the camera moves through). t = seconds; every burst is repeatable. */
export const Debris: React.FC<{ t: number; size: { w: number; h: number }; bursts: Burst[]; seed?: number; scale?: number; hot?: boolean }> = ({ t, size, bursts, seed = 0, scale = 1, hot }) => (
  <>
    {bursts.flatMap((b, bi) => {
      if (t < b.at) return [];
      return Array.from({ length: Math.round(b.n * INT.particles) }, (_, i) => {
        const s = seed * 1000 + bi * 131 + i * 7, born = b.at + rnd(s + 1) * 0.22, a = t - born;
        if (a < 0 || a > 2.6) return null;
        const ang = -Math.PI / 2 + (rnd(s + 2) - 0.5) * (b.spread ?? 2.4), v = (0.35 + rnd(s + 3)) * 330 * (b.power ?? 1);
        const x = b.x * size.w + (rnd(s + 4) - 0.5) * 60 + Math.cos(ang) * v * a * 0.6, y = b.y * size.h + (rnd(s + 5) - 0.5) * 40 + Math.sin(ang) * v * a * (b.up ?? 0.35) + 620 * a * a;
        const r = (3 + 15 * rnd(s + 6) ** 2.2) * scale, o = Math.min(1, a * 14) * (1 - Math.max(0, a - 1.5) / 1.1);
        return <div key={`${bi}-${i}`} style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r * (0.6 + 0.5 * rnd(s + 7)), background: hot && r < 7 * scale && rnd(s + 9) > 0.6 ? "#ff7a45" : `linear-gradient(${Math.round(rnd(s + 11) * 360)}deg, ${TONES[Math.floor(rnd(s + 8) * TONES.length)]} 20%, #1c1a18 120%)`, clipPath: SHAPES[i % SHAPES.length], opacity: o, transform: `rotate(${a * (rnd(s + 10) - 0.5) * 900}deg)` }} />;
      });
    })}
  </>
);

/** puffs of concrete dust, in the picture's pixels */
export const Dust: React.FC<{ t: number; size: { w: number; h: number }; bursts: Burst[]; seed?: number; rgb?: string }> = ({ t, size, bursts, seed = 0, rgb = "196,186,172" }) => (
  <>
    {bursts.flatMap((b, bi) => {
      if (t < b.at) return [];
      return Array.from({ length: Math.round(b.n * INT.particles) }, (_, i) => {
        const s = seed * 977 + bi * 53 + i * 11, a = t - b.at - rnd(s) * 0.15;
        if (a < 0 || a > 2.4) return null;
        const k = a / 2.4, r = (40 + 90 * rnd(s + 1)) * (0.5 + 1.6 * Math.sqrt(k)) * (b.power ?? 1);
        const x = b.x * size.w + (rnd(s + 2) - 0.5) * 150 * (1 + k) + (rnd(s + 5) - 0.5) * 120 * k, y = b.y * size.h + (rnd(s + 3) - 0.5) * 70 + 46 * k - 30 * Math.sqrt(k);
        const o = Math.min(1, a * 9) * (1 - k) ** 1.4 * (0.16 + 0.2 * rnd(s + 4));
        return <div key={`${bi}-${i}`} style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: `radial-gradient(circle, rgba(${rgb},${o}) 0%, rgba(${rgb},${o * 0.5}) 45%, rgba(${rgb},0) 72%)` }} />;
      });
    })}
  </>
);

/** sparks rising out of the glowing cracks; `from` = points on the cracks (fractions of the picture) */
export const Embers: React.FC<{ t: number; size: { w: number; h: number }; from: [number, number][]; n?: number; a?: number; seed?: number }> = ({ t, size, from, n = 26, a = 1, seed = 0 }) =>
  a <= 0.01 ? null : (
    <>
      {Array.from({ length: Math.round(n * INT.particles) }, (_, i) => {
        const s = seed * 733 + i * 17, life = 1.6 + rnd(s) * 1.8, age = ((t + rnd(s + 1) * life) % life + life) % life, k = age / life;
        const p = from[Math.floor(rnd(s + 2 + Math.floor((t + rnd(s + 1) * life) / life) * 0.01) * from.length) % from.length];
        const x = p[0] * size.w + (rnd(s + 3) - 0.5) * 70 + Math.sin(age * 3 + i) * 16 + (rnd(s + 6) - 0.5) * 90 * k, y = p[1] * size.h - k * (120 + 260 * rnd(s + 4));
        const r = 2 + 4.5 * rnd(s + 5), o = Math.sin(Math.PI * Math.min(1, k * 1.15)) * (0.55 + 0.45 * Math.sin(age * 17 + i)) * a;
        return <div key={i} style={{ position: "absolute", left: x - r * 4, top: y - r * 4, width: r * 8, height: r * 8, borderRadius: "50%", background: `radial-gradient(circle, rgba(255,214,150,${o}) 0%, rgba(255,110,50,${o * 0.7}) 16%, rgba(255,70,40,${o * 0.22}) 36%, rgba(255,60,40,0) 62%)`, mixBlendMode: "screen" }} />;
      })}
    </>
  );

/** rubble falling right in front of the lens (screen px): big, soft, fast — the depth in front of the picture */
export const NearDebris: React.FC<{ t: number; at: number; n?: number; seed?: number }> = ({ t, at, n = 9, seed = 0 }) =>
  t < at ? null : (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, overflow: "hidden" }}>
      {Array.from({ length: Math.round(n * INT.particles) }, (_, i) => {
        const s = seed * 311 + i * 23, a = t - at - rnd(s) * 1.5;
        if (a < 0 || a > 1.5) return null;
        const r = 26 + 70 * rnd(s + 1), x = rnd(s + 2) * W + (rnd(s + 3) - 0.5) * 160 * a, y = -160 + a * a * 1900 + a * 500;
        // the blur sits on a wrapper: a filter on the clipped chip itself would be cut off sharp by the clip
        return (
          <div key={i} style={{ position: "absolute", left: x - r * 1.6, top: y - r * 1.6, width: r * 3.2, height: r * 3.2, filter: `blur(${9 + 12 * rnd(s + 5)}px)`, opacity: 0.88 }}>
            <div style={{ position: "absolute", left: r * 0.6, top: r * 0.6, width: 2 * r, height: 2 * r * (0.7 + 0.4 * rnd(s + 4)), background: ["#1d1a18", "#2a2623", "#12100f"][i % 3], clipPath: SHAPES[i % SHAPES.length], transform: `rotate(${a * (rnd(s + 6) - 0.5) * 500}deg) scaleY(${1 + a * 0.7})` }} />
          </div>
        );
      })}
    </div>
  );
