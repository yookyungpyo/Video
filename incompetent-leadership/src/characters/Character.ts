import * as THREE from "three";
import { M, shadow } from "../effects/Lighting";

/** A round, minimal figure with a real skeleton: root › pelvis › spine › chest › neck › head, shoulders › upper arm ›
 *  forearm › hand, upper leg › lower leg › foot. It faces +z; its right hand is on −x. Feet are placed and the legs
 *  are solved for them, so lowering the pelvis bends the knees and the shoes stay where they are. */
export type Arm = [pitch: number, roll: number, elbow: number, curl?: number];      // pitch + = forward and up, roll + = out to the side, elbow + = bent forward, curl + = forearm folded in towards the body
export type Pose = { drop?: number; sway?: number; lean?: number; twist?: number; chest?: number; headX?: number; headY?: number; headZ?: number; armL?: Arm; armR?: Arm; footL?: [number, number]; footR?: [number, number]; tie?: number; sit?: boolean };
const LA = 0.34, LB = 0.34, ANKLE = 0.14, HIP = 0.86, STANCE = 0.27;
const cap = (r: number, len: number, m: THREE.Material) => new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 12, 28).translate(0, -len / 2, 0), m);
/** the torso's outline (radius, height above the hips), smoothed; `girth(y)` reads the radius back at a height */
const DEPTH = 0.9, PROFILE = new THREE.SplineCurve([[0.001, -0.2], [0.2, -0.195], [0.38, -0.11], [0.51, 0.06], [0.565, 0.28], [0.555, 0.5], [0.5, 0.7], [0.41, 0.85], [0.3, 0.94], [0.2, 0.975], [0.001, 0.985]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(72);
const girth = (y: number) => { for (let i = 1; i < PROFILE.length; i++) if (PROFILE[i].y >= y && PROFILE[i].x > 0.05 || i === PROFILE.length - 1) { const a = PROFILE[i - 1], b = PROFILE[i], k = (y - a.y) / Math.max(1e-6, b.y - a.y); return a.x + (b.x - a.x) * Math.min(1, Math.max(0, k)); } return 0.3; };

export class Character {
  root = new THREE.Group(); pelvis = new THREE.Group(); spine = new THREE.Group(); chest = new THREE.Group(); neck = new THREE.Group(); head = new THREE.Group(); tie = new THREE.Group();
  arms: { shoulder: THREE.Group; elbow: THREE.Group; hand: THREE.Group }[] = []; legs: { hip: THREE.Group; knee: THREE.Group; foot: THREE.Group }[] = [];
  constructor(o: { suit?: string; tie?: boolean; scale?: number } = {}) {
    const suit = M.suit(o.suit ?? "#121214"), white = M.ceramic(), shoe = M.shoe();
    // the body is one smooth bean: a lathed torso whose rounded bottom hides the hips, so nothing creases when he leans
    this.root.add(this.pelvis); this.pelvis.add(new THREE.Mesh(new THREE.SphereGeometry(0.46, 40, 28).scale(1, 0.68, 0.88), suit), this.spine);
    this.spine.position.y = 0.04; const torso = new THREE.Mesh(new THREE.LatheGeometry(PROFILE, 64).scale(1, 1, DEPTH), suit); this.spine.add(torso, this.chest);
    this.chest.position.y = 0.62;
    // shirt and lapels lie ON the torso (they are patches of its surface, a hair proud of it), so they curve with the body
    const patch = (y0: number, y1: number, edge: (k: number) => [number, number], off: number, m: THREE.Material) => { const rows = 22, cols = 8, pos: number[] = [], idx: number[] = [];
      for (let a = 0; a <= rows; a++) { const k = a / rows, y = y0 + (y1 - y0) * k, [t0, t1] = edge(k), r = girth(y) + off; for (let b = 0; b <= cols; b++) { const th = t0 + (t1 - t0) * (b / cols); pos.push(r * Math.sin(th), y, r * Math.cos(th) * DEPTH); } }
      for (let a = 0; a < rows; a++) for (let b = 0; b < cols; b++) { const q = a * (cols + 1) + b, n = q + cols + 1; idx.push(q, n, q + 1, q + 1, n, n + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const mesh = new THREE.Mesh(g, m); (m as THREE.MeshStandardMaterial).side = THREE.DoubleSide; return mesh; };
    const V = (k: number) => 0.6 * Math.pow(1 - k, 0.85), shirt = M.plastic("#EFECE6", 0.75), lapel = M.suit(o.tie === false ? "#6A6D76" : "#232328");
    this.spine.add(patch(0.975, 0.36, (k) => [-V(k), V(k)], 0.006, shirt));
    for (const sd of [-1, 1]) this.spine.add(patch(0.975, 0.3, (k) => { const inner = V(Math.min(1, k * 1.105)), w = 0.12 + 0.2 * Math.sin(Math.min(1, k / 0.42) * Math.PI / 2) - 0.32 * Math.pow(Math.max(0, (k - 0.42) / 0.58), 1.3); return [sd * (inner - 0.012), sd * (inner + Math.max(0.004, w))]; }, 0.016, lapel));
    if (o.tie !== false) { const red = new THREE.MeshStandardMaterial({ color: "#C9151C", roughness: 0.62 }); this.tie.position.set(0, 0.275, 0.385); const knot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 20, 14).scale(0.95, 0.8, 0.6), red); knot.position.set(0, -0.02, 0.0); const s = new THREE.Shape(); [[-0.04, 0], [0.04, 0], [0.088, -0.4], [0, -0.5], [-0.088, -0.4]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3 }).translate(0, -0.04, -0.009), red); blade.rotation.x = -0.4; this.tie.add(knot, blade); this.chest.add(this.tie); }
    // neck and head
    this.neck.position.y = 0.36; this.chest.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.16, 24).translate(0, 0.3, 0), white), this.neck); this.neck.add(this.head);
    this.head.position.y = 0.56; this.head.add(new THREE.Mesh(new THREE.SphereGeometry(0.62, 56, 40).scale(1, 0.95, 0.97), white));
    const eye = new THREE.MeshStandardMaterial({ color: "#060607", roughness: 0.25 }); for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12).scale(1, 1.22, 0.5), eye); e.position.set(sd * 0.215, 0.09, 0.565); e.rotation.y = sd * 0.36; this.head.add(e); }
    // arms: [0] is his left (+x), [1] his right (−x)
    // a limb is two capsules of one radius whose round ends sit exactly on the joints, so an elbow or a knee bends as one smooth tube
    for (const sd of [1, -1]) { const shoulder = new THREE.Group(), elbow = new THREE.Group(), hand = new THREE.Group(); shoulder.position.set(sd * 0.53, 0.2, 0); elbow.position.y = -0.36; hand.position.y = -0.4;
      shoulder.add(cap(0.172, 0.36, suit), elbow); elbow.add(cap(0.172, 0.27, suit), new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.178, 0.045, 28).translate(0, -0.285, 0), white), hand); hand.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), white));
      this.chest.add(shoulder); this.arms.push({ shoulder, elbow, hand }); }
    // legs
    for (const sd of [1, -1]) { const hip = new THREE.Group(), knee = new THREE.Group(), foot = new THREE.Group(); hip.position.set(sd * 0.25, -0.08, 0); knee.position.y = -LA; foot.position.y = -LB;
      hip.add(cap(0.2, LA, suit), knee); knee.add(cap(0.2, LB - 0.13, suit), foot); foot.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 36, 24).scale(0.5, 0.36, 0.74).translate(0, 0.04, 0.1), shoe));
      this.pelvis.add(hip); this.legs.push({ hip, knee, foot }); }
    shadow(this.root); this.root.scale.setScalar(o.scale ?? 1); this.pose({});
  }
  pose(p: Pose) {
    const hipY = HIP - (p.drop ?? 0); this.pelvis.position.set(p.sway ?? 0, hipY, 0); this.spine.rotation.set(p.lean ?? 0, p.twist ?? 0, 0); this.chest.rotation.set(p.chest ?? 0, 0, 0);
    this.neck.rotation.set((p.headX ?? 0) * 0.45, (p.headY ?? 0) * 0.5, 0); this.head.rotation.set((p.headX ?? 0) * 0.55, (p.headY ?? 0) * 0.5, p.headZ ?? 0); this.tie.rotation.x = p.tie ?? 0;
    [p.armL ?? [0, 0.16, 0.15], p.armR ?? [0, 0.16, 0.15]].forEach(([pitch, roll, bend, curl], i) => { const a = this.arms[i], sd = i ? -1 : 1; a.shoulder.rotation.set(-pitch, 0, sd * roll); a.elbow.rotation.set(-bend, 0, -sd * (curl ?? 0)); });
    [p.footL ?? [STANCE, 0], p.footR ?? [-STANCE, 0]].forEach(([fx, fz], i) => {
      const L = this.legs[i], sd = i ? -1 : 1;
      if (p.sit) { L.hip.rotation.set(-1.5, 0, sd * 0.12); L.knee.rotation.set(1.45, 0, 0); L.foot.rotation.set(0.05, 0, 0); return; }
      const dx = fx - (sd * 0.25 + (p.sway ?? 0)), dy = hipY - 0.08 - ANKLE, dz = fz, roll = Math.atan2(dx, dy), len = Math.min(Math.hypot(dx, dy, dz), LA + LB - 0.002), lat = Math.hypot(dx, dy), phi = Math.atan2(dz, lat);
      const ga = Math.acos((LA * LA + len * len - LB * LB) / (2 * LA * len)), flex = Math.PI - Math.acos((LA * LA + LB * LB - len * len) / (2 * LA * LB));
      L.hip.rotation.set(-(phi + ga), 0, roll); L.knee.rotation.set(flex, 0, 0); L.foot.rotation.set(phi + ga - flex, 0, -roll);
    });
    this.root.updateMatrixWorld(true);
  }
  /** where a hand is, in the world (for putting something in it) */
  handPos(right = true, out = new THREE.Vector3()) { return this.arms[right ? 1 : 0].hand.getWorldPosition(out); }
  headPos(out = new THREE.Vector3()) { return this.head.getWorldPosition(out); }
}
