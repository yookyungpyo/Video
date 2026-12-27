import * as THREE from "three";

/** 벽 하나의 자리: 시작점 o, 벽을 따라가는 방향 t, 바깥쪽 n (모두 x, z) */
export type Wall = { o: [number, number]; t: [number, number]; n: [number, number]; l: number };
export const wall = (a: number[], b: number[]): Wall => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t: [number, number] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { o: [a[0], a[1]], t, n: [t[1], -t[0]], l }; };

/** 같은 재료의 면을 모아 한 번에 그린다. aQ: 벽돌과 창 무늬가 놓일 자리 */
class Bag {
  p: number[] = []; n: number[] = []; q: number[] = [];
  /** 네모 한 장. 점의 차례가 바깥쪽 n과 어긋나면 알아서 뒤집는다 */
  quad(v: number[][], n: number[], q: number[][]) { const [a, b, c] = v, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], s = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2];
    for (const i of s >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { this.p.push(...v[i]); this.n.push(...n); this.q.push(...q[i]); } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("aQ", new THREE.Float32BufferAttribute(this.q, 3)); return g; }
}
export const createBags = () => {
  const bags = new Map<THREE.Material, Bag>(), of = (m: THREE.Material) => { if (!bags.has(m)) bags.set(m, new Bag()); return bags.get(m)!; };
  const at = (w: Wall, u: number, y: number, d: number) => [w.o[0] + w.t[0] * u + w.n[0] * d, y, w.o[1] + w.t[1] * u + w.n[1] * d];
  const api = {
    /** 벽을 따라 u0~u1, 높이 y0~y1인 면. q를 주면 무늬의 자리를 따로 정한다 */
    face: (m: THREE.Material, w: Wall, u0: number, u1: number, y0: number, y1: number, d = 0, q = [u0, u1, y0, y1]) => of(m).quad([at(w, u0, y0, d), at(w, u1, y0, d), at(w, u1, y1, d), at(w, u0, y1, d)], [w.n[0], 0, w.n[1]], [[q[0], q[2], q[0]], [q[1], q[2], q[1]], [q[1], q[3], q[1]], [q[0], q[3], q[0]]]),
    /** 벽에 붙은 상자. d0~d1: 벽에서 튀어나온 거리 */
    box: (m: THREE.Material, w: Wall, u0: number, u1: number, y0: number, y1: number, d0: number, d1: number, lid = false) => {
      const b = of(m), A = (u: number, y: number, d: number) => at(w, u, y, d); api.face(m, w, u0, u1, y0, y1, d1);
      b.quad([A(u0, y0, d0), A(u0, y0, d1), A(u0, y1, d1), A(u0, y1, d0)], [-w.t[0], 0, -w.t[1]], [[d0, y0, d0], [d1, y0, d1], [d1, y1, d1], [d0, y1, d0]]); b.quad([A(u1, y0, d1), A(u1, y0, d0), A(u1, y1, d0), A(u1, y1, d1)], [w.t[0], 0, w.t[1]], [[d1, y0, d1], [d0, y0, d0], [d0, y1, d0], [d1, y1, d1]]);
      const top = [A(u0, y1, d1), A(u1, y1, d1), A(u1, y1, d0), A(u0, y1, d0)], low = [A(u0, y0, d0), A(u1, y0, d0), A(u1, y0, d1), A(u0, y0, d1)]; b.quad(top, [0, 1, 0], top); if (y0 > 0.3 || lid) b.quad(low, [0, -1, 0], low); if (lid) { const k: Wall = { o: [at(w, w.l, 0, 0)[0], at(w, w.l, 0, 0)[2]], t: [-w.t[0], -w.t[1]], n: [-w.n[0], -w.n[1]], l: w.l }; api.face(m, k, w.l - u1, w.l - u0, y0, y1, -d0); }
    },
    /** 바닥에 놓인 상자. 가운데 (x, z), 길이 l(방향 a), 폭 w */
    block: (m: THREE.Material, x: number, z: number, a: number, l: number, w: number, y0: number, y1: number) => { const t = [Math.cos(a), Math.sin(a)], o = [x - (t[0] * l) / 2, z - (t[1] * l) / 2]; api.box(m, wall(o, [o[0] + t[0] * l, o[1] + t[1] * l]), 0, l, y0, y1, -w / 2, w / 2, true); },
    /** 두 점을 잇는 띠(차선, 전깃줄). up: 세운 띠 */
    strip: (m: THREE.Material, a: number[], b: number[], w: number) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, x = ((b[2] - a[2]) / l) * w * 0.5, z = (-(b[0] - a[0]) / l) * w * 0.5, v = [[a[0] - x, a[1], a[2] - z], [b[0] - x, b[1], b[2] - z], [b[0] + x, b[1], b[2] + z], [a[0] + x, a[1], a[2] + z]]; of(m).quad(v, [0, 1, 0], v); },
    rope: (m: THREE.Material, a: number[], b: number[], r: number) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = (b[2] - a[2]) / l, sz = -(b[0] - a[0]) / l, c = [[sx, 0, sz], [0, 1, 0], [-sx, 0, -sz], [0, -1, 0]]; for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4], V = (e: number[], o: number[]) => [e[0] + o[0] * r, e[1] + o[1] * r, e[2] + o[2] * r], v = [V(a, q), V(b, q), V(b, p), V(a, p)]; of(m).quad(v, [(p[0] + q[0]) * 0.7, (p[1] + q[1]) * 0.7, (p[2] + q[2]) * 0.7], v); } },
    /** 구멍 뚫린 바닥 판 */
    slab: (m: THREE.Material, rings: number[][][], y: number, edge?: THREE.Material, base = 0) => {
      const [out, ...holes] = rings.map((r) => r.slice(0, -1).map(([x, z]) => new THREE.Vector2(x, z))), all = [out, ...holes].flat(), b = of(m); if (out.length < 3) return;
      for (const f of THREE.ShapeUtils.triangulateShape(out, holes)) { let [i, j, k] = f.map((i) => all[i]); if ((j.x - i.x) * (k.y - i.y) - (j.y - i.y) * (k.x - i.x) > 0) [j, k] = [k, j]; for (const v of [i, j, k]) { b.p.push(v.x, y, v.y); b.n.push(0, 1, 0); b.q.push(v.x, y, v.y); } }
      if (edge) rings.forEach((r) => { let s = 0; for (let i = 0; i < r.length - 1; i++) s += r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1]; const l = r === rings[0] ? s > 0 : s < 0; for (let i = 0; i < r.length - 1; i++) { const a = l ? r[i] : r[i + 1], c = l ? r[i + 1] : r[i]; if (Math.hypot(a[0] - c[0], a[1] - c[1]) < 0.02) continue; const w = wall(a, c); api.face(edge, w, 0, w.l, base, y); if (y - base > 0.05) { const v = [at(w, 0, y + 0.004, 0.001), at(w, w.l, y + 0.004, 0.001), at(w, w.l, y + 0.004, -0.16), at(w, 0, y + 0.004, -0.16)]; of(edge).quad(v, [0, 1, 0], v); } } });
    },
    raw: (m: THREE.Material, v: number[][], n: number[]) => of(m).quad(v, n, v),
    at,
    done: (g: THREE.Object3D, quiet: Set<THREE.Material> = new Set()) => { for (const [m, b] of bags) { const o = new THREE.Mesh(b.geo(), m); o.castShadow = !quiet.has(m); o.receiveShadow = true; g.add(o); } },
  };
  return api;
};
export type Bags = ReturnType<typeof createBags>;
