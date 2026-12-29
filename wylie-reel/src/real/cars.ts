import * as THREE from "three";
import { mergeBufferGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// 자동차: 앞뒤로 자른 단면을 이어 매끈한 차체를 만든다. 앞은 +x, 길이 약 4.7m.
type Key = [number, number][];
const ease = (keys: Key) => (x: number) => { if (x <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i], t = (x - a) / (b - a), s = t * t * (3 - 2 * t) * 0.5 + t * 0.5; return va + (vb - va) * s; } return keys[keys.length - 1][1]; };
/** 단면 함수 ring(x) = [z, y]의 반쪽 점 목록. 좌우를 이어 붙이고 양 끝을 막는다 */
const loft = (xs: number[], ring: (x: number) => [number, number][]) => {
  const rows = xs.map((x) => { const h = ring(x); return [...h.map(([z, y]) => [x, y, z]), ...(h[h.length - 1][0] ? h : h.slice(0, -1)).slice().reverse().map(([z, y]) => [x, y, -z])]; }), n = rows[0].length, pos = rows.flat(2), idx: number[] = [];
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  for (const [i, flip] of [[0, true], [rows.length - 1, false]] as [number, boolean][]) { const c = pos.length / 3; pos.push(xs[i], rows[i].reduce((s, p) => s + p[1], 0) / n, 0, ...rows[i].flat()); for (let j = 0; j < n; j++) { const q = c + 1 + j, r = c + 1 + ((j + 1) % n); idx.push(...(flip ? [c, q, r] : [c, r, q])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
};
const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const place = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { const c = g.clone(); c.deleteAttribute("uv"); c.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))); return c.index ? c.toNonIndexed() : c; };
const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 28), BALL = new THREE.SphereGeometry(1, 14, 10);
const merge = (l: THREE.BufferGeometry[]) => mergeBufferGeometries(l.map((g) => { const c = g.index ? g.toNonIndexed() : g; c.deleteAttribute("uv"); return c; }))!;
export type Parts = { paint: THREE.BufferGeometry; glass: THREE.BufferGeometry; dark: THREE.BufferGeometry; rubber: THREE.BufferGeometry; metal: THREE.BufferGeometry; head: THREE.BufferGeometry; tail: THREE.BufferGeometry; plate: THREE.BufferGeometry };

const wheels = (xs: number[], R: number, half: number) => {
  const rubber: THREE.BufferGeometry[] = [], metal: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [];
  for (const x of xs) for (const s of [-1, 1]) {
    const z = s * (half - 0.1); rubber.push(place(CYL, x, R, z, R, 0.21, R, Math.PI / 2)); dark.push(place(CYL, x, R + 0.02, s * (half - 0.09), R * 1.2, 0.19, R * 1.2, Math.PI / 2), place(CYL, x, R, z + s * 0.1, R * 0.72, 0.02, R * 0.72, Math.PI / 2));
    metal.push(place(new THREE.TorusGeometry(R * 0.7, R * 0.05, 6, 28), x, R, z + s * 0.108), place(CYL, x, R, z + s * 0.112, R * 0.14, 0.02, R * 0.14, Math.PI / 2)); for (let i = 0; i < 5; i++) for (const d of [-0.12, 0.12]) { const a = (i / 5) * 6.283 + d; metal.push(place(BOX, x + Math.cos(a) * R * 0.4, R + Math.sin(a) * R * 0.4, z + s * 0.11, R * 0.6, R * 0.085, 0.016, 0, 0, a)); }
  }
  return { rubber, metal, dark };
};

