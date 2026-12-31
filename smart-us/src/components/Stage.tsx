import React from "react";
import { K } from "../config/timing";

/** Where a storyboard panel sits on the 1080 × 1920 canvas: panel pixel (x, y) → (ox + x·s, oy + y·s). */
export type Place = { s: number; ox: number; oy: number };
export const PLACE = {
  close: { s: K, ox: 0, oy: 640 },                           // 01: the face
  desk: { s: 2.9, ox: 120, oy: 495 },                        // 02
  think: { s: 2.6, ox: 163, oy: 700 },                       // 03 – 05: the bubble above, he below
  two: { s: 2.7, ox: 148, oy: 622 },                         // 06
  sky: { s: 2.6, ox: 163, oy: 614 },                         // 07
  alone: { s: 3.2, ox: 76, oy: 330 },                        // 08
  hands: { s: 2.6, ox: 163, oy: 640 },                       // 09
  throw: { s: 3.2, ox: 60, oy: 336 },                        // 10
} satisfies Record<string, Place>;
export const at = (p: Place, x: number, y: number): [number, number] => [p.ox + x * p.s, p.oy + y * p.s];
export const In: React.FC<{ p: Place; children: React.ReactNode }> = ({ p, children }) => <g transform={`translate(${p.ox} ${p.oy}) scale(${p.s})`}>{children}</g>;
/** zoom about a screen point */
export const zoom = (x: number, y: number, k: number, dx = 0, dy = 0) => `translate(${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)}) scale(${k.toFixed(4)}) translate(${-x} ${-y})`;
