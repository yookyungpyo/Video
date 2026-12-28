import * as THREE from "three";

// 실사 모드의 가구: 모서리가 둥근 쿠션과 의자. 좌표는 바닥 가운데가 0, 앞이 +z.

/** 모서리가 둥근 상자. 가운데가 원점 */
export const soft = (w: number, h: number, d: number, r = 0.03, k = 4) => {
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4); const n = 2 * k + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position as THREE.BufferAttribute, N = g.attributes.normal as THREE.BufferAttribute, half = [w / 2, h / 2, d / 2], v = new THREE.Vector3(), c = new THREE.Vector3();
  const spread = (t: number, H: number) => { const i = Math.round((t + 0.5) * n); return i <= k ? -H + (r * i) / k : H - (r * (n - i)) / k; };
  for (let i = 0; i < p.count; i++) { v.set(spread(p.getX(i), half[0]), spread(p.getY(i), half[1]), spread(p.getZ(i), half[2])); c.set(...(v.toArray().map((x, a) => Math.min(half[a] - r, Math.max(r - half[a], x))) as [number, number, number])); v.sub(c); if (v.lengthSq() < 1e-12) v.set(0, 1e-6, 0); v.normalize(); N.setXYZ(i, v.x, v.y, v.z); v.multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
  return g;
};
/** 쿠션처럼 가운데가 부푼 상자 */
const cushion = (w: number, h: number, d: number, r: number, puff: number) => { const g = soft(w, h, d, r, 6), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = (2 * p.getX(i)) / w, z = (2 * p.getZ(i)) / d, y = p.getY(i); p.setY(i, y + Math.sign(y) * puff * (1 - x * x) * (1 - z * z)); } g.computeVertexNormals(); return g; };
/** x 방향으로 휘게 한다(등받이) */
const bend = (g: THREE.BufferGeometry, k: number, lumbar = 0) => { const p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) + k * x * x + lumbar * Math.cos(y * 5)); } g.computeVertexNormals(); return g; };
const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(1, 1, 1)));
const rod = (a: number[], b: number[], r0: number, r1 = r0) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r1, r0, d.length(), 14); g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); return g; };
const merge = (l: THREE.BufferGeometry[]) => {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []; let base = 0;
  for (const g of l) { pos.push(...(g.attributes.position.array as unknown as number[])); nor.push(...(g.attributes.normal.array as unknown as number[])); uv.push(...(g.attributes.uv.array as unknown as number[])); for (const i of g.index!.array as unknown as number[]) idx.push(i + base); base += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); out.setIndex(idx); return out;
};
export type Piece = Record<string, THREE.BufferGeometry>;