export const sedan = (suv = false): Parts => {
  const L = suv ? 2.3 : 2.38, half = suv ? 0.945 : 0.925, R = suv ? 0.365 : 0.335, belt = suv ? 1.08 : 0.94;
  const top = ease(suv ? [[-L, 0.98], [-2.1, 1.06], [0.9, belt], [1.3, 1.05], [2.0, 0.96], [L, 0.78]] : [[-L, 0.84], [-2.15, 0.99], [-1.5, 1.0], [0.9, belt], [1.25, 0.93], [2.05, 0.78], [L, 0.6]]);
  const low = ease([[-L, 0.46], [-L + 0.22, 0.27], [-1.8, 0.2], [1.8, 0.2], [L - 0.22, 0.22], [L, 0.36]]), wide = ease([[-L, half * 0.8], [-L + 0.16, half * 0.92], [-1.6, half], [1.5, half], [L - 0.3, half * 0.93], [L - 0.1, half * 0.82], [L, half * 0.7]]);
  const body = loft([-L, -L + 0.05, -L + 0.12, ...range(-L + 0.22, L - 0.3, 30), L - 0.2, L - 0.1, L - 0.04, L], (x) => { const w = wide(x), y0 = low(x), y1 = top(x), h = y1 - y0; return [[w * 0.86, y0], [w * 0.955, y0 + h * 0.1], [w * 0.985, y0 + h * 0.3], [w * 0.99, y0 + h * 0.5], [w, y0 + h * 0.66], [w * 0.985, y0 + h * 0.8], [w * 0.955, y0 + h * 0.92], [w * 0.88, y1], [w * 0.62, y1 + 0.025], [0, y1 + 0.045]]; });
  const roof = ease(suv ? [[-2.16, 1.08], [-1.98, 1.42], [-1.6, 1.63], [-0.6, 1.7], [0.1, 1.66], [0.45, 1.5], [1.15, belt]] : [[-1.98, 1.0], [-1.55, 1.2], [-0.95, 1.4], [-0.35, 1.47], [0.05, 1.45], [0.4, 1.32], [1.2, belt]]), a = suv ? -2.16 : -1.98, b = suv ? 1.15 : 1.2;
  const cabin = (grow: number, from: number, to: number, cut = 0) => loft(range(from, to, 20), (x) => { const y1 = roof(x) + grow, y0 = belt - 0.04, t = Math.max(0.02, y1 - y0), w = half * 0.9 + grow, lean = (suv ? 0.2 : 0.3) * t; const all: [number, number][] = [[w, y0], [w - lean * 0.45, y0 + t * 0.45], [w - lean * 0.85, y0 + t * 0.8], [w - lean - 0.04, y0 + t * 0.93], [w - lean - 0.13, y0 + t * 0.985], [(w - lean) * 0.5, y1 + 0.012], [0, y1 + 0.02]]; return all.slice(cut); });
  const wh = wheels([-1.38, 1.4], R, half), seam = (x: number, y: number, h: number, w = 0.012) => [-1, 1].map((s) => place(BOX, x, y + h / 2, s * half * 0.992, w, h, 0.012));
  const paint = [body, cabin(0.012, suv ? -1.9 : -1.12, suv ? 0.16 : 0.12, 3)], dark = [...wh.dark, ...seam(-0.35, 0.34, belt - 0.42), ...seam(0.78, 0.36, belt - 0.46), ...seam(-1.15, 0.6, belt - 0.68), ...[-1, 1].map((s) => place(BOX, 0, 0.26, s * half * 0.965, 2.0, 0.1, 0.05)), place(BOX, L - 0.02, 0.5, 0, 0.06, 0.13, half * 1.0), place(BOX, L - 0.035, 0.36, 0, 0.06, 0.07, half * 1.25), place(BOX, L - 0.15, 0.27, 0, 0.25, 0.1, half * 1.4), place(BOX, -L + 0.12, 0.33, 0, 0.2, 0.13, half * 1.4)];
  for (const s of [-1, 1]) { paint.push(place(BALL, 0.86, belt + 0.08, s * (half + 0.09), 0.09, 0.075, 0.1)); for (const [x, w] of suv ? [[-1.38, 0.07], [-0.36, 0.06]] : [[-0.4, 0.06]]) dark.push(place(BOX, x, (belt + roof(x)) / 2 - 0.02, s * (half * 0.9 - (suv ? 0.05 : 0.075)), w, (roof(x) - belt) * 0.9, 0.035, s * (suv ? -0.19 : -0.29))); }
  const metal = [...wh.metal, ...[-1, 1].flatMap((s) => [-0.62, 0.42].map((x) => place(BOX, x, belt - 0.13, s * half, 0.2, 0.025, 0.02))), ...[-1, 1].map((s) => place(BOX, -0.3, belt - 0.02, s * half * 0.945, 2.2, 0.018, 0.02))];
  return { paint: merge(paint), glass: merge([cabin(0, a, b)]), dark: merge(dark), rubber: merge(wh.rubber), metal: merge(metal), head: merge([-1, 1].map((s) => place(BALL, L - 0.25, suv ? 0.8 : 0.66, s * half * 0.66, 0.24, 0.075, 0.2, 0, s * -0.45))), tail: merge([...[-1, 1].flatMap((s) => [place(BOX, -L - 0.0, suv ? 0.92 : 0.78, s * half * 0.55, 0.05, 0.1, 0.36), place(BOX, -L + 0.1, suv ? 0.93 : 0.79, s * half * 0.86, 0.05, 0.12, 0.3, 0, s * 1.05)]), place(BOX, -L - 0.005, suv ? 0.92 : 0.78, 0, 0.04, 0.025, half)]), plate: merge([place(BOX, -L - 0.012, suv ? 0.72 : 0.6, 0, 0.03, 0.12, 0.5), place(BOX, L + 0.002, 0.4, 0, 0.02, 0.11, 0.5)]) };
};

