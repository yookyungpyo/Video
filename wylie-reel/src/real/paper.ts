import * as THREE from "three";
import { random, surface } from "./surface";

// 진짜로 접는 종이비행기. A4 비율의 종이 한 장을 접는 선대로 잘게 나눠 두고, 접힌 정도(fold)에 따라 자리를 계산한다.
// 종이 좌표: x 폭(-0.5~0.5), y 길이(0 꼬리 ~ L 코). 물체 좌표: 코가 +z, 위가 +y, 바닥에 닿는 용골이 y=0

const L = Math.SQRT2, PHI_B = Math.PI / 8, PHI_W = Math.atan(0.1), K = 1.8 / L, EPS = 0.0022;
type P2 = [number, number];
/** 조각 하나: 종이 위의 자리 셋과, 어느 접기에서 움직이는지 */
type Tri = { u: P2[]; p: P2[]; a: boolean; b: boolean; w: boolean };
const side = (phi: number | null) => (p: P2) => (phi === null ? p[0] + p[1] - L : p[0] - (L - p[1]) * Math.tan(phi)); // 접는 선에서 얼마나 바깥인지
const flip = (p: P2, phi: number): P2 => { const d = [Math.sin(phi), -Math.cos(phi)], v = [p[0], p[1] - L], k = v[0] * d[0] + v[1] * d[1]; return [2 * k * d[0] - v[0], L + 2 * k * d[1] - v[1]]; };
const mix2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** 접는 선으로 조각을 자른다. 자른 자리는 자국 그림에 쓴다 */
const cut = (list: Tri[], at: (p: P2) => number, marks: [P2, P2][]) => {
  const out: Tri[] = [];
  for (const t of list) {
    const d = t.p.map(at), inn: [P2, P2][] = [], ext: [P2, P2][] = [], seam: P2[] = [];
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (d[i] <= 1e-7) inn.push([t.u[i], t.p[i]]); if (d[i] >= -1e-7) ext.push([t.u[i], t.p[i]]); if ((d[i] > 1e-7 && d[j] < -1e-7) || (d[i] < -1e-7 && d[j] > 1e-7)) { const s = d[i] / (d[i] - d[j]), u = mix2(t.u[i], t.u[j], s), p = mix2(t.p[i], t.p[j], s); inn.push([u, p]); ext.push([u, p]); seam.push(u); } else if (Math.abs(d[i]) <= 1e-7) seam.push(t.u[i]); }
    if (seam.length === 2) marks.push([seam[0], seam[1]]);
    for (const poly of [inn, ext]) for (let i = 1; i < poly.length - 1; i++) { const q = [poly[0], poly[i], poly[i + 1]], A = (q[1][1][0] - q[0][1][0]) * (q[2][1][1] - q[0][1][1]) - (q[2][1][0] - q[0][1][0]) * (q[1][1][1] - q[0][1][1]); if (Math.abs(A) > 1e-9) out.push({ ...t, u: q.map((v) => v[0]), p: q.map((v) => v[1]) }); }
  }
  return out;
};
const mid = (t: Tri): P2 => [(t.p[0][0] + t.p[1][0] + t.p[2][0]) / 3, (t.p[0][1] + t.p[1][1] + t.p[2][1]) / 3];
const sheet = (() => {
  let v: { tris: Tri[]; marks: [P2, P2][] } | undefined;
  return () => (v ??= (() => {
    const NX = 9, NY = 26, marks: [P2, P2][] = []; let l: Tri[] = [];
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const x0 = (i / NX) * 0.5, x1 = ((i + 1) / NX) * 0.5, y0 = (j / NY) * L, y1 = ((j + 1) / NY) * L, q: P2[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; for (const k of (i + j) % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) { const u = k.map((n) => q[n]); l.push({ u, p: u, a: false, b: false, w: false }); } }
    const A = side(null), B = side(PHI_B), W = side(PHI_W);
    l = cut(l, A, marks); for (const t of l) if (A(mid(t)) > 0) { t.a = true; t.p = t.p.map((p) => flip(p, Math.PI / 4)); }
    l = cut(l, B, marks); for (const t of l) if (B(mid(t)) > 0) { t.b = true; t.p = t.p.map((p) => flip(p, PHI_B)); }
    l = cut(l, W, marks); for (const t of l) t.w = W(mid(t)) > 0;
    marks.push([[0, 0], [0, L]]); return { tris: l, marks };
  })());
})();

