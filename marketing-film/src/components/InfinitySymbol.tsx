import { Pt } from "../utils/pathUtils";

/** The symbol of the last scene, drawn as a path (never the character ∞): x = a·cos t, y = b·sin 2t. */
export const INF = { cx: 540, cy: 700, a: 470, b: 215 };
export const infAt = (t: number): Pt => [INF.cx + INF.a * Math.cos(t), INF.cy + INF.b * Math.sin(2 * t)];
/** one loop as n points that start and end at its outer end and pass through the centre in the middle */
export const loop = (side: -1 | 1, n: number): Pt[] => Array.from({ length: n }, (_, i) => {
  const u = i / (n - 1), t = side < 0 ? (u < 0.5 ? Math.PI + u * Math.PI : Math.PI / 2 + (u - 0.5) * Math.PI) : (u < 0.5 ? 0 + u * Math.PI : -Math.PI / 2 + (u - 0.5) * Math.PI);
  return infAt(t);
});