/** 옆모습(x, y)을 폭 w로 밀어낸 덩어리. 모서리를 r만큼 둥글린다 */
const slab = (pts: [number, number][], w: number, r = 0.05) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: w - 2 * r, bevelEnabled: r > 0, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 3 }); g.translate(0, 0, -(w - 2 * r) / 2); return g; };
/** 두 점을 잇는 얇은 판 (옆에서 본 기울기를 따라 놓는다) */
const leaf = (a: [number, number], b: [number, number], w: number, t = 0.012, off = 0) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), k = Math.atan2(dy, dx); return place(BOX, (a[0] + b[0]) / 2 - Math.sin(k) * off, (a[1] + b[1]) / 2 + Math.cos(k) * off, 0, L, t, w, 0, 0, k); };
/** 1톤 탑차: 길에서 가장 흔한 흰 짐차. 앞은 +x, 길이 5.1m */
export const truck = (): Parts => {
  const F = wheels([1.62], 0.33, 0.84), B = wheels([-1.5], 0.29, 0.86), flat: [number, number][] = [[0.98, 0.5], [0.98, 1.97], [1.72, 1.99], [1.86, 1.93], [2.36, 1.22], [2.47, 1.1], [2.52, 0.86], [2.52, 0.42], [2.02, 0.42], [2.0, 0.55], [1.9, 0.7], [1.62, 0.76], [1.34, 0.7], [1.24, 0.55], [1.22, 0.5]];
  const x0 = -2.62, x1 = 0.88, y0 = 0.86, y1 = 2.72, hw = 0.92, paint = [slab(flat, 1.66, 0.045), place(BOX, (x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, hw * 2), slab([[0.98, 1.98], [1.02, 2.62], [1.18, 2.6], [1.66, 1.99]], 1.4, 0.04)];
  const glass = [leaf([1.87, 1.9], [2.35, 1.23], 1.46, 0.014, 0.012), ...[-1, 1].map((s) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape([[1.2, 1.27], [1.2, 1.84], [1.73, 1.87], [2.12, 1.32], [2.08, 1.27]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.012, bevelEnabled: false }); g.translate(0, 0, s * 0.834 - 0.006); return g; })];
  const metal: THREE.BufferGeometry[] = [...F.metal, ...B.metal], dark: THREE.BufferGeometry[] = [...F.dark, ...B.dark, place(BOX, -0.86, 0.68, 0, 3.4, 0.16, 0.8), place(BOX, 2.525, 0.96, 0, 0.02, 0.15, 1.16), place(BOX, 2.53, 0.56, 0, 0.05, 0.12, 1.3), place(BOX, 0.93, 1.3, 0, 0.12, 1.1, 1.3), leaf([1.8, 1.97], [1.9, 1.88], 1.5, 0.014, 0.012), leaf([2.33, 1.265], [2.4, 1.17], 1.5, 0.014, 0.012), place(BOX, 0.1, 0.62, 0.62, 0.7, 0.34, 0.4), place(CYL, -0.75, 0.6, -0.66, 0.2, 0.62, 0.2, 0, 0, Math.PI / 2)];
  for (const s of [-1, 1]) {
    // 문의 틈, 손잡이, 거울, 발판, 흙받이
    for (const [x, y, w, h] of [[1.14, 1.22, 0.012, 1.3], [1.14 + 0.5, 1.23, 1.0, 0.012]] as [number, number, number, number][]) dark.push(place(BOX, x, y, s * 0.831, w, h, 0.008)); dark.push(place(BOX, 1.3, 1.1, s * 0.838, 0.16, 0.04, 0.02), place(BOX, 2.2, 1.56, s * 0.98, 0.1, 0.34, 0.2), place(BOX, 2.16, 1.76, s * 0.9, 0.03, 0.03, 0.2), place(BOX, 2.16, 1.4, s * 0.9, 0.03, 0.03, 0.2), place(BOX, 1.62, 0.79, s * 0.8, 0.86, 0.04, 0.12), place(BOX, -1.96, 0.5, s * 0.72, 0.02, 0.44, 0.34));
    // 짐칸: 알루미늄 모서리와 세로 이음, 아래의 옆 보호대
    for (const y of [y0 + 0.035, y1 - 0.035]) metal.push(place(BOX, (x0 + x1) / 2, y, s * (hw + 0.004), x1 - x0 + 0.02, 0.075, 0.02)); for (const x of [x0 + 0.03, x1 - 0.03]) metal.push(place(BOX, x, (y0 + y1) / 2, s * (hw + 0.004), 0.065, y1 - y0, 0.02)); for (let i = 1; i < 6; i++) metal.push(place(BOX, x0 + ((x1 - x0) * i) / 6, (y0 + y1) / 2, s * (hw + 0.002), 0.03, y1 - y0 - 0.14, 0.012));
    for (const y of [0.46, 0.66]) metal.push(place(BOX, -0.3, y, s * 0.86, 1.5, 0.05, 0.03)); metal.push(place(BOX, x0 - 0.01, (y0 + y1) / 2, s * 0.26, 0.03, y1 - y0 - 0.1, 0.03), place(BOX, x0 - 0.008, (y0 + y1) / 2, s * (hw - 0.03), 0.02, y1 - y0, 0.06));
  }
  metal.push(place(BOX, x0 - 0.008, y1 - 0.035, 0, 0.02, 0.075, hw * 2), place(BOX, x0 - 0.008, y0 + 0.035, 0, 0.02, 0.075, hw * 2)); dark.push(place(BOX, x0 - 0.006, (y0 + y1) / 2, 0, 0.012, y1 - y0 - 0.14, 0.014), place(BOX, x0 + 0.02, 0.52, 0, 0.06, 0.12, 1.6)); for (const z of [-0.36, 0.3]) { const w = leaf([2.05, 1.62], [2.33, 1.26], 0.016, 0.014, 0.03); w.translate(0, 0, z); dark.push(w); }
  return { paint: merge(paint), glass: merge(glass), dark: merge(dark), rubber: merge([...F.rubber, ...B.rubber]), metal: merge(metal), head: merge([-1, 1].map((s) => place(BOX, 2.505, 0.93, s * 0.68, 0.06, 0.19, 0.24, 0, s * -0.12))), tail: merge([-1, 1].flatMap((s) => [place(BOX, x0 + 0.0, 0.7, s * 0.72, 0.05, 0.14, 0.34), place(BOX, 2.512, 0.76, s * 0.7, 0.03, 0.07, 0.2)])), plate: merge([place(BOX, 2.56, 0.56, 0, 0.02, 0.11, 0.5), place(BOX, x0 - 0.02, 0.62, 0, 0.02, 0.12, 0.34)]) };
};

