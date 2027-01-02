import * as THREE from "three";
import { COL, hash } from "../config";

/** Confetti: hundreds of small red and white cards, one draw call. Some are already in the air when the scene opens
 *  (they are what the flying paper turns into); the rest are fired from both sides at the moment of triumph. Each has
 *  its own velocity, drag, spin and flutter — and all of it is a function of time. */
export class Confetti {
  mesh: THREE.InstancedMesh; private n: number; private d = new THREE.Object3D(); private c = new THREE.Color();
  constructor(n = 640) {
    this.n = n; this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 0.11), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, side: THREE.DoubleSide, emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.05 }), n); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    for (let i = 0; i < n; i++) this.mesh.setColorAt(i, this.c.set(hash(i, 1) < 0.46 ? COL.red : hash(i, 1) < 0.9 ? "#F4F1EB" : "#D9D6CF"));
    this.mesh.instanceColor!.needsUpdate = true;
  }
  /** `t` is seconds into the scene; `burst` is when the two cannons fire; everything is around `at` */
  update(t: number, burst: number, at: THREE.Vector3) {
    for (let i = 0; i < this.n; i++) {
      const k = hash(i, 2), early = i < this.n * 0.28, size = 0.7 + 0.9 * hash(i, 3); let x: number, y: number, z: number, live = true;
      if (early) { const s = t + 1.6 * hash(i, 4), vt = 1.5 + 1.6 * k; x = at.x + (hash(i, 5) - 0.5) * 7.5 + 0.5 * Math.sin(s * (2 + 2 * k) + i); y = at.y + 5.2 + 2.5 * hash(i, 6) - vt * s; z = at.z + (hash(i, 7) - 0.5) * 6 + 0.4 * Math.cos(s * 2.3 + i); }
      else { const s = t - burst - 0.12 * hash(i, 4); if (s < 0) { live = false; x = y = z = 0; } else { const sd = i % 2 ? 1 : -1, drag = 1.5, e = (1 - Math.exp(-drag * s)) / drag, vx = -sd * (2.2 + 5.5 * hash(i, 5)), vy = 8 + 9 * hash(i, 6), vz = (hash(i, 7) - 0.5) * 7, vt = 1.3 + 1.5 * k;
        x = at.x + sd * 3.6 + vx * e + 0.45 * Math.sin(s * (2.2 + 2 * k) + i); y = at.y + 0.3 + vy * e - vt * (s - e); z = at.z + 0.6 + vz * e + 0.35 * Math.cos(s * 2.6 + i); } }
      this.d.position.set(x, y, z); this.d.rotation.set(t * (3 + 7 * k) + i, t * (2 + 5 * hash(i, 8)) + i * 0.7, t * (1 + 4 * hash(i, 9))); this.d.scale.setScalar(live ? size : 0); this.d.updateMatrix(); this.mesh.setMatrixAt(i, this.d.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
