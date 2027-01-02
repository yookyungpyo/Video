import * as THREE from "three";
import { V, path } from "../camera/CameraRig";
import { mix, ring, seg, smooth } from "../config";
import { COIN_R } from "../objects/Coins";
import { snip } from "../objects/Scissors";
import { CONFIDENT, CUT, type World, kf } from "./World";

/** 02 · CUT THE COST (3.00–7.00). The screw is a coin. The camera drops off the top of the tallest stack and runs
 *  along the stacks at coin height while the big scissors come down behind them, open slowly — and close on "비용".
 *  The strip of floor under the coins goes; for a third of a second time crawls, then it runs. One coin comes at the lens. */
const TOP = V(2.5, 17 * 0.08, 1.72);
const cam = path([[TOP.x + 0.03, TOP.y + 4.3, TOP.z + 0.06], [1.5, 0.8, 2.5], [5.5, 0.52, 2.38], [7.3, 1.1, 4.3], [8.2, 2.9, 6.6]]), aim = path([[TOP.x, TOP.y, TOP.z], [3.3, 0.8, 2.1], [7.6, 0.95, 1.7], [5.4, 0.95, 1.15], [5.0, -1.0, 2.2]]);
const REST = V(1.5, -0.23, 1.0), q = new THREE.Quaternion();
export const scene02 = (w: World, t: number) => {
  w.leader.act((u) => ({ ...CONFIDENT, headY: 0.55 * smooth(seg(u, 3.4, 4.4)), headX: -0.05, twist: 0.12 * smooth(seg(u, 3.4, 4.4)) }), t); w.carry(0);
  // the scissors: down from behind and above, a slow opening, the cut, and away
  const c = w.cutter, come = kf(t, [[3.6, 0], [4.5, 1, "power3.out"]]), away = kf(t, [[6.1, 0], [7.0, 1, "power2.in"]]); c.root.visible = t > 3.6;
  c.root.position.set(REST.x, REST.y + 5.2 * (1 - come) + 6 * away, REST.z - 3.2 * (1 - come)); c.root.rotation.set(0, 0, 0.5 * (1 - come) + 0.02 * ring(t - CUT.coins, 11, 0.16));
  c.set(t < 4.98 ? kf(t, [[3.6, 0.16], [4.5, 0.26, "power2.out"], [4.98, 0.64, "sine.inOut"]]) : snip(t, CUT.coins, 0.64, 0.15));
  // camera
  const u = kf(t, [[3.0, 0], [3.22, 0.012, "power2.in"], [3.72, 0.25, "power3.inOut"], [4.5, 0.5, "sine.inOut"], [5.08, 0.75, "power3.out"], [6.45, 1, "power2.inOut"]]), pos = cam.getPoint(u), tgt = aim.getPoint(u); tgt.y -= 2.0 * smooth(seg(t, 5.17, 5.42));   // after the hit the camera goes down with the coins
  const d = w.rig.shot(pos, tgt, kf(t, [[3.0, 92], [3.7, 40, "power2.inOut"], [4.5, 46], [5.1, 34, "power2.out"], [6.4, 30]]), kf(t, [[3.0, 0], [3.7, -0.1], [4.5, 0.05], [5.1, 0]]));
  w.rig.shake(t, CUT.coins, 0.09, 0.3);
  // the one coin that comes for the lens
  if (t > 6.4) { const h = w.coins.hero, k = kf(t, [[6.4, 0], [6.9667, 1, "power3.in"]]), fwd = V(0, 0, -1).applyQuaternion(w.rig.cam.quaternion), from = V(5.0, 0.2, 2.8); h.visible = true;
    h.position.lerpVectors(from, w.rig.cam.position.clone().addScaledVector(fwd, 0.2), k); h.position.y += 1.6 * Math.sin(k * Math.PI) * (1 - k);
    h.quaternion.copy(w.rig.cam.quaternion).multiply(q.setFromEuler(new THREE.Euler(Math.PI / 2 + (1 - k) * 9, 0, (1 - k) * 4))); h.scale.setScalar(1 + 0.6 * k); }
  w.lights.aim(V(5.5, 11, 6), V(4.6, 0, 1.8), 95, 0.5, V(-2, 6, -8), 2.4); w.lights.kick.position.set(3 + 5 * seg(t, 3.0, 5.0), 1.6, 3.6); w.lights.kick.intensity = 0.8;
  Object.assign(w.R.look, { bloom: 0.14, focus: d, aperture: kf(t, [[3.0, 0.12], [3.7, 0.8], [5.0, 0.7], [5.3, 0.4], [6.4, 0.5], [7.0, 0.1]]), blurX: 30 * Math.sin(seg(t, 3.25, 3.75) * Math.PI) + 14 * Math.sin(seg(t, 3.75, 4.5) * Math.PI), blurY: 24 * Math.sin(seg(t, 3.22, 3.7) * Math.PI), exposure: 1 + 0.5 * Math.exp(-Math.abs(t - CUT.coins) * 20) });
};
export const COIN_COVER = COIN_R;
