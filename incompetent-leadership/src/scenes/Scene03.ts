import * as THREE from "three";
import { V, path } from "../camera/CameraRig";
import { ring, seg, smooth } from "../config";
import { snip } from "../objects/Scissors";
import { CONFIDENT, CUT, type World, kf } from "./World";

/** 03 · CUT THE PEOPLE (7.00–11.50). The coin leaves the lens and there is the office: two people at work, the
 *  leader beyond them with his scissors. The camera runs between the desks, swings round behind a shoulder and
 *  climbs until the seam between them and him can be seen — and the blade is in it. The second cut is heavier.
 *  Nobody is cut and nobody falls: the floor they sit on is let go of, and leaves. Then the camera drops into the gap. */
const cam = path([[0.3, 4.6, -0.5], [0.3, 2.1, -3.0], [-0.5, 2.0, -7.3], [3.4, 2.9, -8.7], [6.2, 10.2, -10.6], [6.8, 11, -9.4], [1.2, -7, -3.9]], 0.4), aim = path([[0.3, 1.7, -5.0], [2.0, 2.2, -5.2], [2.2, 2.3, -5.1], [1.5, 2.3, -2.8], [0.4, 0.7, -1.4], [0.4, 0.1, -2.0], [1.2, -40, -4.2]], 0.4);
const q = new THREE.Quaternion();
export const scene03 = (w: World, t: number) => {
  w.leader.root.rotation.y = Math.PI; w.leader.act((u) => ({ ...CONFIDENT, headX: -0.02 + 0.1 * smooth(seg(u, 9.7, 10.6)), chest: -0.06 }), t); w.carry(0);
  const c = w.cutter, come = kf(t, [[8.55, 0], [9.3, 1, "power3.out"]]); c.root.visible = t > 8.55; c.root.rotation.set(0, Math.PI, 0.03 * ring(t - CUT.people, 7, 0.28)); c.root.position.set(6.5 + 9 * (1 - come) + 5 * smooth(seg(t, 10.3, 11.3)), -0.23, -3);
  c.set(t < 9.4 ? kf(t, [[8.55, 0.3], [9.4, 0.74, "sine.inOut"]]) : snip(t, CUT.people, 0.74, 0.6));
  const u = kf(t, [[7.0, 0], [7.7, 0.02, "none"], [8.1, 1 / 6, "power2.in"], [8.4, 2 / 6, "none"], [8.75, 3 / 6, "power2.out"], [9.5, 4 / 6, "sine.inOut"], [10.9, 5 / 6, "sine.inOut"], [11.5, 1, "expo.in"]]), pos = cam.getPoint(u), tgt = aim.getPoint(u);
  const d = w.rig.shot(pos, tgt, kf(t, [[7.0, 24], [8.1, 24], [8.75, 35, "power2.inOut"], [9.5, 32], [10.9, 30], [11.5, 24]]), kf(t, [[7.0, 0.04], [8.25, -0.12], [8.75, 0], [9.5, -0.05], [10.9, 0]]));
  w.rig.shake(t, CUT.people, 0.16, 0.45);
  if (t < 7.4) { const h = w.coins.hero, k = kf(t, [[7.0, 0], [7.4, 1, "power2.in"]]), cq = w.rig.cam.quaternion, fwd = V(0, 0, -1).applyQuaternion(cq), right = V(1, 0, 0).applyQuaternion(cq); h.visible = true; h.position.copy(w.rig.cam.position).addScaledVector(fwd, 0.2 + 1.4 * k).addScaledVector(right, 2.6 * k * k).add(V(0, 1.1 * k * k, 0)); h.quaternion.copy(cq).multiply(q.setFromEuler(new THREE.Euler(Math.PI / 2 + k * 7, 0, k * 3))); h.scale.setScalar(1.6); }
  w.lights.aim(V(3, 13, 0), V(0.4, 0, -3.2), 220, 0.6, V(-4, 7, -12), 2.2);
  Object.assign(w.R.look, { focus: d, aperture: kf(t, [[7.0, 0.35], [8.75, 0.9], [9.4, 0.3], [10.9, 0.25]]), blurX: 46 * Math.sin(seg(t, 8.1, 8.6) * Math.PI), blurY: 30 * Math.sin(seg(t, 7.72, 8.15) * Math.PI) + 70 * smooth(seg(t, 11.0, 11.45)), exposure: 1 + 0.6 * Math.exp(-Math.abs(t - CUT.people) * 18), fade: 1 - seg(t, 11.3, 11.5) });
};
