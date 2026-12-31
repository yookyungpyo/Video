import React from "react";
import { ART, ID, Mat, Stroke, bent, layerOf } from "../art/rig";
import { INK, LINE, WHITE } from "../config/tokens";
import { clamp, smooth } from "./motion";

/** Layers of a storyboard panel, posed by the bone matrices `M` (from solve()).
 *  `d` draws the lines on stroke by stroke (0 … 1), `erase` takes them away again; the white body under a figure
 *  comes with its lines, so whatever is behind it stays hidden. */
export type ArtProps = {
  panel: string; layers: string[]; M?: Mat[];
  d?: number; erase?: number; spread?: number; order?: "top" | "bottom" | "left" | "right";
  sw?: number; color?: string; fill?: boolean; fillColor?: string; opacity?: number;
  hide?: (s: Stroke) => boolean;
};
const rest = new Map<string, Mat[]>();
const restOf = (panel: string) => { let m = rest.get(panel); if (!m) { m = ART[panel].bones.map(() => ID); rest.set(panel, m); } return m; };
const ordered = new Map<string, Stroke[]>();
const inOrder = (panel: string, layer: string, order: string) => {
  const key = `${panel}|${layer}|${order}`;
  let v = ordered.get(key);
  if (!v) {
    const xs = (s: Stroke) => s.p.filter((_, i) => i % 2 === 0), ys = (s: Stroke) => s.p.filter((_, i) => i % 2 === 1);
    v = [...layerOf(panel, layer).strokes];
    if (order === "bottom") v.sort((a, b) => Math.max(...ys(b)) - Math.max(...ys(a)));
    if (order === "left") v.sort((a, b) => Math.min(...xs(a)) - Math.min(...xs(b)));
    if (order === "right") v.sort((a, b) => Math.max(...xs(b)) - Math.max(...xs(a)));
    ordered.set(key, v);
  }
  return v;
};

export const Art: React.FC<ArtProps> = ({ panel, layers, M, d = 1, erase = 0, spread = 0.34, order = "top", sw = LINE, color = INK, fill = true, fillColor = WHITE, opacity = 1, hide }) => {
  if (d <= 0 || erase >= 1 || opacity <= 0) return null;
  const mats = M ?? restOf(panel);
  const P = ART[panel];
  const body = smooth(clamp((d - 0.2) / 0.5)) * (1 - smooth(clamp((erase - 0.2) / 0.5)));
  return (
    <g opacity={opacity < 1 ? opacity : undefined}>
      {layers.map((name) => {
        const L = layerOf(panel, name);
        const list = inOrder(panel, name, order);
        const total = list.reduce((n, s) => n + s.len + 4, 0);
        let cum = 0;
        return (
          <g key={name}>
            {fill && body > 0.01 ? L.fills.map((f, i) => <path key={"f" + i} d={bent(f, mats, true)} fill={fillColor} opacity={body} />) : null}
            {L.solids?.length && body > 0.01 ? <path d={L.solids.map((f) => bent(f, mats, true)).join("")} fill={color} fillRule="evenodd" opacity={body} /> : null}
            <g fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
              {list.map((s, i) => {
                const start = (cum / total) * (1 - spread); cum += s.len + 4;
                if (hide?.(s)) return null;
                const on = d >= 1 ? 1 : smooth(clamp((d - start) / spread));
                const left = erase <= 0 ? 1 : 1 - smooth(clamp((erase - start) / spread));
                if (on <= 0.004 || left <= 0.004) return null;
                const w = sw * (s.w ? Math.min(2.3, s.w / P.sw) : 1);
                if (s.len < 0.7) {
                  const m = mats[typeof s.b === "number" ? s.b : s.b[0]];
                  return <circle key={i} cx={m[0] * s.p[0] + m[2] * s.p[1] + m[4]} cy={m[1] * s.p[0] + m[3] * s.p[1] + m[5]} r={(w / 2) * Math.min(on, left)} fill={color} stroke="none" />;
                }
                const path = bent(s, mats);
                if (on >= 0.999 && left >= 0.999) return <path key={i} d={path} strokeWidth={w} />;
                const from = left < 1 ? 1 - left : 0, to = left < 1 ? 1 : on;
                return <path key={i} d={path} strokeWidth={w} pathLength={1} strokeDasharray={`${to - from} 2`} strokeDashoffset={-from} />;
              })}
            </g>
          </g>
        );
      })}
    </g>
  );
};
