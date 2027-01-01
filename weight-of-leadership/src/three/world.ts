import * as THREE from "three";
import art from "../art.json";
import { DRED, INK, IVORY, RED } from "../config";

/** Building blocks of the Three.js edition: a crowd of instanced figures, the storyboard cut-outs as cards, red lines. */
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const col = (c: string) => new THREE.Color(c);
const M = () => new THREE.Matrix4();
const m0 = M(), m1 = M(), m2 = M(), m3 = M(), q = new THREE.Quaternion(), one = V(1, 1, 1);

/** People: a coat, a head, two legs that swing and a long shadow each — one draw call per part. 1.75 units tall at h = 1.75. */
export class People {
  body: THREE.InstancedMesh; head: THREE.InstancedMesh; legs: THREE.InstancedMesh; shadow: THREE.InstancedMesh; n = 0; group = new THREE.Group();
  constructor(max: number, shadows = true) {
    const mat = () => new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.15, 0.29, 0.98, 7), mat(), max);
    this.head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.125, 9, 7), mat(), max);
    this.legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.56, 0.12), mat(), max * 2);
    const plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
    this.shadow = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.18, depthWrite: false }), max);
    this.shadow.visible = shadows; this.shadow.renderOrder = -1;
    for (const o of [this.shadow, this.legs, this.body, this.head]) { o.frustumCulled = false; this.group.add(o); }
  }
  begin() { this.n = 0; }
  /** yaw 0 faces −z; ph is the step, mv how much of a walk it is (0 = standing) */
  add(x: number, z: number, h: number, yaw: number, ph: number, mv: number, c: THREE.Color, y = 0, headC: THREE.Color = c, sun = 2.4) {
    const i = this.n++, s = h / 1.75;
    m0.compose(V(x, y, z), q.setFromEuler(new THREE.Euler(0, yaw, 0)), V(s, s, s)); m1.makeRotationX(-0.1 * mv);
    this.body.setMatrixAt(i, m2.multiplyMatrices(m0, m1).multiply(m3.makeTranslation(0, 0.98, 0))); this.body.setColorAt(i, c);
    this.head.setMatrixAt(i, m2.multiplyMatrices(m0, m1).multiply(m3.makeTranslation(0, 1.62, 0))); this.head.setColorAt(i, headC);
    for (const sd of [1, -1]) { const a = sd * Math.sin(ph) * 0.62 * mv; m2.copy(m0).multiply(m3.makeTranslation(sd * 0.09, 0.56, 0)).multiply(m3.makeRotationX(a)).multiply(m3.makeTranslation(0, -0.28, 0)); this.legs.setMatrixAt(i * 2 + (sd > 0 ? 0 : 1), m2); this.legs.setColorAt(i * 2 + (sd > 0 ? 0 : 1), headC); }
    this.shadow.setMatrixAt(i, m2.compose(V(x, y + 0.02, z), q.setFromEuler(new THREE.Euler(0, 2.2, 0)), V(0.42 * s, 1, sun * s)));
  }
  end() {
    this.body.count = this.head.count = this.shadow.count = this.n; this.legs.count = this.n * 2;
    for (const o of [this.body, this.head, this.legs, this.shadow]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
}

/** A storyboard cut-out as a card. `ppu` panel pixels per world unit; (ax, ay) is the panel pixel that sits at the card's origin. */
type Plate = { w: number; h: number; body: string; red: string; dred: string; black: string };
export const card = (name: string, ppu: number, ax: number, ay: number, boost = false) => {
  const a = (art as unknown as Record<string, Plate>)[name], K = 5, c = document.createElement("canvas"); c.width = a.w * K; c.height = a.h * K;
  const g = c.getContext("2d")!; g.scale(K, K);
  for (const [d, fill] of [[a.body, IVORY], [a.red, boost ? "#F4482E" : RED], [a.dred, DRED], [a.black, INK]] as const) if (d) { g.fillStyle = fill; g.fill(new Path2D(d), "evenodd"); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(a.w / ppu, a.h / ppu).translate((a.w / 2 - ax) / ppu, (ay - a.h / 2) / ppu, 0);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }));
};

/** A band along a line of points, lying flat (for what is drawn on the ground). Reveal it with show(mesh, 0…1). */
export const ribbon = (pts: THREE.Vector3[], width: number, color: string, up = V(0, 1, 0)) => {
  const pos: number[] = [], idx: number[] = [];
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], side = V().subVectors(b, a).cross(up).normalize().multiplyScalar(width / 2); pos.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.userData.n = pts.length - 1; return m;
};
export const show = (m: THREE.Mesh, a: number, b = 0) => { const n = m.userData.n as number, i0 = Math.round(n * Math.min(a, b)), i1 = Math.round(n * Math.max(a, b)); m.geometry.setDrawRange(i0 * 6, Math.max(0, i1 - i0) * 6); };
/** a straight red rod from a to b, drawn up to `k` of its length */
export const beam = (radius: number, color = RED) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshBasicMaterial({ color, fog: false })); m.frustumCulled = false; return m; };
export const aim = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, k0: number, k1: number) => { const d = V().subVectors(b, a), len = d.length(); m.position.copy(a).addScaledVector(d, k0); m.lookAt(b.clone().add(d)); m.scale.set(1, 1, Math.max(1e-4, len * (k1 - k0))); m.visible = k1 > k0; };
export const flat = (w: number, d: number, color: string, y = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color })); m.position.y = y; return m; };
export { one };
