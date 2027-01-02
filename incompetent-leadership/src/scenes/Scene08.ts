import * as THREE from "three";
import { V, path } from "../camera/CameraRig";
import type { Pose } from "../characters/Character";
import { mix, seg, smooth } from "../config";
import { SLUMP } from "./Scene06";
import { S7 } from "./Scene07";
import { type World, blend, kf } from "./World";

/** 08 · WHAT WILL YOU GROW? (26.50–32.00). From the side. The big scissors sink away. He lays his own on the floor
 *  and, for the first time, takes his hand off them. He looks at his feet, bends his knees, leans in. The focus goes
 *  from his eyes to the crack — and out of it a stem comes up, lime, the first green in the film; two leaves open,
 *  one and then the other. The camera stops. Only the leaves move. */
const CROUCH: Pose = { drop: 0.5, lean: 0.6, chest: 0.18, headX: 0.12, headY: -0.6, twist: -0.25, footL: [0.34, 0.1], footR: [-0.34, 0.1], armL: [0.2, 0.12, 0.75], armR: [0.2, 0.12, 0.75] };
const REACH: Pose = { ...SLUMP, lean: 0.4, drop: 0.16, armR: [0.55, 0.9, 0.2], headY: 0.25, twist: 0.25 };
const LAY = V(0.78, 0.05, 0.3), cam = path([[4.6, 1.1, 2.4], [3.2, 0.9, 4.0], [0.2, 0.7, 5.0], [-3.05, 0.55, 3.7]], 0.5), aim = path([[0, 1.9, 0.4], [0, 1.75, 0.5], [-0.4, 1.5, 0.8], [-0.93, 1.29, 0.95]], 0.5);
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 2.2, 0, "YXZ")), Y = V(0, 1, 0);
export const scene08 = (w: World, t: number) => {
  const lay = kf(t, [[26.5, 0], [27.02, 1, "power2.inOut"]]);
  w.leader.act((u) => { const l = kf(u, [[26.5, 0], [27.02, 1, "power2.inOut"]]), b = kf(u, [[27.02, 0], [27.45, 1, "power2.out"]]), d = kf(u, [[27.15, 0], [28.2, 1, "sine.inOut"]]), p = blend(blend(blend(SLUMP, REACH, l), { ...SLUMP, armR: [0.05, 0.14, 0.12] }, b), CROUCH, d), br = Math.sin(u * 1.9) * 0.008 * d * (1 - smooth(seg(u, 29.6, 30.4))); return { ...p, lean: p.lean! + br, headX: p.headX! + br }; }, t);
  // (he breathes until the camera stops; after that only the leaves move)
  // his scissors: from the cane to the floor, and left there
  w.carry(0); const h = w.hand.root, from = h.position.clone(); qa.copy(h.quaternion); h.position.lerpVectors(from, LAY, smooth(lay)); h.position.y += 0.25 * Math.sin(lay * Math.PI); h.quaternion.slerpQuaternions(qa, qb, smooth(lay)); w.hand.set(mix(0.05, 0.2, lay));
  const c = w.cutter; c.root.visible = t < 27.4; c.root.scale.setScalar(S7.SCALE); c.root.rotation.set(-Math.PI / 2, 0, 0); c.root.rotateOnWorldAxis(Y, S7.YAW); c.root.position.copy(S7.PIVOT).addScaledVector(S7.DIR, -1.6 * smooth(seg(t, 26.5, 27.3))).setY(-0.23 - 8 * kf(t, [[26.6, 0], [27.4, 1, "power2.in"]])); c.set(1.1 + 0.12 * seg(t, 26.5, 27.0));
  const g = kf(t, [[28.2, 0], [29.7, 1, "power1.out"]]); w.sprout.grow(g, t);
  const u = kf(t, [[26.5, 0], [27.1, 0.1, "sine.inOut"], [28.2, 0.5, "sine.inOut"], [30.5, 1, "sine.inOut"]]), pos = cam.getPoint(u), tgt = aim.getPoint(u);
  w.rig.shot(pos, tgt, kf(t, [[26.5, 28], [28.2, 30], [30.5, 32, "sine.inOut"]]));
  const head = w.leader.headPos().distanceTo(pos), crack = w.sprout.root.position.clone().setY(0.4 * g + 0.02).distanceTo(pos);
  w.lights.aim(V(-3, 9, 5), V(-0.2, 0.3, 0.6), 150, 0.34, V(5, 5, -7), 1.7); w.lights.fill.intensity = 0.16;
  Object.assign(w.R.look, { focus: mix(head, crack, kf(t, [[27.5, 0], [28.2, 1, "power2.inOut"]])), aperture: kf(t, [[26.5, 0.4], [28.2, 1.8], [30.5, 3.2]]), bloom: 0.2 + 0.08 * g, vignette: 0.75 });
};
