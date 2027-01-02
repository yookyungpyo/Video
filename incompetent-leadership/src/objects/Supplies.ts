import * as THREE from "three";
import { hash } from "../config";
import { LINES, M, shadow } from "../effects/Lighting";
import { type Body, sheet, thrown } from "../effects/Physics";

/** The small things: a roll of tissue, a nest of paper cups, a ream of copy paper with loose sheets on it, pencils,
 *  a stapler. Shot as if they were heavy plant. Each one is its own object, so each can fall its own way. */
export class Supplies {
  root = new THREE.Group(); roll = new THREE.Group(); cups: THREE.Mesh[] = []; ream = new THREE.Group(); sheets: THREE.InstancedMesh; sheetBodies: Body[] = []; pencils: THREE.Mesh[] = []; stapler: THREE.Mesh;
  static ROLL = new THREE.Vector3(3.1, 0.66, -1.05); static CUPS = new THREE.Vector3(5.3, 0, 0.1); static REAM = new THREE.Vector3(6.9, 0, -1.5);
  constructor() {
    const paper = M.paper(), white = M.plastic("#F4F1EB", 0.8);
    // the roll: a thick tube of paper round a card core; it lies on its side, so it can roll
    const R = 0.66, r = 0.21, L = 0.78, t = LINES.clone(); t.repeat.set(1, 1); t.rotation = Math.PI / 2; t.needsUpdate = true;
    const body = new THREE.Mesh(new THREE.LatheGeometry([[r, -L / 2], [R - 0.03, -L / 2], [R, -L / 2 + 0.03], [R, L / 2 - 0.03], [R - 0.03, L / 2], [r, L / 2], [r, -L / 2]].map(([x, y]) => new THREE.Vector2(x, y)), 72), new THREE.MeshStandardMaterial({ color: "#F4F1EB", roughness: 0.95, bumpMap: t, bumpScale: 0.8 }));
    const core = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.004, r + 0.004, L - 0.005, 40, 1, true), new THREE.MeshStandardMaterial({ color: "#B9B2A6", roughness: 0.9, side: THREE.BackSide }));
    const inner = new THREE.Group(); inner.add(body, core); inner.rotation.x = Math.PI / 2; this.roll.add(inner); this.roll.position.copy(Supplies.ROLL);
    // the cups: thin-walled, rimmed, nested
    const cup = new THREE.LatheGeometry([[0, 0.012], [0.2, 0.012], [0.21, 0], [0.31, 0.62], [0.335, 0.63], [0.335, 0.655], [0.3, 0.655], [0.2, 0.03], [0, 0.03]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(cup, white); m.position.set(Supplies.CUPS.x, 0.13 * k, Supplies.CUPS.z); m.userData.home = m.position.clone(); this.cups.push(m); }
    // the ream, and the loose sheets on top of it
    const side = LINES.clone(); side.repeat.set(1, 1); side.rotation = Math.PI / 2; side.needsUpdate = true;
    const block = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.4, 1.7), new THREE.MeshStandardMaterial({ color: "#F1EEE8", roughness: 0.9, bumpMap: side, bumpScale: 1.2 })); block.position.y = 0.2; this.ream.add(block); this.ream.position.copy(Supplies.REAM); this.ream.rotation.y = 0.3;
    const N = 90; this.sheets = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.2, 1.66, 4, 6).rotateX(-Math.PI / 2), paper, N); this.sheets.frustumCulled = false; this.sheets.castShadow = true;
    for (let i = 0; i < N; i++) this.sheetBodies.push({ p: new THREE.Vector3(Supplies.REAM.x + (hash(i, 1) - 0.5) * 0.06, 0.41 + i * 0.0035, Supplies.REAM.z + (hash(i, 2) - 0.5) * 0.06), q0: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.3 + (hash(i, 3) - 0.5) * 0.08, 0)), v: new THREE.Vector3((hash(i, 4) - 0.35) * 5.5, 2.5 + 4.5 * hash(i, 5), (hash(i, 6) - 0.5) * 6), axis: new THREE.Vector3(hash(i, 7) - 0.5, 0.2, hash(i, 8) - 0.5).normalize(), spin: 2 + 5 * hash(i, 9), delay: 0.012 * (N - i) * hash(i, 10) });
    // pencils and a stapler
    const lead = M.plastic("#2B2C31", 0.45); for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.15, 6).rotateZ(Math.PI / 2), lead); p.add(new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6).rotateZ(-Math.PI / 2).translate(0.645, 0, 0), M.plastic("#D9D3C6", 0.7)), new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.1, 12).rotateZ(Math.PI / 2).translate(-0.56, 0, 0), M.steel(0))); p.position.set(4.25 + 0.2 * k, 0.045, -2.05 + 0.13 * k); p.rotation.y = 0.5 + 0.22 * k; p.userData.home = p.position.clone(); p.userData.rot = p.rotation.y; this.pencils.push(p); }
    this.stapler = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.2), M.plastic("#0E0E10", 0.3)); this.stapler.position.set(7.95, 0.1, 0.25); this.stapler.rotation.y = -0.5;
    this.root.add(this.roll, ...this.cups, this.ream, this.sheets, ...this.pencils, this.stapler); shadow(this.root);
    const mk = (o: THREE.Object3D, v: number[], axis: number[], spin: number, delay: number): Body => ({ p: o.position.clone(), q0: o.quaternion.clone(), v: new THREE.Vector3(...v), axis: new THREE.Vector3(...axis).normalize(), spin, delay });
    this.bodies = [[this.roll, mk(this.roll, [3.4, 1.4, 0.5], [0, 0, -1], 5.2, 0.16)], ...this.cups.map((c, k) => [c, mk(c, [1.6 + 0.5 * hash(k, 21), 3.2 + 0.7 * k, (hash(k, 22) - 0.5) * 2.4], [hash(k, 23) - 0.5, 0.2, hash(k, 24) - 0.5], 4 + 5 * hash(k, 25), 0.1 + (4 - k) * 0.085)] as [THREE.Object3D, Body]),
      [this.ream, mk(this.ream, [1.5, 0.9, -0.3], [0.2, 0.1, -1], 1.7, 0.24)], ...this.pencils.map((c, k) => [c, mk(c, [2 + k * 0.5, 3.4 + hash(k, 26), -1 + k], [1, 0.4, hash(k, 27)], 9 + 4 * k, 0.05 + 0.05 * k)] as [THREE.Object3D, Body]), [this.stapler, mk(this.stapler, [1.1, 2.2, 0.8], [0.3, 1, 0.5], 6, 0.2)]];
    this.fall(-1);
  }
  bodies: [THREE.Object3D, Body][] = []; private d = new THREE.Object3D();
  /** `s` seconds (already bent) after the cut; before it everything is at rest */
  fall(s: number) {
    for (const [o, b] of this.bodies) thrown(o, b, Math.max(0, s));
    if (s > 0 && s < 0.16) { this.roll.position.x += 0.9 * s * s * 8; this.roll.rotation.z = -s * s * 10; }   // the roll starts to turn before it leaves the floor
    this.sheetBodies.forEach((b, i) => { sheet(this.d, b, Math.max(0, s), hash(i, 31)); this.d.updateMatrix(); this.sheets.setMatrixAt(i, this.d.matrix); }); this.sheets.instanceMatrix.needsUpdate = true;
  }
}
