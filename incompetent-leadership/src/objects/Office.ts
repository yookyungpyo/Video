import * as THREE from "three";
import { Employee } from "../characters/Employee";
import { M, shadow } from "../effects/Lighting";

/** The office on the back strip: two white desks with monitors, keyboards, grey chairs, a lamp each, papers — and
 *  the two people who work at them, facing the leader across their monitors. Everything here is one piece: when the strip is cut
 *  off it leaves as a whole. */
const box = (w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
export class Office {
  root = new THREE.Group(); staff: Employee[] = []; lamps: THREE.Mesh[] = [];
  constructor() {
    const white = M.plastic("#F1EEE8", 0.55), black = M.plastic("#0C0C0E", 0.35), grey = M.plastic("#6A6D75", 0.7), dark = M.plastic("#26272B", 0.6), glow = new THREE.MeshStandardMaterial({ color: "#1b1e26", emissive: new THREE.Color("#AEB9D6"), emissiveIntensity: 0.55, roughness: 0.3 });
    const desk = (x: number, z: number, typing: boolean, ph: number) => {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI;
      g.add(box(2.0, 0.08, 1.0, white, 0, 1.0, 0), box(0.08, 0.96, 0.92, white, -0.92, 0.48, 0), box(0.08, 0.96, 0.92, white, 0.92, 0.48, 0), box(1.76, 0.5, 0.05, white, 0, 0.7, -0.42));
      g.add(box(0.95, 0.58, 0.05, black, 0, 1.55, -0.22), box(0.87, 0.5, 0.012, glow, 0, 1.55, -0.19), box(0.1, 0.24, 0.06, black, 0, 1.16, -0.25), box(0.36, 0.03, 0.22, black, 0, 1.055, -0.25), box(0.7, 0.035, 0.24, dark, 0, 1.06, 0.18));
      g.add(box(0.36, 0.05, 0.5, white, 0.68, 1.065, 0.12), box(0.36, 0.02, 0.5, M.paper(), 0.69, 1.1, 0.13));
      // the lamp: a thin stem, an arm, a head that gives off a little light
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 10).translate(0, 0.31, 0), dark); stem.position.set(-0.74, 1.04, -0.28); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.5, 10).rotateZ(Math.PI / 2).translate(0.23, 0.62, 0), dark); arm.position.copy(stem.position);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.09), new THREE.MeshStandardMaterial({ color: "#F4F1EB", emissive: new THREE.Color("#FFF2DC"), emissiveIntensity: 2.4 })); head.position.set(-0.36, 1.655, -0.28); g.add(stem, arm, head, box(0.2, 0.025, 0.14, dark, -0.74, 1.05, -0.28)); this.lamps.push(head);
      // the chair, and who sits on it
      const chair = new THREE.Group(); chair.position.set(0, 0, 0.78); chair.add(box(0.66, 0.1, 0.62, grey, 0, 0.62, 0), box(0.62, 0.72, 0.09, grey, 0, 1.05, 0.3), new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 12).translate(0, 0.33, 0), dark));
      for (let k = 0; k < 5; k++) { const leg = box(0.36, 0.04, 0.05, dark, 0.18, 0.06, 0); const p = new THREE.Group(); p.rotation.y = (k / 5) * Math.PI * 2; p.add(leg); chair.add(p); } g.add(chair);
      const e = new Employee(typing, ph); e.root.position.set(0, 0.02, 0.8); e.root.rotation.y = Math.PI; g.add(e.root); this.staff.push(e); this.root.add(g);
    };
    desk(-1.6, -5.0, true, 0); desk(2.2, -4.7, false, 2.1); shadow(this.root); this.lamps.forEach((l) => (l.castShadow = false));
  }
  work(t: number) { this.staff.forEach((e) => e.work(t)); }
}