/** 저상 시내버스 */
export const bus = (): Parts & { band: THREE.BufferGeometry } => {
  const L = 5.35, half = 1.24, wh = wheels([-2.7, 2.75], 0.47, half);
  const shell = (g: number, y0: number, y1: number, a = -L, b = L) => loft([a, a + 0.03, a + 0.12, ...range(a + 0.3, b - 0.5, 8), b - 0.3, b - 0.1, b], (x) => { const e = Math.min(1, (x - a) / 0.14, (b - x) / 0.35), w = half * (0.86 + 0.14 * Math.sqrt(Math.max(0, e))) + g; return [[w, y0], [w, y0 + (y1 - y0) * 0.5], [w, y1]]; });
  const roof = loft([-L, -L + 0.05, -L + 0.2, -3, 0, 3, L - 0.5, L - 0.15, L], (x) => { const e = Math.min(1, (x + L) / 0.2, (L - x) / 0.5), w = half * (0.86 + 0.14 * Math.sqrt(Math.max(0, e))); return [[w, 2.62], [w, 2.86], [w * 0.95, 3.0], [w * 0.8, 3.07], [0, 3.1]]; });
  const post: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) for (let i = 0; i <= 7; i++) post.push(place(BOX, -4.7 + i * 1.32, 1.85, s * (half + 0.004), 0.07, 1.55, 0.02));
  const door: THREE.BufferGeometry[] = []; for (const x of [4.35, 0.5]) for (const d of [-0.36, 0, 0.36]) door.push(place(BOX, x + d, 1.45, half + 0.016, 0.05, 2.15, 0.02));
  return { paint: merge([shell(0, 0.32, 1.1), roof, place(BOX, -1.2, 3.18, 0, 4, 0.22, 1.7)]), glass: merge([shell(-0.012, 1.08, 2.64), ...[4.35, 0.5].map((x) => place(BOX, x, 1.45, half + 0.006, 0.76, 2.1, 0.02))]), dark: merge([...wh.dark, ...post, ...door, place(BOX, 0, 0.3, 0, L * 1.9, 0.1, half * 1.8), ...[-1, 1].map((s) => place(BOX, L + 0.12, 2.3, s * 1.2, 0.14, 0.42, 0.2)), place(BOX, -L - 0.005, 0.95, 0, 0.02, 0.5, 1.7)]), rubber: merge(wh.rubber), metal: merge(wh.metal), head: merge([-1, 1].map((s) => place(BOX, L - 0.06, 0.72, s * 0.86, 0.12, 0.16, 0.36))), tail: merge([-1, 1].map((s) => place(BOX, -L + 0.0, 0.82, s * 1.0, 0.05, 0.5, 0.14))), plate: merge([place(BOX, -L - 0.01, 0.56, 0, 0.02, 0.14, 0.5)]), band: merge([place(BOX, L - 0.03, 2.74, 0, 0.06, 0.28, 1.7), place(BOX, 2.4, 2.45, half + 0.01, 1.3, 0.24, 0.02)]) };
};