/** 사무용 의자: 망사 등받이, 팔걸이, 바퀴 다섯 */
export const officeChair = (): Piece => {
  const mesh = [put(bend(soft(0.46, 0.54, 0.028, 0.013, 3), 0.42, 0.02), 0, 0.82, -0.235, -0.13)], seat = [put(cushion(0.49, 0.075, 0.47, 0.034, 0.008), 0, 0.465, 0.0)], dark: THREE.BufferGeometry[] = [], metal = [rod([0, 0.1, 0], [0, 0.42, 0], 0.024)];
  dark.push(put(soft(0.24, 0.05, 0.26, 0.02, 2), 0, 0.41, 0), put(soft(0.05, 0.42, 0.03, 0.012, 2), 0, 0.6, -0.25, -0.1), put(soft(0.06, 0.03, 0.2, 0.012, 2), 0, 0.41, -0.18));
  for (const s of [-1, 1]) dark.push(rod([s * 0.2, 0.42, 0], [s * 0.285, 0.44, -0.01], 0.014), rod([s * 0.285, 0.44, -0.01], [s * 0.285, 0.66, -0.02], 0.014), put(soft(0.07, 0.028, 0.24, 0.012, 2), s * 0.285, 0.67, 0.02));
  for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5 + 0.3, c = Math.cos(a), s = Math.sin(a); dark.push(rod([c * 0.03, 0.115, s * 0.03], [c * 0.3, 0.07, s * 0.3], 0.021, 0.014), put(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 16), c * 0.31, 0.028, s * 0.31, 0, -a + 0.6, Math.PI / 2)); }
  return { mesh: merge(mesh), seat: merge(seat), dark: merge(dark), metal: merge(metal) };
};
/** 합판을 휘어 만든 의자와 쇠다리 */
export const plyChair = (): Piece => {
  const seat = bend(soft(0.43, 0.014, 0.42, 0.006, 5), 0), p = seat.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, p.getY(i) + 0.35 * x * x - 0.5 * Math.max(0, z - 0.1) ** 2 * 2); } seat.computeVertexNormals();
  const legs: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) for (const z of [-1, 1]) legs.push(rod([s * 0.15, 0.44, z * 0.13], [s * 0.21, 0, z * 0.21], 0.011)); for (const s of [-1, 1]) legs.push(rod([s * 0.15, 0.43, -0.13], [s * 0.14, 0.62, -0.225], 0.01)); legs.push(rod([-0.15, 0.435, 0.13], [0.15, 0.435, 0.13], 0.01), rod([-0.15, 0.435, -0.13], [0.15, 0.435, -0.13], 0.01));
  return { ply: merge([put(seat, 0, 0.45, 0), put(bend(soft(0.42, 0.25, 0.013, 0.006, 5), 0.6), 0, 0.74, -0.235, -0.2)]), dark: merge(legs) };
};
/** 휜 판: at(u, v)가 가운데 면, t 두께. 가장자리는 둥글게 얇아진다 */
const slab = (at: (u: number, v: number) => [number, number, number], t: number, nu: number, nv: number, lu: number, lv: number) => {
  const ease = (k: number, n: number) => { const x = k / n; return x - Math.sin(2 * Math.PI * x) * 0.11; }, V = (u: number, v: number) => new THREE.Vector3(...at(u, v)), pos: number[] = [], uv: number[] = [], idx: number[] = [], e = 1e-3;
  for (const s of [1, -1]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = ease(i, nu), v = ease(j, nv), c = V(u, v), n = V(Math.min(1, u + e), v).sub(V(Math.max(0, u - e), v)).cross(V(u, Math.min(1, v + e)).sub(V(u, Math.max(0, v - e)))).normalize(), d = Math.min(1, Math.min(u * lu, (1 - u) * lu, v * lv, (1 - v) * lv) / (t / 2)), h = (t / 2) * Math.sqrt(1 - (1 - d) ** 2);
    c.addScaledVector(n, s * h); pos.push(c.x, c.y, c.z); uv.push(u, v);
  }
  const W = nv + 1, N = (nu + 1) * W; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * W + j, b = a + W; idx.push(a, b, a + 1, b, b + 1, a + 1); idx.push(N + a, N + a + 1, N + b, N + b, N + a + 1, N + b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const q = g.attributes.normal as THREE.BufferAttribute, w = new THREE.Vector3(); for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) if (!i || !j || i === nu || j === nv) { const a = i * W + j; w.fromBufferAttribute(q, a).add(new THREE.Vector3().fromBufferAttribute(q, N + a)).normalize(); q.setXYZ(a, w.x, w.y, w.z); q.setXYZ(N + a, w.x, w.y, w.z); } return g;
};
const mild = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** 등받이에서 팔걸이까지 이어지는 몸통. rx, rz 반지름, arc 감싸는 각도, y0 아래, back/arm 등과 팔걸이의 높이, lean 위로 갈수록 벌어지는 정도 */
const bucket = (o: { rx: number; rz: number; arc: number; y0: number; back: number; arm: number; lean: number; t: number; from?: number }) => slab((u, v) => {
  const a = (u - 0.5) * o.arc, k = 1 - Math.abs(2 * u - 1), top = o.arm + (o.back - o.arm) * mild((k - (o.from ?? 0.2)) / 0.5), y = o.y0 + (top - o.y0) * v, r = 1 + (o.lean * (y - o.y0)) / o.rx, c = Math.cos(a);
  return [-Math.sin(a) * o.rx * r, y, -c * o.rz * r - (c > 0 ? c * o.lean * 0.5 * (y - o.y0) : 0)];
}, o.t, 40, 14, o.arc * o.rx, o.back - o.y0);
const stand = (x: number, z: number, y: number, out: number, r = 0.014) => { const l: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) for (const k of [-1, 1]) l.push(rod([s * x, y, k * z], [s * (x + out), 0, k * (z + out)], r, r * 0.75)); return l; };
/** 회의 탁자의 갈색 의자: 등받이가 낮은 팔걸이까지 감싼다 */
export const shellChair = (): Piece => ({ fabric: merge([put(cushion(0.48, 0.08, 0.47, 0.034, 0.008), 0, 0.455, 0.03), bucket({ rx: 0.285, rz: 0.27, arc: 3.7, y0: 0.42, back: 0.83, arm: 0.6, lean: 0.12, t: 0.032, from: 0.3 })]), dark: merge([...stand(0.17, 0.16, 0.42, 0.06, 0.012), put(soft(0.38, 0.02, 0.36, 0.008, 2), 0, 0.41, 0.01)]) });
/** 둥근 안락의자 */
export const tubChair = (): Piece => ({ fabric: merge([put(cushion(0.58, 0.18, 0.6, 0.075, 0.014), 0, 0.35, 0.06), bucket({ rx: 0.35, rz: 0.33, arc: 4.1, y0: 0.2, back: 0.76, arm: 0.56, lean: 0.1, t: 0.085, from: 0.1 })]), wood: merge(stand(0.22, 0.2, 0.24, 0.06, 0.015)) });
/** 등이 높은 안락의자 */
export const armchair = (): Piece => ({ fabric: merge([put(cushion(0.54, 0.15, 0.58, 0.065, 0.014), 0, 0.37, 0.08), put(cushion(0.42, 0.34, 0.12, 0.055, 0), 0, 0.6, -0.2, -0.2), bucket({ rx: 0.34, rz: 0.31, arc: 3.6, y0: 0.24, back: 1.04, arm: 0.55, lean: 0.14, t: 0.06, from: 0.14 })]), wood: merge(stand(0.2, 0.2, 0.27, 0.07, 0.014)) });
/** 네모난 안락의자와 검은 쇠다리 */
export const squareChair = (): Piece => {
  const f = [put(soft(0.7, 0.13, 0.7, 0.04, 4), 0, 0.29, 0), put(cushion(0.56, 0.14, 0.58, 0.05, 0.012), 0, 0.41, 0.05), put(soft(0.74, 0.44, 0.12, 0.045, 4), 0, 0.52, -0.33, -0.1), put(cushion(0.5, 0.34, 0.15, 0.065, 0), 0, 0.62, -0.2, -0.24)]; for (const s of [-1, 1]) f.push(put(soft(0.1, 0.36, 0.74, 0.04, 4), s * 0.36, 0.42, 0));
  const l: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) for (const k of [-1, 1]) l.push(put(soft(0.032, 0.34, 0.032, 0.006, 1), s * 0.38, 0.17, k * 0.3)); return { fabric: merge(f), dark: merge(l) };
};
/** 책상 위 물건: 자판과 마우스, 컵, 공책 */
export const deskThings = (): Piece[] => {
  const keys = [put(soft(0.42, 0.014, 0.12, 0.006, 2), 0, 0.008, 0)], caps: THREE.BufferGeometry[] = []; for (let i = 0; i < 14; i++) for (let j = 0; j < 5; j++) caps.push(put(soft(0.024, 0.007, 0.018, 0.003, 1), -0.19 + i * 0.0292, 0.018, -0.044 + j * 0.022));
  const mouse = put(cushion(0.062, 0.03, 0.105, 0.014, 0.004), 0.3, 0.016, 0.01), cup = new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.039, 0.006], [0.041, 0.092], [0.038, 0.092], [0.035, 0.01], [0, 0.008]].map(([a, b]) => new THREE.Vector2(a, b)), 28);
  return [{ alu: merge(keys), white: merge([...caps, mouse]) }, { white: put(cup, 0, 0, 0) }, { note: merge([put(soft(0.15, 0.014, 0.21, 0.003, 1), 0, 0.007, 0)]) }];
};