/** fold: 0 펼친 종이 → 1 모서리 접기 → 2 한 번 더 접기 → 3 비행기. used: 접힌 자국 때문에 다 펴도 들뜨는 정도, crumple: 구겨짐, droop: 젖어서 처진 날개, flap: 날개 벌림 */
export type Shape = { fold: number; used?: number; crumple?: number; droop?: number; flap?: number };
const turn = (p: THREE.Vector3, phi: number, ang: number) => { // 코를 지나는 선(가운데에서 phi만큼 벌어진) 둘레로 돌린다
  const dx = Math.sin(phi), dy = -Math.cos(phi), c = Math.cos(ang), s = Math.sin(ang), x = p.x, y = p.y - L, z = p.z, k = (x * dx + y * dy) * (1 - c);
  p.set(x * c + dy * z * s + dx * k, L + y * c - dx * z * s + dy * k, z * c + (dx * y - dy * x) * s); return p;
};
const CR = (() => { const r = random(9182); return Array.from({ length: 9 }, (_, i) => { const a = r() * Math.PI, f = 2.2 + i * 0.75 + r(); return [Math.cos(a) * f, Math.sin(a) * f, r() * 7, 1 / f]; }); })();
const crush = (x: number, y: number, seed: number) => { let s = 0; for (const [a, b, c, k] of CR) { const v = x * a + y * b + c + seed * k * 9 + 0.35 * Math.sin(y * 3 + c); s += (Math.abs(v - Math.floor(v) - 0.5) * 2 - 0.5) * k; } return s; };
const T = (v: number) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };

