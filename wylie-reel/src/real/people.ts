import * as THREE from "three";
import { edgeTable, triTable } from "three/examples/jsm/objects/MarchingCubes.js";
import { random } from "./surface";

// 사람: 둥근 덩어리들을 부드럽게 이어 붙인 몸(거리 함수)을 옷, 바지, 피부, 머리카락, 신발로 나눠 그물로 만든다. 키 약 1.73m.
type P3 = [number, number, number];
type Prim = { a: P3; b: P3; ra: number; rb: number; s?: P3 }; // a에서 b로 굵기가 변하는 둥근 막대. s는 눌러 납작하게
type Shape = { add: Prim[]; k: number; cut?: (x: number, y: number, z: number) => number; box: [P3, P3] };
const seg = ({ a, b, ra, rb, s = [1, 1, 1] }: Prim, x: number, y: number, z: number) => {
  const px = (x - a[0]) / s[0], py = (y - a[1]) / s[1], pz = (z - a[2]) / s[2], bx = (b[0] - a[0]) / s[0], by = (b[1] - a[1]) / s[1], bz = (b[2] - a[2]) / s[2], L = bx * bx + by * by + bz * bz, t = L ? Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / L)) : 0;
  return (Math.hypot(px - bx * t, py - by * t, pz - bz * t) - ra - (rb - ra) * t) * Math.min(s[0], s[1], s[2]);
};
const field = (q: Shape) => (x: number, y: number, z: number) => {
  let d = 9; for (const p of q.add) { const e = seg(p, x, y, z), h = Math.max(0, q.k - Math.abs(d - e)) / q.k; d = Math.min(d, e) - h * h * q.k * 0.25; }
  return q.cut ? Math.max(d, q.cut(x, y, z)) : d;
};
const BIT = [1, 2, 8, 4, 16, 32, 128, 64], CORNER = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], EDGE = [[0, 1], [1, 3], [2, 3], [0, 2], [4, 5], [5, 7], [6, 7], [4, 6], [0, 4], [1, 5], [3, 7], [2, 6]];
/** 거리 함수를 그물로 (마칭 큐브) */
const mesh = (q: Shape, h: number) => {
  const f = field(q), [lo, hi] = q.box, n = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1), val = new Float32Array(n[0] * n[1] * n[2]), at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) val[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const pos: number[] = [], idx: number[] = [], seen = new Map<number, number>();
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const v = CORNER.map(([a, b, c]) => val[at(i + a, j + b, k + c)]); let bits = 0; v.forEach((e, c) => { if (e < 0) bits |= BIT[c]; }); const edges = (edgeTable as any)[bits]; if (!edges) continue;
    const ids = EDGE.map(([p, r], e) => { if (!(edges & (1 << e))) return -1; const A = CORNER[p], B = CORNER[r], ga = at(i + A[0], j + A[1], k + A[2]), gb = at(i + B[0], j + B[1], k + B[2]), key = Math.min(ga, gb) * 3 + (A[0] !== B[0] ? 0 : A[1] !== B[1] ? 1 : 2); let id = seen.get(key);
      if (id === undefined) { const t = v[p] / (v[p] - v[r]); id = pos.length / 3; pos.push(lo[0] + (i + A[0] + (B[0] - A[0]) * t) * h, lo[1] + (j + A[1] + (B[1] - A[1]) * t) * h, lo[2] + (k + A[2] + (B[2] - A[2]) * t) * h); seen.set(key, id); } return id; });
    for (let t = bits * 16; (triTable as any)[t] !== -1; t += 3) idx.push(ids[(triTable as any)[t]], ids[(triTable as any)[t + 2]], ids[(triTable as any)[t + 1]]);
  }
  const g = new THREE.BufferGeometry(), nor = new Float32Array(pos.length), e = 0.004;
  for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; nor[i] = a / l; nor[i + 1] = b / l; nor[i + 2] = c / l; }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
};
const bounds = (l: Prim[], pad = 0.05): [P3, P3] => { const lo: P3 = [9, 9, 9], hi: P3 = [-9, -9, -9]; for (const p of l) for (const [c, r] of [[p.a, p.ra], [p.b, p.rb]] as [P3, number][]) for (let i = 0; i < 3; i++) { const R = r * (p.s?.[i] ?? 1) + pad; lo[i] = Math.min(lo[i], c[i] - R); hi[i] = Math.max(hi[i], c[i] + R); } return [lo, hi]; };
const shape = (add: Prim[], k: number, cut?: Shape["cut"]): Shape => ({ add, k, cut, box: bounds(add) });

