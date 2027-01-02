import * as THREE from "three";
import { M, shadow } from "../effects/Lighting";

/** A round, minimal figure with a real skeleton: root › pelvis › spine › chest › neck › head, shoulders › upper arm ›
 *  forearm › hand, upper leg › lower leg › foot. It faces +z; its right hand is on −x. Feet are placed and the legs
 *  are solved for them, so lowering the pelvis bends the knees and the shoes stay where they are. */
export type Arm = [pitch: number, roll: number, elbow: number, curl?: number];      // pitch + = forward and up, roll + = out to the side, elbow + = bent forward, curl + = forearm folded in towards the body
export type Pose = { drop?: number; sway?: number; lean?: number; twist?: number; chest?: number; headX?: number; headY?: number; headZ?: number; armL?: Arm; armR?: Arm; footL?: [number, number]; footR?: [number, number]; tie?: number; sit?: boolean };
const LA = 0.34, LB = 0.34, ANKLE = 0.14, HIP = 0.86, STANCE = 0.27;
const cap = (r: number, len: number, m: THREE.Material) => new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 16).translate(0, -len / 2, 0), m);

export class Character {
  root = new THREE.Group(); pelvis = new THREE.Group(); spine = new THREE.Group(); chest = new THREE.Group(); neck = new THREE.Group(); head = new THREE.Group(); tie = new THREE.Group();
  arms: { shoulder: THREE.Group; elbow: THREE.Group; hand: THREE.Group }[] = []; legs: { hip: THREE.Group; knee: THREE.Group; foot: THREE.Group }[] = [];
  constructor(o: { suit?: string; tie?: boolean; scale?: number } = {}) {
    const suit = M.suit(o.suit ?? "#121214"), white = M.ceramic(), shoe = M.shoe();
    this.root.add(this.pelvis); this.pelvis.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20).scale(1.02, 0.62, 0.86), suit), this.spine);
    this.spine.position.y = 0.04; this.spine.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 40, 28).scale(1.12, 1.22, 0.98).translate(0, 0.44, 0), suit), this.chest);
    this.chest.position.y = 0.62;
    // shirt, lapels, tie
    const tri = (pts: number[][], m: THREE.Material, z: number, tilt: number) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }); const mesh = new THREE.Mesh(g, m); mesh.position.set(0, 0.0, z); mesh.rotation.x = tilt; return mesh; };
    this.chest.add(tri([[-0.2, 0.3], [0.2, 0.3], [0, -0.22]], white, 0.415, -0.3));
    const lapel = M.suit("#1D1D21"); this.chest.add(tri([[-0.2, 0.31], [-0.03, -0.24], [-0.3, 0.02]], lapel, 0.425, -0.3), tri([[0.2, 0.31], [0.03, -0.24], [0.3, 0.02]], lapel, 0.425, -0.3));
    if (o.tie !== false) { const red = M.red(0.5); this.tie.position.set(0, 0.27, 0.47); this.tie.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.05).translate(0, -0.03, 0), red)); const s = new THREE.Shape(); [[-0.045, 0], [0.045, 0], [0.085, -0.4], [0, -0.5], [-0.085, -0.4]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false }).translate(0, -0.06, -0.011), red); blade.rotation.x = -0.22; this.tie.add(blade); this.chest.add(this.tie); }
    // neck and head
    this.neck.position.y = 0.36; this.chest.add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.16, 24).translate(0, 0.3, 0), white), this.neck); this.neck.add(this.head);
    this.head.position.y = 0.56; this.head.add(new THREE.Mesh(new THREE.SphereGeometry(0.62, 56, 40).scale(1, 0.95, 0.97), white));
    const eye = new THREE.MeshStandardMaterial({ color: "#060607", roughness: 0.25 }); for (const sd of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12).scale(1, 1.22, 0.5), eye); e.position.set(sd * 0.215, 0.09, 0.565); e.rotation.y = sd * 0.36; this.head.add(e); }
    // arms: [0] is his left (+x), [1] his right (−x)
    for (const sd of [1, -1]) { const shoulder = new THREE.Group(), elbow = new THREE.Group(), hand = new THREE.Group(); shoulder.position.set(sd * 0.53, 0.2, 0); elbow.position.y = -0.36; hand.position.y = -0.4;
      shoulder.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), suit), cap(0.175, 0.3, suit), elbow); elbow.add(cap(0.165, 0.24, suit), new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 20).translate(0, -0.31, 0), white), hand); hand.add(new THREE.Mesh(new THREE.SphereGeometry(0.21, 28, 20).scale(1, 0.96, 0.96), white));
      this.chest.add(shoulder); this.arms.push({ shoulder, elbow, hand }); }
    // legs
    for (const sd of [1, -1]) { const hip = new THREE.Group(), knee = new THREE.Group(), foot = new THREE.Group(); hip.position.set(sd * 0.25, -0.08, 0); knee.position.y = -LA; foot.position.y = -LB;
      hip.add(cap(0.2, LA - 0.12, suit), knee); knee.add(cap(0.185, LB - 0.14, suit), foot); foot.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 28, 18).scale(0.5, 0.36, 0.74).translate(0, 0.04, 0.1), shoe));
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
