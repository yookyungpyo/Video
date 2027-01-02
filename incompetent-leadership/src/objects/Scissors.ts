import * as THREE from "three";
import { M, shadow } from "../effects/Lighting";


/** The red scissors. Two halves on one pivot; each half is a brushed-steel blade in front and a red handle with a
 *  real hole behind, crossing at the screw as real scissors do. It lies in its own XY plane, points along +x, and
 *  the pivot is the origin. `open` is the full angle between the blades; nothing in it bends. */
export const BLADE = 1.78, HANDLE = 1.22;
export class Scissors {
  root = new THREE.Group(); private a = new THREE.Group(); private b = new THREE.Group(); open = 0;
  constructor(scale = 1) {
    const steel = M.steel(0), red = M.red(), ground = new THREE.MeshPhysicalMaterial({ color: "#D6D8DC", metalness: 1, roughness: 0.16, envMap: steel.envMap, envMapIntensity: 0.9, side: THREE.DoubleSide }), EDGE = (x: number) => -0.07 * (1 - (x + 0.15) / (BLADE + 0.15));
    const half = (sd: number) => {
      const g = new THREE.Group(), s = new THREE.Shape();      // the blade: a straight cutting edge, a back that curves down to the point
      // its cutting edge runs a little PAST the centre line, as on real scissors: closed, the two blades overlap into one slender point
      s.moveTo(-0.15, EDGE(-0.15)); s.lineTo(BLADE, 0); s.quadraticCurveTo(BLADE * 0.6, 0.15, 0.22, 0.17); s.quadraticCurveTo(-0.04, 0.185, -0.17, 0.11); s.closePath();
      const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.034, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.01, bevelSegments: 3, curveSegments: 48 }), steel);
      blade.position.z = sd > 0 ? 0.004 : -0.046; g.add(blade);
      // the ground bevel along the edge catches a line of light
      const f = new THREE.Shape(); f.moveTo(0.14, EDGE(0.14) + 0.004); f.lineTo(BLADE - 0.06, EDGE(BLADE - 0.06) + 0.003); f.lineTo(BLADE - 0.3, EDGE(BLADE - 0.3) + 0.03); f.lineTo(0.14, EDGE(0.14) + 0.05); f.closePath();
      const bev = new THREE.Mesh(new THREE.ShapeGeometry(f), ground); bev.position.z = sd > 0 ? 0.0468 : -0.0548; bev.castShadow = false; g.add(bev);
      // the handle: a neck from the pivot to an oval ring with a hole through it
      const c = new THREE.Vector3(-0.98, -0.4, 0), neck = new THREE.CatmullRomCurve3([new THREE.Vector3(0.05, 0.02, 0), new THREE.Vector3(-0.28, -0.1, 0), new THREE.Vector3(-0.58, -0.26, 0), new THREE.Vector3(-0.7, -0.33, 0)]);
      g.add(new THREE.Mesh(new THREE.TubeGeometry(neck, 24, 0.105, 14), red), new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 12).translate(0.05, 0.02, 0), red)); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.1, 18, 56).scale(1.3, 0.92, 0.9), red); ring.position.copy(c); ring.rotation.z = 0.32; g.add(ring);
      if (sd < 0) g.scale.y = -1; return g;
    };
    this.a.add(half(1)); this.b.add(half(-1));
    // the screw stands proud of the handles on both faces: a steel disc with a rim and a slot
    const disc = M.steel(0) as THREE.MeshPhysicalMaterial; disc.anisotropy = 0; disc.roughnessMap = null; disc.roughness = 0.3;
    const screw = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.142], [0.1, 0.142], [0.118, 0.15], [0.142, 0.15], [0.152, 0.138], [0.152, -0.138], [0.142, -0.15], [0.118, -0.15], [0.1, -0.142], [0, -0.142]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 64).rotateX(Math.PI / 2), disc), cap = new THREE.Group(), slot = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.022, 0.31), new THREE.MeshStandardMaterial({ color: "#2a2b30", roughness: 0.5, metalness: 1 })); slot.rotation.z = 0.5;
    this.root.add(this.a, this.b, screw, cap, slot); shadow(this.root); this.root.scale.setScalar(scale); this.set(0.06);
  }
  set(open: number) { this.open = open; this.a.rotation.z = open / 2; this.b.rotation.z = -open / 2; }
}
/** One cut, as an angle over time: still, a little wider, the snap, the recoil, the ring in the steel, still.
 *  `at` is the instant the blades meet; `wide` the angle it waits at; `heavy` 0…1 stretches the wind-up and the recoil. */
export const snip = (t: number, at: number, wide: number, heavy = 0) => {
  const pre = 0.1 + 0.08 * heavy, d = t - at;
  if (d < -pre - 0.12) return wide;
  if (d < -pre) return wide + 0.07 * Math.sin(((d + pre + 0.12) / 0.12) * Math.PI * 0.5);
  if (d < 0) { const k = (d + pre) / pre; return (wide + 0.07) * (1 - Math.pow(k, 4.2)) + 0.012; }
  return 0.012 + (0.075 + 0.05 * heavy) * Math.exp(-d / (0.09 + 0.05 * heavy)) * Math.abs(Math.sin(d * 34)) * (d < 0.5 ? 1 : 0);
};
