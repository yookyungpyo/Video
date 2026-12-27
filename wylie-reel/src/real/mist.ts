import * as THREE from "three";
import { random } from "./surface";

// 구름 속: 카메라 둘레를 떠도는 옅은 구름 뭉치. 바람은 -x 쪽으로 분다. 카메라에 아주 가까운 것, 물체와 맞닿는 것, 먼 끝에 있는 것은 옅게 해서 툭 끊겨 보이지 않는다
const N = 46, BOX = [46, 26, 40], WIND = [-3.2, 0.3, 0.5];
const wrap = (v: number, n: number) => ((v % n) + n) % n;
const step = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** 가장자리가 풀어지는 구름 그림 한 장 */
const puff = (seed: number) => {
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d")!, im = g.createImageData(S, S), r = random(seed), G = 64, grid = Float32Array.from({ length: G * G }, () => r());
  const at = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = step(x - i), b = step(y - j), v = (m: number, n: number) => grid[(wrap(n, G) | 0) * G + (wrap(m, G) | 0)]; return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S - 0.5, v = y / S - 0.5; let s = 0, a = 0.5; for (let k = 0, f = 3.2; k < 6; k++, f *= 2.05, a *= 0.52) s += a * at(x / S * f + k * 9.1, y / S * f + k * 5.7);
    const d = Math.hypot(u, v * 1.35) * 2, w = step((1 - d) * 1.25) * step((s - 0.30 - 0.16 * d) * 3.2), i = (y * S + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 205 + 50 * step((0.5 - v) * 0.8 + (s - 0.5) * 1.2); im.data[i + 3] = 255 * w;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
};

export const createMist = (scene: THREE.Scene) => {
  const r = random(4411), maps = [puff(71), puff(172), puff(273)], list = Array.from({ length: N }, (_, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: maps[i % 3], transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 4; m.frustumCulled = false; m.visible = false; scene.add(m);
    return { m, p: [r() * BOX[0], r() * BOX[1], r() * BOX[2]], size: 9 + r() * 11, turn: r() * 6.28, a: 0.6 + r() * 0.4 };
  });
  /** k 짙은 정도(0~1, 0.6을 넘으면 물체 앞까지 덮는다), t 초, cam 카메라, keep 가리지 않을 물체의 자리, color 구름 색 */
  return (k: number, t: number, cam: THREE.Camera, keep: THREE.Vector3, color: THREE.Vector3) => {
    const at = cam.position, far = at.distanceTo(keep), ray = cam.getWorldDirection(new THREE.Vector3()), depth = keep.clone().sub(at).dot(ray), front = 0.16 + 0.84 * step((k - 0.6) / 0.4);
    for (const { m, p, size, turn, a } of list) {
      m.visible = k > 0.004; if (!m.visible) continue;
      const q = [at.x, at.y, at.z].map((c, i) => wrap(p[i] + WIND[i] * t - c, BOX[i]) - BOX[i] / 2 + c); m.position.set(q[0], q[1], q[2]); m.quaternion.copy(cam.quaternion); m.rotateZ(turn); m.scale.set(size * 1.35, size, 1);
      const d = m.position.distanceTo(at), edge = Math.min(...q.map((c, i) => 1 - Math.abs(c - [at.x, at.y, at.z][i]) / (BOX[i] / 2))), mat = m.material as THREE.MeshBasicMaterial;
      mat.opacity = k * a * step((d - 1) / 3.5) * step(edge / 0.3) * (d < far + 1.5 ? front : 1) * step((Math.abs(m.position.clone().sub(at).dot(ray) - depth) - 0.6) / 2); mat.color.setRGB(color.x, color.y, color.z); m.visible = mat.opacity > 0.003;
    }
  };
};
