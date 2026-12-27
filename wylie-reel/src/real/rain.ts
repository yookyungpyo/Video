import * as THREE from "three";
import { PIT, random } from "./surface";

// 비: 카메라 둘레에 떨어지는 빗줄기와 바닥에 튀는 물방울. 바람은 -x 쪽(비행기가 가는 반대쪽)으로 분다
const N = 4200, RINGS = 260, BOX = [22, 11, 22], WIND = new THREE.Vector3(-3.6, -8.6, 0.5);
const wrap = (v: number, n: number) => ((v % n) + n) % n;
/** 지붕 아래: 와일리 건물 안과 지하철 출구 */
const roofed = (x: number, y: number, z: number) => (x > -10.9 && x < 10.9 && z > -8.3 && z < 7.05 && y < 26) || (x > PIT[0] - 1 && x < PIT[1] + 1.2 && z > PIT[2] - 0.4 && z < PIT[3] + 0.4 && y < 2.65);

export const createRain = (scene: THREE.Scene) => {
  const r = random(6007), seeds = Array.from({ length: N }, () => [r() * BOX[0], r() * BOX[1], r() * BOX[2], 0.8 + r() * 0.5]), ring = Array.from({ length: RINGS }, () => [r() * 18, r() * 18, r()]);
  const drops = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0021, 0.0032, 1, 5), new THREE.MeshBasicMaterial({ color: "#cfd8e2", transparent: true, opacity: 0.3, depthWrite: false }), N), splash = new THREE.InstancedMesh(new THREE.RingGeometry(0.82, 1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#dfe6ee", transparent: true, opacity: 0.17, depthWrite: false }), RINGS);
  for (const m of [drops, splash]) { m.frustumCulled = false; m.renderOrder = 5; scene.add(m); } const o = new THREE.Object3D(), dir = WIND.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  /** k 비의 세기(0~1), t 초, at 카메라 자리 */
  return (k: number, t: number, at: THREE.Vector3) => {
    drops.visible = splash.visible = k > 0.01; if (!drops.visible) return; let n = 0;
    for (let i = 0; i < N * k; i++) { const [a, b, c, v] = seeds[i], x = wrap(a + WIND.x * v * t - at.x, BOX[0]) - BOX[0] / 2 + at.x, y = wrap(b + WIND.y * v * t - at.y, BOX[1]) - BOX[1] / 2 + at.y, z = wrap(c + WIND.z * v * t - at.z, BOX[2]) - BOX[2] / 2 + at.z, d = Math.hypot(x - at.x, y - at.y, z - at.z); if (y < 0 || roofed(x, y, z) || d < 1.8) continue; o.position.set(x, y, z); o.quaternion.copy(q); const w = Math.min(1.5, d / 4.5); o.scale.set(w, 0.32 * v, w); o.updateMatrix(); drops.setMatrixAt(n++, o.matrix); }
    drops.count = n; drops.instanceMatrix.needsUpdate = true; n = 0;
    for (let i = 0; i < RINGS * k; i++) { const [a, b, c] = ring[i], life = t * 2.6 + c, turn = Math.floor(life), u = life - turn, x = wrap(a + turn * 5.37 - at.x, 18) - 9 + at.x, z = wrap(b + turn * 3.91 - at.z, 18) - 9 + at.z; if (roofed(x, 0, z)) continue; o.position.set(x, z > 18 ? -0.13 : 0.022, z); o.quaternion.identity(); const s = 0.012 + 0.075 * Math.sqrt(u) * (1 - 0.35 * u); o.scale.set(s, 1, s); o.updateMatrix(); splash.setMatrixAt(n++, o.matrix); }
    splash.count = n; splash.instanceMatrix.needsUpdate = true;
  };
};
