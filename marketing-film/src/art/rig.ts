import raw from "./art.json";

/** The storyboard as layered, skinned vector art (written by scripts/trace_storyboard.py).
 *  A panel has layers (back to front); a layer has strokes and white bodies; every point follows one or two bones. */
export type Skinned = { p: number[]; b: number | number[]; c?: number[]; k?: number[] };
export type Stroke = Skinned & { len: number; w?: number };
export type Layer = { n: string; strokes: Stroke[]; fills: Skinned[]; solids?: Skinned[] };
export type Bone = { n: string; p: number; x: number; y: number };
export type Panel = { w: number; h: number; sw: number; bones: Bone[]; layers: Layer[] };
export const ART = raw as unknown as Record<string, Panel>;

/** 2-D affine: x' = a·x + c·y + e, y' = b·x + d·y + f */
export type Mat = [number, number, number, number, number, number];
export const ID: Mat = [1, 0, 0, 1, 0, 0];
export const mul = (m: Mat, n: Mat): Mat => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
export const apply = (m: Mat, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const RAD = Math.PI / 180;
/** rotate by `deg` and scale about (px, py), then move by (x, y) */
export const trs = (px: number, py: number, deg = 0, sx = 1, sy = 1, x = 0, y = 0): Mat => {
  const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD);
  const a = c * sx, b = s * sx, cc = -s * sy, d = c * sy;
  return [a, b, cc, d, px - a * px - cc * py + x, py - b * px - d * py + y];
};

/** what one bone does, relative to its parent: turn (degrees, clockwise on screen), move, stretch — about its pivot */
export type Local = { r?: number; x?: number; y?: number; sx?: number; sy?: number; world?: Mat };   // `world`: the bone ignores its parent (a planted foot)
export type Pose = Record<string, Local>;
/** an arm or leg that has to reach a point: `up` and `low` are turned so that `tip` (rest position of the hand) lands on `to`.
 *  Both keep their length, the joint bends the way it is drawn. */
export type Reach = { up: string; low: string; tip: [number, number]; to: [number, number] };

const index = new Map<string, Map<string, number>>();
export const boneId = (panel: string, name: string) => {
  let m = index.get(panel);
  if (!m) { m = new Map(ART[panel].bones.map((b, i) => [b.n, i])); index.set(panel, m); }
  const i = m.get(name);
  if (i === undefined) throw new Error(`no bone ${name} in ${panel}`);
  return i;
};

/** world matrix of every bone of a panel for a pose */
export const solve = (panel: string, pose: Pose = {}, reach: Reach[] = []): Mat[] => {
  const B = ART[panel].bones;
  const out: Mat[] = new Array(B.length);
  const ups = new Map(reach.map((r) => [boneId(panel, r.up), r]));
  const lows = new Map<number, Mat>();
  B.forEach((b, i) => {
    const parent = b.p < 0 ? ID : out[b.p];
    const fixed = lows.get(i);
    if (fixed) { out[i] = fixed; return; }
    if (pose[b.n]?.world) { out[i] = pose[b.n].world!; return; }
    const r = ups.get(i);
    if (r) {
      const li = boneId(panel, r.low), E = B[li];
      const [sx, sy] = apply(parent, b.x, b.y);
      const l1 = Math.hypot(E.x - b.x, E.y - b.y), l2 = Math.hypot(r.tip[0] - E.x, r.tip[1] - E.y);
      const a1 = Math.atan2(E.y - b.y, E.x - b.x), a2 = Math.atan2(r.tip[1] - E.y, r.tip[0] - E.x);
      const bend = Math.sign((E.x - b.x) * (r.tip[1] - E.y) - (E.y - b.y) * (r.tip[0] - E.x)) || 1;
      const dx = r.to[0] - sx, dy = r.to[1] - sy;
      const dist = Math.min(l1 + l2 - 0.01, Math.max(Math.abs(l1 - l2) + 0.01, Math.hypot(dx, dy)));
      const t1 = Math.atan2(dy, dx) - bend * Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))));
      const ex = sx + l1 * Math.cos(t1), ey = sy + l1 * Math.sin(t1);
      const tx = sx + (dist / Math.max(1e-6, Math.hypot(dx, dy))) * dx, ty = sy + (dist / Math.max(1e-6, Math.hypot(dx, dy))) * dy;
      const t2 = Math.atan2(ty - ey, tx - ex);
      out[i] = trs(b.x, b.y, (t1 - a1) / RAD, 1, 1, sx - b.x, sy - b.y);
      lows.set(li, trs(E.x, E.y, (t2 - a2) / RAD, 1, 1, ex - E.x, ey - E.y));
      return;
    }
    const l = pose[b.n];
    out[i] = l?.world ?? (l ? mul(parent, trs(b.x, b.y, l.r ?? 0, l.sx ?? 1, l.sy ?? 1, l.x ?? 0, l.y ?? 0)) : parent);
  });
  return out;
};

/** the points of a stroke or body under a pose, as an SVG path */
export const bent = (s: Skinned, M: Mat[], close = false): string => {
  const p = s.p, n = p.length / 2;
  let d = "";
  if (typeof s.b === "number") {
    const m = M[s.b];
    for (let i = 0; i < n; i++) {
      const x = p[2 * i], y = p[2 * i + 1];
      d += (i ? "L" : "M") + (m[0] * x + m[2] * y + m[4]).toFixed(2) + " " + (m[1] * x + m[3] * y + m[5]).toFixed(2);
    }
  } else {
    const b = s.b, c = s.c!, k = s.k!;
    for (let i = 0; i < n; i++) {
      const x = p[2 * i], y = p[2 * i + 1], m = M[b[i]], q = M[c[i]], w = k[i];
      const X = w * (m[0] * x + m[2] * y + m[4]) + (1 - w) * (q[0] * x + q[2] * y + q[4]);
      const Y = w * (m[1] * x + m[3] * y + m[5]) + (1 - w) * (q[1] * x + q[3] * y + q[5]);
      d += (i ? "L" : "M") + X.toFixed(2) + " " + Y.toFixed(2);
    }
  }
  return close ? d + "Z" : d;
};
export const layerOf = (panel: string, name: string) => {
  const l = ART[panel].layers.find((q) => q.n === name);
  if (!l) throw new Error(`no layer ${name} in ${panel}`);
  return l;
};
