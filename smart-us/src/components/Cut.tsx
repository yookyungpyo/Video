import React from "react";
import raw from "../art/art.json";
import { BLACK, BLUE, PAPER as WHITE } from "../config/colors";

/** The storyboard's art as paper cut-outs. Every layer of a panel (scripts/layers.py) is three shapes — a white body,
 *  its blue, its black — in the panel's own coordinates. Layers are rigid: they are moved, turned and scaled, never bent. */
type Layer = { n: string; k: string; b: string; w?: string; s?: string; box: number[] };
const ART = raw as unknown as Record<string, { w: number; h: number; layers: Layer[]; rows?: number[][] }>;
export const rowsOf = (panel: string) => ART[panel].rows ?? [];
const EMPTY: Layer = { n: "", k: "", b: "", box: [0, 0, 0, 0] };
/** a layer of a panel (an empty one if the drawing had no such piece) */
export const layer = (panel: string, name: string): Layer => ART[panel].layers.find((x) => x.n === name) ?? EMPTY;
export const boxOf = (panel: string, name: string) => { const b = layer(panel, name).box; return { x0: b[0], y0: b[1], x1: b[2], y1: b[3], cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, w: b[2] - b[0], h: b[3] - b[1] }; };
export const Cut: React.FC<{ panel: string; name: string; body?: boolean; blue?: boolean; black?: boolean; bodyColor?: string; transform?: string }> = ({ panel, name, body = true, blue = true, black = true, bodyColor = WHITE, transform }) => {
  const l = layer(panel, name);
  return (
    <g transform={transform}>
      {body && l.w ? <path d={l.w} fill={bodyColor} /> : null}
      {blue && l.b ? <path d={l.b} fill={BLUE} fillRule="evenodd" /> : null}
      {black && l.k ? <path d={l.k} fill={BLACK} fillRule="evenodd" /> : null}
    </g>
  );
};
/** the shape of a screen or a lens (a clip path for what is shown in it) */
export const ScreenClip: React.FC<{ id: string; panel: string; name: string }> = ({ id, panel, name }) => <defs><clipPath id={id}><path d={layer(panel, name).s ?? ""} /></clipPath></defs>;
/** several layers of one panel, back to front */
export const Cuts: React.FC<{ panel: string; names: string[] }> = ({ panel, names }) => <>{names.map((n) => <Cut key={n} panel={panel} name={n} />)}</>;
/** turn / scale about a point, then move: the transform of a cut-out part (angles in degrees) */
export const tf = (px: number, py: number, deg = 0, sx = 1, sy = sx, dx = 0, dy = 0) => `translate(${(px + dx).toFixed(2)} ${(py + dy).toFixed(2)}) rotate(${deg.toFixed(2)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(${-px} ${-py})`;
/** a panel placed on the canvas: panel pixel (0, 0) at (x, y), one panel pixel = s canvas pixels */
export const Panel: React.FC<{ x: number; y: number; s: number; children: React.ReactNode }> = ({ x, y, s, children }) => <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${s.toFixed(4)})`}>{children}</g>;
