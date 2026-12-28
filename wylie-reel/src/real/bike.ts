import * as THREE from "three";
import { mergeBufferGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// 따릉이 한 대: 앞이 +z. 타이어와 살, 관으로 된 몸체, 바구니
type P = [number, number, number];
const clean = (g: THREE.BufferGeometry) => { const c = g.index ? g.toNonIndexed() : g; c.deleteAttribute("uv"); return c; };
const tube = (a: P, b: P, r: number) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), 10); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); return clean(g); };
const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.rotateX(rx); g.translate(x, y, z); return clean(g); };
const arc = (R: number, r: number, z: number, from = 0, len = Math.PI * 2, wide = 1) => { const g = new THREE.TorusGeometry(R, r, 8, 40, len); g.rotateZ(from); g.scale(1, 1, wide); g.rotateY(-Math.PI / 2); g.translate(0, 0.33, z); return clean(g); };

export const bike = () => {
  const F = 0.52, B = -0.52, dark: THREE.BufferGeometry[] = [], green: THREE.BufferGeometry[] = [], metal: THREE.BufferGeometry[] = [];
  for (const z of [F, B]) {
    dark.push(arc(0.31, 0.02, z)); metal.push(arc(0.285, 0.009, z), tube([-0.05, 0.33, z], [0.05, 0.33, z], 0.022));
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; metal.push(tube([i % 2 ? 0.02 : -0.02, 0.33, z], [0, 0.33 + Math.sin(a) * 0.28, z + Math.cos(a) * 0.28], 0.0018)); }
    green.push(arc(0.345, 0.006, z, z > 0 ? 0.5 : 0.2, 2.2, 4)); // 흙받이
  }
  green.push(tube([0, 0.86, 0.36], [0, 0.42, -0.08], 0.028), tube([0, 0.74, 0.4], [0, 0.34, -0.1], 0.022), tube([0, 0.3, -0.12], [0, 0.78, -0.24], 0.022)); // 낮은 몸체
  for (const s of [-0.055, 0.055]) metal.push(tube([s, 0.33, F], [s * 0.7, 0.72, 0.42], 0.013), tube([s, 0.33, B], [s * 0.5, 0.62, -0.21], 0.01), tube([s, 0.33, B], [s * 0.6, 0.3, -0.12], 0.01));
  metal.push(tube([0, 0.7, 0.42], [0, 1.02, 0.31], 0.015), tube([0, 0.76, -0.24], [0, 0.94, -0.28], 0.014), tube([-0.28, 1.06, 0.2], [-0.1, 1.03, 0.31], 0.011), tube([0.28, 1.06, 0.2], [0.1, 1.03, 0.31], 0.011), tube([-0.1, 1.03, 0.31], [0.1, 1.03, 0.31], 0.011));
  dark.push(box(0, 0.97, -0.29, 0.17, 0.06, 0.25), tube([-0.3, 1.065, 0.16], [-0.24, 1.055, 0.24], 0.016), tube([0.3, 1.065, 0.16], [0.24, 1.055, 0.24], 0.016), tube([-0.12, 0.3, -0.12], [0.12, 0.3, -0.12], 0.012));
  for (const y of [0.74, 0.82, 0.9, 0.98]) for (const s of [-1, 1]) dark.push(tube([s * 0.16, y, 0.5], [s * 0.16, y, 0.76], 0.004), tube([-0.16, y, 0.63 + s * 0.13], [0.16, y, 0.63 + s * 0.13], 0.004));
  for (let i = 0; i <= 6; i++) for (const z of [0.5, 0.76]) dark.push(tube([-0.16 + i * 0.0533, 0.74, z], [-0.16 + i * 0.0533, 0.98, z], 0.003));
  green.push(box(0, 0.74, 0.63, 0.33, 0.012, 0.27), box(0, 0.86, 0.77, 0.24, 0.13, 0.006)); metal.push(tube([0, 0.3, -0.12], [0.1, 0.02, -0.1], 0.008));
  const one = (l: THREE.BufferGeometry[]) => mergeBufferGeometries(l)!; return { dark: one(dark), green: one(green), metal: one(metal) };
};