export type Paper = { mesh: THREE.Mesh; set: (s: Shape) => void; material: THREE.MeshStandardMaterial };
/** 종이 한 장. map을 주면 그 그림(접힌 자국, 스케치)이 종이에 인쇄된다 */
export const paper = (material: THREE.MeshStandardMaterial, seed = 0): Paper => {
  const { tris } = sheet(), pos: number[] = [], uv: number[] = [], idx: number[] = [], src: { x: number; y: number; a: boolean; b: boolean; w: boolean; s: number; layer: number }[] = [], keys = new Map<string, number>();
  for (const s of [1, -1]) for (const t of tris) {
    const id = [t.a, t.b, t.w, s].map(Number).join(""), n = t.u.map(([x, y]) => { const k = id + Math.round(x * 1e5) + "," + Math.round(y * 1e5); let i = keys.get(k); if (i === undefined) { keys.set(k, (i = src.length)); src.push({ x, y, a: t.a, b: t.b, w: t.w, s, layer: t.b ? (t.a ? 2 : 3) : t.a ? 1 : 0 }); uv.push(x * s + 0.5, y / L); pos.push(0, 0, 0); } return i; });
    const A = (t.u[1][0] - t.u[0][0]) * (t.u[2][1] - t.u[0][1]) - (t.u[2][0] - t.u[0][0]) * (t.u[1][1] - t.u[0][1]); idx.push(...(A * s > 0 ? n : [n[0], n[2], n[1]]));
  }
  const g = new THREE.BufferGeometry(), at = new THREE.Float32BufferAttribute(pos, 3); g.setAttribute("position", at); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mesh = new THREE.Mesh(g, material), p = new THREE.Vector3(), q = new THREE.Vector3(); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; let last = "";
  const set = ({ fold, used = 0, crumple = 0, droop = 0, flap = 0 }: Shape) => {
    const key = [fold, used, crumple, droop, flap].map((v) => v.toFixed(4)).join(); if (key === last) return; last = key;
    const a = Math.max(T(fold) * Math.PI, used * 0.3 * (1 - T(fold))), b = Math.max(T(fold - 1) * Math.PI, used * 0.22 * (1 - T(fold - 1)) * (fold > 0.98 ? 0.4 : 1)), v = T(fold - 2), rest = used * (1 - T(fold - 1)), beta = v * 1.36 + rest * 0.07, wing = v * (1.36 - 0.13 - flap) - rest * 0.05;
    src.forEach((o, i) => {
      p.set(o.x, o.y, 0); if (o.a) { if (!o.b) turn(p, PHI_B * 3, -b); turn(p, Math.PI / 4, a); turn(p, PHI_B, b); } else if (o.b) turn(p, PHI_B, b); // 접는 선이 모두 코를 지나므로 바깥 조각부터 차례로 돌린다
      const out = o.w ? Math.max(0, p.x - (L - p.y) * Math.tan(PHI_W)) : 0, lift = o.layer * EPS * Math.max(o.b ? T(b / Math.PI) : 0, o.a ? T(a / Math.PI) : 0);
      if (o.w) p.z -= droop * out * out * (1.6 + 1.1 * (1 - p.y / L)) + 0.1 * v * out * out; // 살짝 휜 날개
      if (crumple) p.z += crumple * crush(p.x * o.s, p.y, seed) * 0.12 * Math.min(1, (L - p.y) * 2.4) * Math.min(1, p.x * 14);
      p.z += lift; if (o.w || (rest > 0 && (o.a || o.b))) turn(p, PHI_W, -wing); q.copy(p); turn(q, 0, beta);
      at.setXYZ(i, q.x * o.s * K, q.z * K, (q.y - L / 2) * K + 0.1);
    });
    at.needsUpdate = true; g.computeVertexNormals();
  };
  set({ fold: 3 }); return { mesh, set, material };
};

