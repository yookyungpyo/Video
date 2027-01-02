import * as THREE from "three";
import { hash } from "../config";
import { ENV } from "../effects/Lighting";
import { type Body, thrown } from "../effects/Physics";

/** Coins: silver, with a rim and a reeded edge, in stacks of different heights on the front strip of the floor.
 *  When that strip is cut away each coin becomes a thrown body — its own velocity, its own spin, its own instant. */
export const COIN_R = 0.36, COIN_T = 0.08;
/** a coin: a flat face inside a raised rim, a reeded edge (real ridges, not a texture), and face UVs laid flat so a relief can be struck on it */
export const coinGeometry = (r = COIN_R, t = COIN_T) => { const d = 0.009, prof = [[0.0001, -t / 2 + d], [r - 0.07, -t / 2 + d], [r - 0.055, -t / 2], [r - 0.012, -t / 2], [r, -t / 2 + 0.012], [r, t / 2 - 0.012], [r - 0.012, t / 2], [r - 0.055, t / 2], [r - 0.07, t / 2 - d], [0.0001, t / 2 - d]], seg = 144;
  const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute, n = prof.length;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), rad = Math.hypot(x, z), ring = i % n, col = Math.floor(i / n); if (rad > r - 0.001 && col % 2) { const k = 1 - 0.022; p.setX(i, x * k); p.setZ(i, z * k); }
    if (ring <= 1 || ring >= n - 2) uv.setXY(i, 0.5 + x / (2 * (r - 0.07)) * 0.46, 0.5 + z / (2 * (r - 0.07)) * 0.46); else uv.setXY(i, 0.004, 0.004); }
  g.computeVertexNormals(); return g; };
/** what is struck on the face: a ring of beads, a line, and the sign for money — as a height map */
const relief = () => { const c = document.createElement("canvas"); c.width = c.height = 512; const x = c.getContext("2d")!; x.fillStyle = "#6a6a6a"; x.fillRect(0, 0, 512, 512); x.translate(256, 256); x.filter = "blur(1.5px)";
  x.strokeStyle = "#c8c8c8"; x.lineWidth = 7; x.beginPath(); x.arc(0, 0, 196, 0, 7); x.stroke(); x.fillStyle = "#d8d8d8"; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2; x.beginPath(); x.arc(Math.cos(a) * 216, Math.sin(a) * 216, 7, 0, 7); x.fill(); }
  x.fillStyle = "#ffffff"; x.font = '900 270px "Pretendard", sans-serif'; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("\u20A9", 0, 14); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
export const coinMaterial = () => new THREE.MeshPhysicalMaterial({ color: "#C6C8CC", metalness: 1, roughness: 0.24, envMap: ENV.tex, envMapIntensity: 0.8, bumpMap: relief(), bumpScale: 2.2 });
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
