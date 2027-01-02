import * as THREE from "three";
import { clamp } from "../config";

/** Motion that obeys weight, as functions of time (so any frame can be asked for in any order).
 *  Nothing here is stepped: a body is thrown with a velocity and a spin and gravity does the rest; it may bounce once
 *  on a plane while that plane is still there. Paper falls through air: it is slowed and it side-slips. */
export const G = 15;   // the stage is at toy scale; this reads as heavy
const q = new THREE.Quaternion(), ax = new THREE.Vector3();
export type Body = { p: THREE.Vector3; v: THREE.Vector3; axis: THREE.Vector3; spin: number; q0: THREE.Quaternion; delay: number };
/** place `o` where a thrown body is `t` seconds after its release */
export const thrown = (o: THREE.Object3D, b: Body, t: number, g = G) => { const s = Math.max(0, t - b.delay); o.position.set(b.p.x + b.v.x * s, b.p.y + b.v.y * s - 0.5 * g * s * s, b.p.z + b.v.z * s); o.quaternion.copy(b.q0); if (s > 0) o.quaternion.premultiply(q.setFromAxisAngle(b.axis, b.spin * s)); };
/** a sheet of paper let go: gravity against drag (it reaches a slow terminal speed), a swing from side to side, a tumble */
export const sheet = (o: THREE.Object3D, b: Body, t: number, k: number) => {
  const s = Math.max(0, t - b.delay), vt = 2.2 + 1.8 * k, fall = vt * (s - (1 - Math.exp(-s * 1.6)) / 1.6), drift = 1 - Math.exp(-s * 1.2), sw = Math.sin(s * (3.2 + 2.5 * k) + k * 6.28);
  o.position.set(b.p.x + b.v.x * drift + 0.55 * sw * drift, b.p.y + b.v.y * drift * 0.5 - fall, b.p.z + b.v.z * drift + 0.4 * Math.cos(s * (2.6 + 2 * k) + k * 9) * drift);
  o.quaternion.copy(b.q0); if (s > 0) o.quaternion.premultiply(q.setFromAxisAngle(b.axis, b.spin * drift + 0.9 * sw)).premultiply(q.setFromAxisAngle(ax.set(0, 1, 0), s * (0.8 + k)));
};
/** Time as the cut bends it: it stops for the hit, crawls for a third of a second, then runs ahead and settles back to real time.
 *  Returns seconds of simulated time since the cut. */
export const bend = (t: number, cut: number, hold = 2 / 30, slow = 0.35, slowRate = 0.28, fast = 1.55) => {
  const d = t - cut; if (d <= 0) return d; if (d < hold) return 0; const a = d - hold; if (a < slow) return a * slowRate;
  const b = a - slow, ramp = clamp(b / 0.25); return slow * slowRate + b * (slowRate + (fast - slowRate) * ramp * (2 - ramp) * 0.5 + (fast - slowRate) * 0.5 * ramp);
};
