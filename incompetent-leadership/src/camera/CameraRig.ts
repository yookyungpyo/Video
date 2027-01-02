import * as THREE from "three";
import { lens } from "../config";

/** The camera as a cinematographer would describe it: where it stands, what it looks at, which lens, how far it is
 *  rolled. Paths are Catmull-Rom curves through points in space, walked by a 0…1 value that GSAP eases. */
const v = new THREE.Vector3(), m = new THREE.Matrix4();
export class CameraRig {
  constructor(public cam: THREE.PerspectiveCamera) {}
  shot(pos: THREE.Vector3, target: THREE.Vector3, mm: number, roll = 0) { this.cam.position.copy(pos); this.cam.fov = lens(mm); this.cam.up.set(0, 1, 0); this.cam.lookAt(target); if (roll) this.cam.rotateZ(roll); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); return pos.distanceTo(target); }
  /** a hit: the camera is knocked and rings down */
  shake(t: number, at: number, amp: number, dur = 0.35) { const d = t - at; if (d < 0 || d > dur * 2.5) return; const e = amp * Math.exp((-4.5 * d) / dur); this.cam.position.x += e * Math.sin(d * 71 + 1); this.cam.position.y += e * Math.cos(d * 83); this.cam.rotateZ(e * 0.35 * Math.sin(d * 57)); this.cam.updateMatrixWorld(); }
  /** where a point in the world lands on the 1080 × 1920 frame */
  project(p: THREE.Vector3) { v.copy(p).project(this.cam); return [(v.x + 1) * 540, (1 - v.y) * 960, v.z] as const; }
}
export const path = (pts: number[][], tension = 0.5) => new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, "catmullrom", tension);
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