export type Pose = "stand" | "walk" | "walk2" | "sit" | "talk" | "still";
/** 관절 위치: 엉덩이 높이 y, [무릎, 발목], [팔꿈치, 손목] (왼쪽, 오른쪽) */
const POSES: Record<Pose, { y: number; lean: number; legs: [P3, P3][]; arms: [P3, P3][] | null }> = {
  stand: { y: 0.93, lean: 0, legs: [[[0.1, 0.5, 0.02], [0.115, 0.08, -0.02]], [[-0.1, 0.5, 0.03], [-0.14, 0.08, 0.02]]], arms: [[[0.255, 1.15, -0.03], [0.265, 0.9, 0.05]], [[-0.255, 1.15, -0.03], [-0.265, 0.9, 0.05]]] },
  walk: { y: 0.91, lean: 0.03, legs: [[[0.09, 0.52, 0.17], [0.09, 0.1, 0.26]], [[-0.09, 0.49, 0.0], [-0.09, 0.17, -0.31]]], arms: [[[0.25, 1.15, -0.13], [0.24, 0.93, -0.12]], [[-0.25, 1.15, 0.06], [-0.22, 0.97, 0.21]]] },
  walk2: { y: 0.91, lean: 0.03, legs: [[[0.09, 0.49, 0.0], [0.09, 0.17, -0.31]], [[-0.09, 0.52, 0.17], [-0.09, 0.1, 0.26]]], arms: [[[0.25, 1.15, 0.06], [0.22, 0.97, 0.21]], [[-0.25, 1.15, -0.13], [-0.24, 0.93, -0.12]]] },
  sit: { y: 0.55, lean: 0.03, legs: [[[0.12, 0.54, 0.42], [0.12, 0.08, 0.46]], [[-0.12, 0.54, 0.42], [-0.13, 0.08, 0.42]]], arms: [[[0.25, 0.78, 0.02], [0.15, 0.68, 0.25]], [[-0.25, 0.78, 0.02], [-0.15, 0.68, 0.25]]] },
  talk: { y: 0.93, lean: 0, legs: [[[0.1, 0.5, 0.02], [0.11, 0.08, -0.03]], [[-0.1, 0.5, 0.04], [-0.15, 0.08, 0.04]]], arms: [[[0.26, 1.16, 0.0], [0.2, 1.14, 0.25]], [[-0.255, 1.15, -0.03], [-0.265, 0.9, 0.05]]] },
  still: { y: 0.93, lean: 0, legs: [[[0.1, 0.5, 0.02], [0.115, 0.08, -0.03]], [[-0.1, 0.5, 0.03], [-0.135, 0.08, 0.03]]], arms: null },
};
export type Figure = Record<"top" | "inner" | "pants" | "skin" | "hair" | "shoes" | "dark" | "lip", THREE.BufferGeometry>;
const hand = (w: P3, e: P3): Prim[] => { const d = w.map((v, i) => v - e[i]), l = Math.hypot(d[0], d[1], d[2]), u = d.map((v) => v / l) as P3, p = (t: number): P3 => [w[0] + u[0] * t, w[1] + u[1] * t, w[2] + u[2] * t]; return [{ a: p(-0.01), b: p(0.055), ra: 0.028, rb: 0.036, s: [0.8, 1, 1] }, { a: p(0.07), b: p(0.13), ra: 0.031, rb: 0.022, s: [0.75, 1, 1] }, { a: p(0.03), b: [p(0.085)[0], p(0.085)[1], p(0.085)[2] + 0.035], ra: 0.014, rb: 0.012 }]; };
const cache = new Map<string, Figure>();
export const figure = (pose: Pose, long: boolean, coat: boolean, h: number): Figure => {
  const key = [pose, long, coat, h].join(); const old = cache.get(key); if (old) return old;
  const P = POSES[pose], y = P.y, z = (t: number) => P.lean * t, up = y + 0.5; // up: 어깨 높이
  const torso = (g: number): Prim[] => [{ a: [0, y + 0.02, 0], b: [0, y + 0.18, z(0.3)], ra: 0.15 + g, rb: 0.143 + g, s: [1, 1, 0.68] }, { a: [0, y + 0.18, z(0.3)], b: [0, y + 0.38, z(0.8)], ra: 0.143 + g, rb: 0.17 + g, s: [1, 1, 0.68] }, { a: [-0.13, up - 0.03, z(1)], b: [0.13, up - 0.03, z(1)], ra: 0.062 + g, rb: 0.062 + g }, { a: [0, up - 0.02, z(1)], b: [0, up + 0.04, z(1)], ra: 0.075 + g, rb: 0.052 + g }];
  const sleeve = (P.arms ?? []).flatMap(([e, w], i): Prim[] => { const s: P3 = [i ? -0.175 : 0.175, up - 0.035, z(1)]; return [{ a: s, b: e, ra: 0.06, rb: 0.049 }, { a: e, b: w, ra: 0.048, rb: 0.037 }]; });
  const hemY = y - (coat && pose !== "sit" ? 0.17 : 0.06); // 옷자락 끝은 평평하게 자른다
  const hem: Prim[] = coat ? [{ a: [0, hemY + 0.02, 0.006], b: [0, y + 0.12, 0], ra: 0.18, rb: 0.157, s: [1, 1, 0.74] }] : [{ a: [0, hemY + 0.03, 0.005], b: [0, y + 0.1, 0], ra: 0.166, rb: 0.156, s: [1, 1, 0.74] }];
  const vee = (x: number, yy: number, zz: number) => Math.max(hemY - yy, coat && zz > 0.02 ? 0.012 + (yy - (up - 0.27)) * 0.27 - Math.abs(x) : -1); // 여민 겉옷 앞섶의 V자
  const hx = z(1.15), head: P3 = [0, up + 0.17, hx + 0.012];
  const legs = P.legs.flatMap(([k, a], i): Prim[] => { const s = i ? -1 : 1; return [{ a: [s * 0.085, y - 0.03, 0], b: k, ra: 0.092, rb: 0.066 }, { a: k, b: [a[0], a[1] - 0.01, a[2]], ra: 0.064, rb: 0.052 }]; });
  const pants: Prim[] = [{ a: [-0.055, y + 0.02, 0], b: [0.055, y + 0.02, 0], ra: 0.118, rb: 0.118, s: [1, 0.95, 0.86] }, ...legs];
  const skin: Prim[] = [{ a: [0, up - 0.0, z(1)], b: [0, up + 0.1, hx + 0.005], ra: 0.052, rb: 0.05 }, { a: [0, head[1] + 0.025, head[2] - 0.012], b: [0, head[1] + 0.02, head[2] - 0.01], ra: 0.088, rb: 0.088, s: [0.86, 1.08, 1.03] }, { a: [0, head[1] - 0.03, head[2] + 0.018], b: [0, head[1] - 0.075, head[2] + 0.035], ra: 0.062, rb: 0.036, s: [0.95, 1, 0.95] },
    { a: [0, head[1] + 0.012, head[2] + 0.083], b: [0, head[1] - 0.018, head[2] + 0.096], ra: 0.009, rb: 0.0125 }, ...[-1, 1].map((s): Prim => ({ a: [s * 0.077, head[1] + 0.012, head[2] - 0.01], b: [s * 0.079, head[1] - 0.022, head[2] - 0.004], ra: 0.018, rb: 0.011, s: [0.55, 1, 0.8] }))];
  const face = (x: number, yy: number, zz: number) => { // 앞머리 선과 뒷머리 끝을 부드럽게 잇는다
    const d = zz - head[2], t = Math.min(1, Math.max(0, (d + 0.012) / 0.05)), line = head[1] + 0.066 - Math.abs(x) * 0.42, end = long ? up - 0.03 : head[1] - 0.062; return end + (line - end) * t * t * (3 - 2 * t) - yy; };
  const hair: Prim[] = [{ a: [0, head[1] + 0.034, head[2] - 0.022], b: [0, head[1] + 0.03, head[2] - 0.02], ra: 0.1, rb: 0.1, s: [0.88, 1.07, 1.03] }, ...(long ? [{ a: [0, head[1] - 0.0, head[2] - 0.045], b: [0, head[1] - 0.13, head[2] - 0.05], ra: 0.083, rb: 0.07, s: [1, 1, 0.72] } as Prim] : [{ a: [-0.03, head[1] + 0.1, head[2] + 0.045], b: [0.045, head[1] + 0.09, head[2] + 0.055], ra: 0.03, rb: 0.028 } as Prim])];
  const shoes = P.legs.flatMap(([, a]): Prim[] => [{ a: [a[0], a[1] - 0.035, a[2] - 0.02], b: [a[0] * 1.08, a[1] - 0.045, a[2] + 0.15], ra: 0.044, rb: 0.036, s: [0.98, 0.95, 1] }]), sole = Math.min(...P.legs.map(([, a]) => a[1])) - 0.08;
  const dot = (l: [number, number, number, number, number, number][]) => { const gs = l.map(([x, yy, zz, a, b, c]) => { const g = new THREE.SphereGeometry(1, 8, 6); g.scale(a, b, c); g.translate(head[0] + x, head[1] + yy, head[2] + zz); return g.toNonIndexed(); }); const g = new THREE.BufferGeometry(); for (const n of ["position", "normal"]) g.setAttribute(n, new THREE.Float32BufferAttribute(gs.flatMap((q) => Array.from(q.attributes[n].array)), 3)); return g; };
  const arms = P.arms ?? [], fine = Math.min(h, 0.014);
  const out: Figure = {
    top: mesh(shape([...torso(coat ? 0.012 : 0.004), ...hem, ...sleeve], 0.055, vee), h), inner: mesh(shape(torso(-0.004), 0.05), h * 1.2), pants: mesh(shape(pants, 0.035), h),
    skin: mesh(shape([...skin, ...arms.flatMap(([e, w]) => hand(w, e))], 0.022), fine), hair: mesh(shape(hair, 0.03, face), fine), shoes: mesh(shape(shoes, 0.03, (_x, yy) => sole - yy), Math.min(h, 0.016)),
    dark: dot([...[-1, 1].flatMap((s): [number, number, number, number, number, number][] => [[s * 0.031, 0.014, 0.0735, 0.0105, 0.0055, 0.006], [s * 0.033, 0.036, 0.0745, 0.0165, 0.0035, 0.006]])]), lip: dot([[0, -0.046, 0.0835, 0.02, 0.0045, 0.006]]),
  };
  cache.set(key, out); return out;
};
/** 어깨에서 돌아가는 팔. 어깨가 원점이고 아래로 늘어져 있다. 손끝까지 약 0.62m */
export const armOf = (h: number, side: number) => {
  const e: P3 = [side * 0.012, -0.27, -0.012], w: P3 = [side * 0.004, -0.5, 0.03];
  return { sleeve: mesh(shape([{ a: [0, 0, 0], b: e, ra: 0.063, rb: 0.049 }, { a: e, b: [w[0], w[1] + 0.03, w[2]], ra: 0.048, rb: 0.038 }], 0.03), h), hand: mesh(shape(hand(w, e), 0.02), Math.min(h, 0.012)) };
};
export const CLOTHES = { top: ["#2c3549", "#e4e2dc", "#6f7680", "#8d7a62", "#3c4a3f", "#a7b2bd", "#4a3a3a", "#c9bda8"], pants: ["#2f3a4f", "#23252b", "#8a7c66", "#3f4247", "#4d5a70"], hair: ["#17130f", "#241a13", "#0f0d0c"], skin: ["#d9a987", "#e3b797", "#cc9a78"], shoes: ["#e9e7e2", "#1e1d1f", "#5b3a26"] };
export const pick = (l: string[], r: () => number) => l[Math.floor(r() * l.length)];
export { random };
