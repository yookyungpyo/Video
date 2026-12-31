import React from "react";
import { BLACK, PAPER } from "../config/colors";
import { rnd } from "./motion";
import { tf } from "./Cut";

/** A thought bubble: a cloud of round bumps on an ellipse, with two small circles leading to whoever is thinking.
 *  Drawn here (not taken from the storyboard, where the panel edges cut the clouds): black bumps, then the same bumps
 *  a line's width smaller in paper white — so the outline has one thickness everywhere. What he imagines is drawn
 *  inside, cut to the cloud's shape. `k` pops it open from where the thought starts. */
type Cloud = { cx: number; cy: number; rx: number; ry: number; n: number; r: number; tail: [number, number, number][]; from: [number, number] };
export const CLOUD: Record<"idea" | "fail", Cloud> = {
  idea: { cx: 145, cy: 118, rx: 138, ry: 106, n: 10, r: 46, tail: [[47, 229, 11], [33, 256, 6]], from: [28, 270] },      // 03, 04: floats over him
  fail: { cx: 150, cy: 164, rx: 132, ry: 103, n: 10, r: 44, tail: [[251, 252, 9], [243, 274, 5]], from: [150, 258] },    // 05: sits on his head (drawn behind it)
};
export const INSIDE = { cx: 145, cy: 122, rx: 126, ry: 100 };
const LINE = 4.6;
const bumps = (c: Cloud) => Array.from({ length: c.n }, (_, i) => { const a = (i / c.n) * Math.PI * 2 + 0.33, r = c.r * (0.88 + 0.24 * rnd(i, 31)); return [c.cx + (c.rx - r) * Math.cos(a), c.cy + (c.ry - r) * Math.sin(a), r]; });

export const ThoughtBubble: React.FC<{ kind?: "idea" | "fail"; k?: number; children?: React.ReactNode }> = ({ kind = "idea", k = 1, children }) => {
  if (k <= 0.01) return null;
  const c = CLOUD[kind], b = bumps(c), id = "cloud-" + kind;
  const shape = (grow: number) => <>{b.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r + grow} />)}<ellipse cx={c.cx} cy={c.cy} rx={c.rx - c.r * 0.7 + grow} ry={c.ry - c.r * 0.7 + grow} /></>;
  return (
    <g transform={tf(c.from[0], c.from[1], 0, k)}>
      <g fill={BLACK}>{shape(LINE)}</g>
      <g fill={PAPER}>{shape(0)}</g>
      {c.tail.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={PAPER} stroke={BLACK} strokeWidth={LINE} />)}
      <defs><clipPath id={id}>{shape(0)}</clipPath></defs>
      <g clipPath={`url(#${id})`}>{children}</g>
    </g>
  );
};
