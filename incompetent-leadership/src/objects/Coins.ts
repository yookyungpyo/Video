import * as THREE from "three";
import { hash } from "../config";
import { LINES, M } from "../effects/Lighting";
import { type Body, thrown } from "../effects/Physics";

/** Coins: silver, with a rim and a reeded edge, in stacks of different heights on the front strip of the floor.
 *  When that strip is cut away each coin becomes a thrown body — its own velocity, its own spin, its own instant. */
export const COIN_R = 0.36, COIN_T = 0.08;
export const coinGeometry = (r = COIN_R, t = COIN_T) => new THREE.LatheGeometry([[0, t / 2 - 0.014], [r - 0.2, t / 2 - 0.014], [r - 0.185, t / 2 - 0.004], [r - 0.16, t / 2 - 0.004], [r - 0.145, t / 2 - 0.014], [r - 0.085, t / 2 - 0.014], [r - 0.06, t / 2], [r - 0.012, t / 2], [r, t / 2 - 0.012], [r, -t / 2 + 0.012], [r - 0.012, -t / 2], [r - 0.06, -t / 2], [r - 0.085, -t / 2 + 0.014], [0, -t / 2 + 0.014]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 72);
export const coinMaterial = () => { const t = LINES.clone(); t.repeat.set(9, 1); t.needsUpdate = true; const m = M.steel(0) as THREE.MeshPhysicalMaterial; m.anisotropy = 0; m.roughnessMap = null; m.roughness = 0.22; m.envMapIntensity = 0.75; m.bumpMap = t; m.bumpScale = 0.55; m.color.set("#C2C4C9"); return m; };
/** stacks: x, z, how many */
const STACKS: [number, number, number][] = [[2.5, 1.72, 17], [3.4, 1.86, 13], [4.35, 1.7, 10], [5.3, 1.9, 7], [6.2, 1.72, 5], [7.05, 1.95, 3], [7.9, 1.75, 2], [3.0, 2.8, 9], [4.6, 2.95, 6], [6.0, 2.8, 4], [8.5, 2.3, 6], [2.2, 3.5, 11], [5.4, 3.7, 4], [7.3, 3.3, 8], [3.9, 4.1, 3], [8.3, 4.0, 5]];
export class Coins {
  mesh: THREE.InstancedMesh; bodies: Body[] = []; home: THREE.Matrix4[] = []; hero = new THREE.Mesh(coinGeometry(), coinMaterial()); private d = new THREE.Object3D();
  constructor() {
    const n = STACKS.reduce((s, k) => s + k[2], 0); this.mesh = new THREE.InstancedMesh(coinGeometry(), coinMaterial(), n); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.hero.castShadow = true;
    let i = 0; STACKS.forEach(([x, z, count], s) => { for (let k = 0; k < count; k++, i++) {
      const p = new THREE.Vector3(x + (hash(i, 1) - 0.5) * 0.035, COIN_T * (k + 0.5), z + (hash(i, 2) - 0.5) * 0.035), q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, hash(i, 3) * 6.28, 0)), top = k / count;
      this.home.push(new THREE.Matrix4().compose(p, q0, new THREE.Vector3(1, 1, 1)));
      // the blow comes from the cut line behind them (z = 1): they are kicked forward and up, the top of a stack more than its foot
      this.bodies.push({ p, q0, v: new THREE.Vector3((hash(i, 4) - 0.5) * 3.4, 2.2 + 5.5 * top * hash(i, 5) + 1.5 * hash(i, 6), 1.2 + 3.6 * hash(i, 7) * (0.4 + top)), axis: new THREE.Vector3(hash(i, 8) - 0.5, (hash(i, 9) - 0.5) * 0.5, hash(i, 10) - 0.5).normalize(), spin: 4 + 11 * hash(i, 11), delay: 0.02 * (count - k) * hash(i, 12) + 0.03 * hash(s, 13) });
    } });
    this.rest();
  }
  get top() { return new THREE.Vector3(STACKS[0][0], COIN_T * STACKS[0][2], STACKS[0][1]); }
  rest() { this.home.forEach((m, i) => this.mesh.setMatrixAt(i, m)); this.mesh.instanceMatrix.needsUpdate = true; }
  /** `s` seconds (already bent) after the cut; `slab` is the falling strip's motion, which they share until they leave it */
  fall(s: number) { this.bodies.forEach((b, i) => { thrown(this.d, b, s); this.d.updateMatrix(); this.mesh.setMatrixAt(i, this.d.matrix); }); this.mesh.instanceMatrix.needsUpdate = true; }
}
