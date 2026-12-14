import type React from "react";
import { Easing, interpolate, staticFile } from "remotion";

// Design system for everything newly made (never for the bank's own screens):
// 70 % #F0F7FC · 20 % #073662 · 10 % #5538E1 · secondary brand colour #0062AC
export const W = 1920, H = 1080, FPS = 30;
export const BG = "#F0F7FC", NAVY = "#073662", VIOLET = "#5538E1", BLUE = "#0062AC", WHITE = "#FFFFFF";
export const LINE = "#C6DDEE", SKY = "#7BCDF2", MUTE = "#6B86A3", SOFT = "#E3EFF8";
export const NAVY_RGB = "7,54,98", VIOLET_RGB = "85,56,225", BLUE_RGB = "0,98,172";
export const KR = "Pretendard, sans-serif";
export const SHADOW = `0 26px 60px rgba(${NAVY_RGB},0.13), 0 3px 10px rgba(${NAVY_RGB},0.06)`;
export const SHADOW_SOFT = `0 14px 34px rgba(${NAVY_RGB},0.10), 0 2px 6px rgba(${NAVY_RGB},0.05)`;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const linear = (t: number) => t;
export const easeOut = Easing.out(Easing.cubic);
export const easeIn = Easing.in(Easing.cubic);
export const easeInOut = Easing.inOut(Easing.cubic);
export const easeExpo = Easing.out(Easing.exp);
/** 0 → 1 between frames a and b */
export const ramp = (f: number, a: number, b: number, ease: (t: number) => number = linear) => interpolate(f, [a, b], [0, 1], { ...clamp, easing: ease });
/** a pulse that jumps to 1 on frame `at` and dies away over `len` frames */
export const hit = (f: number, at: number, len = 12) => (f >= at ? 1 - ramp(f, at, at + len, easeOut) : 0);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** soft arrival with a small overshoot: 0 before `at`, settles on 1 */
export const spring = (f: number, at: number, amount = 0.16, speed = 1) => { const k = (f - at) * speed; return k < 0 ? 0 : Math.min(1, 0.3 + k / 4) * (1 + amount * Math.exp(-k / 4.5) * Math.cos(k * 0.8)); };
/** a repeatable random number 0–1 for an integer */
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** visible between a and b with soft edges */
export const vis = (f: number, a: number, b: number, fin = 8, fout = 8) => ramp(f, a, a + fin) * (1 - ramp(f, b - fout, b));
/** keyframes: [[frame, v1, v2, …], …] → the values at frame f (eased between neighbours) */
export const kf = (f: number, keys: number[][], ease: (t: number) => number = easeInOut): number[] => {
  if (f <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i][0]) { const t = ease((f - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[i].slice(1).map((v, k) => mix(keys[i - 1][k + 1], v, t)); }
  }
  return keys[keys.length - 1].slice(1);
};

const face = (w: number, f: string) => `@font-face { font-family: 'Pretendard'; font-weight: ${w}; src: url('${staticFile(`fonts/Pretendard-${f}.woff2`)}') format('woff2'); }`;
export const fontCss = [face(400, "Regular"), face(500, "Medium"), face(600, "SemiBold"), face(700, "Bold"), face(800, "ExtraBold")].join("\n");
/** type in the new graphics */
export const T = (size: number, weight = 700, colour: string = NAVY): React.CSSProperties => ({ fontFamily: KR, fontSize: size, fontWeight: weight, color: colour, letterSpacing: "-0.02em", lineHeight: 1.3, whiteSpace: "nowrap" });
