import * as THREE from "three";
import { RED } from "../config";
import { rnd } from "../motion";

/** Building blocks of the Three.js edition: lit materials, a jointed leader, a crowd of instanced figurines, lines of light. */
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const col = (c: string) => new THREE.Color(c);
export const lit = (c: string, rough = 0.85, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0, ...o });
export const glow = (c: string = RED) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
export const shade = <T extends THREE.Object3D>(o: T, cast = true, recv = true) => { o.traverse((m) => { m.castShadow = cast; m.receiveShadow = recv; }); return o; };
const m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q = new THREE.Quaternion(), e0 = new THREE.Euler();
const lathe = (p: number[][], sz: number, m: THREE.Material, seg = 20) => new THREE.Mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg).scale(1, 1, sz), m);

/** People: a coat, a head and two legs that swing — one draw call per part, each casting a real shadow. 1.75 m tall at h = 1.75. */
export class People {
  body: THREE.InstancedMesh; head: THREE.InstancedMesh; legs: THREE.InstancedMesh; n = 0; group = new THREE.Group();
  constructor(max: number) {
    const mat = () => lit("#ffffff", 0.62, { side: THREE.DoubleSide });
    this.body = new THREE.InstancedMesh(lathe([[0, 1.5], [0.09, 1.495], [0.19, 1.44], [0.215, 1.27], [0.18, 1.02], [0.2, 0.82], [0.27, 0.5], [0.255, 0.47], [0, 0.47]], 0.68, mat(), 12).geometry, mat(), max);
    this.head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.118, 14, 10), mat(), max);
    this.legs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.064, 0.05, 0.54, 8).translate(0, -0.27, 0), mat(), max * 2);
    for (const o of [this.legs, this.body, this.head]) { o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; this.group.add(o); }
  }
  begin() { this.n = 0; }
  /** yaw 0 faces −z; ph is the step, mv how much of a walk it is (0 = standing) */
  add(x: number, z: number, h: number, yaw: number, ph: number, mv: number, c: THREE.Color, y = 0) {
    const i = this.n++, s = h / 1.75;
    m0.compose(V(x, y, z), q.setFromEuler(e0.set(0, yaw, 0)), V(s, s, s)).multiply(m1.makeRotationX(-0.07 * mv));
    this.body.setMatrixAt(i, m0); this.body.setColorAt(i, c);
    this.head.setMatrixAt(i, m2.copy(m0).multiply(m1.makeTranslation(0, 1.63, 0))); this.head.setColorAt(i, c);
    for (const sd of [1, -1]) { const k = i * 2 + (sd > 0 ? 0 : 1); this.legs.setMatrixAt(k, m2.copy(m0).multiply(m1.makeTranslation(sd * 0.09, 0.54, 0)).multiply(m1.makeRotationX(sd * Math.sin(ph) * 0.6 * mv))); this.legs.setColorAt(k, c); }
  }
  end() {
    this.body.count = this.head.count = this.n; this.legs.count = this.n * 2;
    for (const o of [this.body, this.head, this.legs]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
}

/** The leader: short black hair, a knee-length red coat, black trousers and shoes — with hips, knees, shoulders and elbows.
 *  Feet are placed and the legs solved for them, so a deeper stance really bends the knees. Faces −z; 1.8 m tall. */
const A = 0.48, B = 0.48, ANK = 0.05;
export type Pose = { hip?: number; lean?: number; twist?: number; head?: [number, number]; footL?: [number, number]; footR?: [number, number]; armL?: [number, number, number]; armR?: [number, number, number]; skirt?: [number, number]; point?: boolean };
export class Figure {
  root = new THREE.Group(); coat = lit(RED, 0.78, { side: THREE.DoubleSide });
  private pelvis = new THREE.Group(); private torso = new THREE.Group(); private headG = new THREE.Group(); private skirtM: THREE.Mesh; private finger: THREE.Mesh;
  private legs: { hip: THREE.Group; knee: THREE.Group; foot: THREE.Group }[] = []; private arms: { sh: THREE.Group; el: THREE.Group; hand: THREE.Group }[] = [];
  constructor() {
    const red = this.coat, dk = lit("#1C1B19", 0.6), skin = lit("#EBDDC7", 0.85), hair = lit("#191816", 0.9);
    this.root.add(this.pelvis); this.pelvis.add(this.torso);
    for (const sd of [-1, 1]) {   // legs[0] and arms[0] are his left (−x)
      const hip = new THREE.Group(), knee = new THREE.Group(), foot = new THREE.Group(); hip.position.set(sd * 0.085, 0, 0); knee.position.y = -A; foot.position.y = -B;
      hip.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.07, A, 4, 12).translate(0, -A / 2, 0), dk), knee);
      knee.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.055, B, 4, 12).translate(0, -B / 2, 0), dk), foot);
      foot.add(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.27).translate(0, -0.012, -0.07), dk));
      this.pelvis.add(hip); this.legs.push({ hip, knee, foot });
    }
    this.torso.add(lathe([[0, 0.59], [0.07, 0.585], [0.15, 0.555], [0.19, 0.5], [0.196, 0.42], [0.183, 0.3], [0.158, 0.13], [0.17, 0]], 0.64, red));
    this.torso.add(new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.09, 0.06, 14).translate(0, 0.595, 0.005), lit("#B02A18", 0.8)));   // the collar
    this.skirtM = lathe([[0.17, 0.02], [0.18, -0.1], [0.232, -0.47], [0.224, -0.485]], 0.7, red); this.pelvis.add(this.skirtM);
    for (const sd of [-1, 1]) {
      const sh = new THREE.Group(), el = new THREE.Group(), hand = new THREE.Group(); sh.position.set(sd * 0.2, 0.505, 0); el.position.y = -0.3; hand.position.y = -0.27;
      sh.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.3, 4, 12).translate(0, -0.15, 0), red), el);
      el.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.26, 4, 12).translate(0, -0.13, 0), red), hand);
      hand.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10).scale(0.75, 1.2, 1).translate(0, -0.035, 0), skin));
      this.torso.add(sh); this.arms.push({ sh, el, hand });
    }
    this.finger = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.011, 0.12, 8).translate(0, -0.13, 0), skin); this.arms[1].hand.add(this.finger);
    const hd = this.headG; hd.position.set(0, 0.645, 0); this.torso.add(new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.05, 0.1, 12).translate(0, 0.625, 0), skin), hd);
    hd.add(new THREE.Mesh(new THREE.SphereGeometry(0.094, 24, 18).scale(0.88, 1.12, 0.98).translate(0, 0.1, 0), skin));
    hd.add(new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.034, 8).rotateX(-Math.PI / 2).translate(0, 0.085, -0.098), skin));
    for (const sd of [-1, 1]) hd.add(new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 6).translate(sd * 0.083, 0.09, 0.008), skin));
    hd.add(new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.56).scale(0.93, 1.1, 1.06).rotateX(0.5).translate(0, 0.108, 0.012), hair));
    hd.add(new THREE.Mesh(new THREE.SphereGeometry(0.086, 16, 12).scale(0.95, 1.05, 0.8).translate(0, 0.1, 0.034), hair));
    for (let i = 0; i < 12; i++) { const a = rnd(i, 61) * 6.28, r = 0.03 + 0.05 * rnd(i, 62); hd.add(new THREE.Mesh(new THREE.SphereGeometry(0.02 + 0.012 * rnd(i, 63), 8, 6).scale(1, 0.7, 1).translate(Math.sin(a) * r, 0.195 + 0.012 * rnd(i, 64), Math.cos(a) * r - 0.012), hair)); }
    shade(this.root); this.pose({});
  }
  /** feet as [forward, height above the ground]; arms as [swing forward, lift sideways, elbow]; head as [nod down, turn] */
  pose(p: Pose) {
    const hipY = p.hip ?? 0.995; this.pelvis.position.y = hipY; this.pelvis.rotation.y = p.twist ?? 0; this.torso.rotation.x = -(p.lean ?? 0);
    const [hx, hy] = p.head ?? [0, 0]; this.headG.rotation.set(-hx, hy, 0);
    [p.footL ?? [0, 0], p.footR ?? [0, 0]].forEach(([F, U], i) => {
      const L = this.legs[i], dy = hipY - (U + ANK), d = Math.min(Math.hypot(F, dy), A + B - 0.001), phi = Math.atan2(F, dy), ga = Math.acos((A * A + d * d - B * B) / (2 * A * d)), flex = Math.PI - Math.acos((A * A + B * B - d * d) / (2 * A * B));
      L.hip.rotation.x = phi + ga; L.knee.rotation.x = -flex; L.foot.rotation.x = -(phi + ga - flex);
    });
    [p.armL ?? [0.04, 0.07, 0.15], p.armR ?? [0.04, 0.07, 0.15]].forEach(([x, z, e], i) => { const a = this.arms[i]; a.sh.rotation.set(x, 0, (i ? 1 : -1) * z); a.el.rotation.x = e; });
    const [sx, sz] = p.skirt ?? [1, 1]; this.skirtM.scale.set(sx, 1, sz); this.finger.visible = !!p.point;
    this.root.updateMatrixWorld(true);
  }
  walk(ph: number, S = 0.3, extra: Pose = {}) { const c = Math.cos(ph), s = Math.sin(ph); this.pose({ hip: 0.975 + 0.012 * Math.cos(2 * ph), footL: [-S * c, 0.1 * Math.max(0, s)], footR: [S * c, 0.1 * Math.max(0, -s)], armL: [0.42 * c, 0.08, 0.3], armR: [-0.42 * c, 0.08, 0.3], skirt: [1.03, 1.12], lean: 0.05, ...extra }); }
  get tip() { return this.arms[1].hand.localToWorld(V(0, -0.19, 0)); }
  get elbow() { return this.arms[1].el.localToWorld(V()); }
  hand(i: number) { return this.arms[i].hand.localToWorld(V(0, -0.09, 0)); }
  get chest() { return this.torso.localToWorld(V(0, 0.36, 0)); }
  get shoulder() { return this.arms[1].sh.localToWorld(V()); }
  get headTop() { return this.headG.localToWorld(V(0, 0.1, 0)); }
}

/** A band along a line of points (flat on the ground by default). Reveal it with show(mesh, 0…1). */
export const ribbon = (pts: THREE.Vector3[], width: number, material: THREE.Material, up = V(0, 1, 0)) => {
  const pos: number[] = [], idx: number[] = [];
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], side = V().subVectors(b, a).cross(up).normalize().multiplyScalar(width / 2); pos.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.frustumCulled = false; m.userData.n = pts.length - 1; return m;
};
export const show = (m: THREE.Mesh, a: number, b = 0) => { const n = m.userData.n as number, i0 = Math.round(n * Math.min(a, b)), i1 = Math.round(n * Math.max(a, b)); m.geometry.setDrawRange(i0 * 6, Math.max(0, i1 - i0) * 6); };
/** a straight rod of light from a to b, drawn from k0 to k1 of its length */
export const beam = (radius: number, color: string = RED) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 1, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5), glow(color)); m.frustumCulled = false; return m; };
export const aim = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, k0: number, k1: number) => { const d = V().subVectors(b, a), len = d.length(); m.position.copy(a).addScaledVector(d, k0); m.lookAt(b.clone().add(d)); m.scale.set(1, 1, Math.max(1e-4, len * (k1 - k0))); m.visible = k1 > k0; };
