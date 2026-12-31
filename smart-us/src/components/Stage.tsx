import React from "react";
import { K } from "../config/timing";

/** Where a storyboard panel sits on the 1080 × 1920 canvas: panel pixel (x, y) → (ox + x·s, oy + y·s). */
export type Place = { s: number; ox: number; oy: number };
export const PLACE = {
  close: { s: 3.85, ox: -18, oy: 640 },                      // 01: the face — cut left, right and below: larger than the frame
  desk: { s: 2.9, ox: 120, oy: 495 },                        // 02 (only the desk line reaches the panel edges; it is drawn on to the frame)
  man34: { s: 3.0, ox: -10, oy: 450 },                       // 03, 04: he is cut on the left and below → bottom left corner of the frame
  bubble: { s: 2.3, ox: 372, oy: 662 },                      // 03, 04: his thought, above and to the right of him
  fail: { s: 2.9, ox: -6, oy: 535 },                         // 05: the bubble sits on his head; he is cut on the left and below
  two: { s: 2.6, ox: 334, oy: 631 },                         // 06: the second one is cut on the right → right edge of the frame
  sky: { s: 2.6, ox: 335, oy: 660 },                         // 07: the same; our man is cut below
  alone: { s: K, ox: 0, oy: -122 },                          // 08: the stacks are cut left and right → full width
  throw: { s: K, ox: 0, oy: 77 },                            // 10: cut below and at both ends of the ground line → full width, bottom edge
} satisfies Record<string, Place>;
export const at = (p: Place, x: number, y: number): [number, number] => [p.ox + x * p.s, p.oy + y * p.s];
export const In: React.FC<{ p: Place; children: React.ReactNode }> = ({ p, children }) => <g transform={`translate(${p.ox} ${p.oy}) scale(${p.s})`}>{children}</g>;
/** zoom about a screen point */
export const zoom = (x: number, y: number, k: number, dx = 0, dy = 0) => `translate(${(x + dx).toFixed(2)} ${(y + dy).toFixed(2)}) scale(${k.toFixed(4)}) translate(${-x} ${-y})`;
