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
/** 안락의자 */
export const armchair = (): Piece => {
  const f = [put(cushion(0.58, 0.17, 0.6, 0.06, 0.02), 0, 0.38, 0.05), put(soft(0.72, 0.16, 0.7, 0.05, 4), 0, 0.25, 0), put(bend(cushion(0.7, 0.72, 0.15, 0.065, 0), 0.22, 0.012), 0, 0.68, -0.31, -0.2)];
  for (const s of [-1, 1]) f.push(put(soft(0.12, 0.44, 0.66, 0.055, 4), s * 0.335, 0.4, 0.0, 0, 0, -s * 0.05), put(soft(0.07, 0.4, 0.22, 0.034, 4), s * 0.33, 0.8, -0.27, -0.2, s * 0.35));
  const legs: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) for (const z of [-1, 1]) legs.push(rod([s * 0.28, 0.18, z * 0.26], [s * 0.32, 0, z * 0.31], 0.018, 0.011).toNonIndexed()); for (const g of legs) g.setIndex([...Array(g.attributes.position.count).keys()]);
  return { fabric: merge(f), wood: merge(legs) };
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