/** 모니터에 뜬 화면 */
export const screenMap = () => {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, W = (c.width = 512), H = (c.height = 288), R = (f: string, x: number, y: number, w: number, h: number) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
  R("#e9ebef", 0, 0, W, H); R("#2a2d36", 0, 0, W, 16); R("#f6f7f9", 0, 16, 92, H); R("#ffffff", 104, 28, 262, H - 40); R("#ffffff", 378, 28, 122, 112); R("#ffffff", 378, 152, 122, H - 164);
  for (let i = 0; i < 9; i++) R(i === 2 ? "#6c4bd1" : "#c4c8d1", 12, 32 + i * 21, 34 + ((i * 37) % 32), 7); R("#30333c", 118, 42, 130, 12); for (let i = 0; i < 13; i++) R("#b3b7c1", 118, 68 + i * 13, 150 + ((i * 53) % 82), 5);
  [44, 70, 52, 88, 64].forEach((h, i) => R(i === 3 ? "#6c4bd1" : "#b9a9ee", 390 + i * 21, 130 - h, 14, h)); g.strokeStyle = "#e0a63a"; g.lineWidth = 3; g.beginPath(); [220, 200, 212, 180, 188, 168].forEach((y, i) => g.lineTo(388 + i * 20, y + 24)); g.stroke();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
};
