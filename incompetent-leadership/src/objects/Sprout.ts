import * as THREE from "three";
import { COL, clamp, smooth } from "../config";

/** The sprout — the only green thing in the film, and only at the end. It is not scaled up: the stem is drawn out
 *  along its own curve, and then each of the two leaves opens on its hinge, one after the other.
 *  With it, the crack it comes out of. */
export class Sprout {
  root = new THREE.Group(); crack = new THREE.Group(); glow = new THREE.PointLight(COL.lime, 0, 3.2, 2); private stem: THREE.Mesh; private leaves: THREE.Group[] = []; private curve: THREE.CatmullRomCurve3; private mat: THREE.MeshStandardMaterial;
  constructor() {
    this.mat = new THREE.MeshStandardMaterial({ color: "#B2EC48", roughness: 0.48, emissive: new THREE.Color(COL.lime), emissiveIntensity: 0.1, side: THREE.DoubleSide, vertexColors: true });
    this.curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.04, 0), new THREE.Vector3(0.012, 0.1, 0.004), new THREE.Vector3(0.045, 0.23, 0.012), new THREE.Vector3(0.055, 0.36, 0.006), new THREE.Vector3(0.03, 0.47, -0.004)]);
    this.stem = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: "#A6E23F", roughness: 0.5, emissive: new THREE.Color(COL.lime), emissiveIntensity: 0.08 })); this.stem.castShadow = true; this.root.add(this.stem);
    // a leaf: pointed at both ends, folded a little along its midrib, curved along its length; the veins are in its colour
    const leaf = () => { const nu = 14, nv = 8, pos: number[] = [], colr: number[] = [], idx: number[] = [], Lf = 0.36, Wf = 0.105, c0 = new THREE.Color("#C6F86A"), c1 = new THREE.Color("#86C92A");
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = (j / nv) * 2 - 1, w = Wf * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.8)), 0.85), x = v * w; pos.push(x, Math.abs(x) * 0.5 + 0.09 * Math.sin(u * Math.PI * 0.9) - 0.1 * u * u, u * Lf); const vein = Math.max(Math.exp(-((v * 9) ** 2)), 0.55 * Math.exp(-(((((Math.abs(v) * 1.7 + u * 3.2) % 0.5) - 0.25) * 16) ** 2))), c = c0.clone().lerp(c1, vein * 0.85); colr.push(c.r, c.g, c.b); }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, this.mat); m.castShadow = true; const hinge = new THREE.Group(); hinge.add(m); return hinge; };
    for (const sd of [1, -1]) { const h = leaf(); h.rotation.y = sd > 0 ? 0.5 : Math.PI + 0.35; this.leaves.push(h); this.root.add(h); }
    this.glow.position.set(0, 0.3, 0.1); this.root.add(this.glow);
    // the crack: a few thin dark seams that run out from one point
    const seam = (pts: number[][], w: number) => { const pos: number[] = [], idx: number[] = []; pts.forEach(([x, z], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, k = w * (1 - i / (pts.length - 1)) + 0.004; pos.push(x - (dz / l) * k, 0.004, z + (dx / l) * k, x + (dz / l) * k, 0.004, z - (dx / l) * k); if (i) { const n = i * 2; idx.push(n - 2, n, n - 1, n - 1, n, n + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: "#020203", side: THREE.DoubleSide })); m.userData.n = pts.length - 1; return m; };
    this.crack.add(seam([[0, 0], [0.12, 0.05], [0.25, 0.02], [0.4, 0.11], [0.56, 0.09], [0.7, 0.2]], 0.024), seam([[0, 0], [-0.1, 0.07], [-0.24, 0.05], [-0.36, 0.16], [-0.52, 0.15]], 0.022), seam([[0, 0], [0.04, -0.12], [-0.03, -0.25], [0.06, -0.4], [0.02, -0.52]], 0.02), seam([[0, 0], [-0.08, -0.06], [-0.2, -0.16], [-0.27, -0.14]], 0.014), seam([[0.25, 0.02], [0.3, -0.1], [0.42, -0.15]], 0.012));
    this.grow(0); this.split(0);
  }
  /** how far the crack has run, 0…1 */
  split(k: number) { this.crack.visible = k > 0; this.crack.children.forEach((m, i) => { const mesh = m as THREE.Mesh, n = mesh.userData.n as number; mesh.geometry.setDrawRange(0, Math.round(n * clamp(k * 1.25 - i * 0.06)) * 6); }); }
  /** 0…1: the stem first (0…0.6), then the first leaf (0.45…0.85), then the second (0.6…1); `t` makes the leaves breathe */
  grow(k: number, t = 0) {
    this.root.visible = k > 0; if (k <= 0) return;
    const s = smooth(clamp(k / 0.6)), len = Math.max(0.02, s); this.stem.geometry.dispose();
    const pts = Array.from({ length: 14 }, (_, i) => this.curve.getPoint((i / 13) * len)); this.stem.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 26, 0.0135 * (0.75 + 0.25 * s), 8);
    const tip = this.curve.getPoint(len);
    this.leaves.forEach((h, i) => { const o = smooth(clamp((k - (i ? 0.6 : 0.45)) / 0.4)), sway = Math.sin(t * 2.1 + i * 1.7) * 0.035 + Math.sin(t * 3.4 + i) * 0.015; h.visible = o > 0; h.position.copy(tip); h.rotation.x = -1.45 + 1.05 * o + sway; h.rotation.z = sway * 0.6; h.scale.set(0.35 + 0.65 * o, 0.5 + 0.5 * o, 0.12 + 0.88 * o); });
    this.glow.intensity = 0.22 * s; this.mat.emissiveIntensity = 0.1 + 0.06 * s;
  }
}