/** 종이 그림: 접힌 자국은 접을수록 늘고, sketch를 주면 그날의 아이디어를 연필로 그린다 */
export const paperMap = (used: number, sketch?: (g: CanvasRenderingContext2D, W: number, H: number) => void, seed = 1) => {
  const c = document.createElement("canvas"), W = (c.width = 1024), H = (c.height = 1448), g = c.getContext("2d")!, r = random(seed * 7919 + 13); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
  sketch?.(g, W, H);
  const line = (a: P2, b: P2, s: number, k: number) => { const X = (p: P2) => (p[0] * s + 0.5) * W, Y = (p: P2) => (1 - p[1] / L) * H; for (const [o, col, w] of [[0, `rgba(70,50,20,${0.42 * k})`, 2.2], [2.6, `rgba(255,255,255,${0.75 * k})`, 2.4], [-3, `rgba(90,70,30,${0.12 * k})`, 6]] as [number, string, number][]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(X(a) + o, Y(a) + o); g.lineTo(X(b) + o, Y(b) + o); g.stroke(); } };
  for (const s of [1, -1]) for (const [a, b] of sheet().marks) line(a, b, s, Math.min(1, used));
  for (let i = 0; i < Math.max(0, used - 1) * 9; i++) { const a = r() * 6.28, x = (r() - 0.5) * 0.9, y = r() * L, l = 0.12 + r() * 0.5; let p: P2 = [x, y]; for (let j = 0; j < 4; j++) { const q: P2 = [p[0] + (Math.cos(a) * l) / 4 + (r() - 0.5) * 0.03, p[1] + (Math.sin(a) * l) / 4 + (r() - 0.5) * 0.03]; line(p, q, 1, 0.5 + r() * 0.3); p = q; } }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
};
/** 한 번 구겨졌던 종이: 각진 면마다 기울기가 다르고, 면이 만나는 자리가 닳아 희끗하다. 그림(접힌 자국 포함)과 기울기 그림을 함께 만든다 */
export const crumpled = (seed: number) => {
  const map = paperMap(1), c = map.image as HTMLCanvasElement, W = c.width, H = c.height, g = c.getContext("2d")!, im = g.getImageData(0, 0, W, H), n = document.createElement("canvas"); n.width = W; n.height = H; const h = n.getContext("2d")!, nm = h.createImageData(W, H), r = random(seed * 6151 + 3);
  // 면의 가운데 점들. 큰 면 위에 작은 면이 겹친다. 점마다 [x, y, 기운 방향 x, y]
  const level = (nx: number, ny: number, tilt: number) => ({ nx, ny, p: Array.from({ length: nx * ny }, (_, i) => { const a = r() * 6.28, t = tilt * (0.35 + r() * 0.9); return [((i % nx) + 0.08 + r() * 0.84) / nx, (Math.floor(i / nx) + 0.08 + r() * 0.84) / ny, Math.cos(a) * t, Math.sin(a) * t]; }) }), LV = [level(5, 7, 0.3), level(12, 17, 0.17)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, i = (y * W + x) * 4; let sx = 0, sy = 0, worn = 0;
    LV.forEach(({ nx, ny, p }, k) => { const ci = Math.floor(u * nx), cj = Math.floor(v * ny); let d1 = 9, d2 = 9, b = p[0]; for (let j = Math.max(0, cj - 1); j <= Math.min(ny - 1, cj + 1); j++) for (let q = Math.max(0, ci - 1); q <= Math.min(nx - 1, ci + 1); q++) { const e = p[j * nx + q], d = Math.hypot((u - e[0]) * nx, (v - e[1]) * ny); if (d < d1) { d2 = d1; d1 = d; b = e; } else if (d < d2) d2 = d; } sx += b[2]; sy += b[3]; worn = Math.max(worn, (k ? 0.3 : 0.6) * Math.max(0, 1 - (d2 - d1) / (k ? 0.05 : 0.024))); });
    const l = Math.hypot(sx, sy, 1); nm.data[i] = 128 + (127 * sx) / l; nm.data[i + 1] = 128 + (127 * sy) / l; nm.data[i + 2] = 128 + 127 / l; nm.data[i + 3] = 255;
    const dark = 1 - 0.13 * worn; for (let k = 0; k < 3; k++) im.data[i + k] = im.data[i + k] * dark;
  }
  g.putImageData(im, 0, 0); h.putImageData(nm, 0, 0); map.needsUpdate = true; const bend = new THREE.CanvasTexture(n); bend.anisotropy = 8; return { map, bend };
};
/** 종이 재료 */
export const paperStuff = (color: string, map?: THREE.Texture | null, glow = 0.05) => surface(new THREE.MeshStandardMaterial({ color, map: map ?? null, roughness: 0.82, side: THREE.DoubleSide, emissive: color, emissiveIntensity: glow }), { scale: 2.2, grain: 0.06, blot: 0.05, bump: 0.0009, rough: 0.05, local: true });

/** 구겨 버린 종이 뭉치. 지름 약 1 */
export const wad = (seed: number) => {
  const g = new THREE.IcosahedronGeometry(0.5, 9), p = g.attributes.position as THREE.BufferAttribute, r = random(seed * 977 + 5), v = new THREE.Vector3(), planes = Array.from({ length: 34 }, () => ({ n: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), d: 0.33 + r() * 0.13 })), dents = Array.from({ length: 16 }, () => ({ n: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), w: 0.10 + r() * 0.16, d: 0.05 + r() * 0.07, t: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize() }));
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let R = 0.5; for (const { n, d } of planes) { const c = v.dot(n); if (c > 0.2) R = Math.min(R, d / c); } for (const { n, w, d, t } of dents) { const c = v.dot(n); if (c > 0) { const e = Math.abs(v.dot(t)); R -= d * Math.max(0, 1 - e / w) * c * c; } } p.setXYZ(i, v.x * R, v.y * R, v.z * R); }
  g.computeVertexNormals(); return g;
};
