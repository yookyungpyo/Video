import * as THREE from "three";
import { V, path } from "../camera/CameraRig";
import type { Pose } from "../characters/Character";
import { mix, ring, seg, smooth } from "../config";
import { snip } from "../objects/Scissors";
import { CONFIDENT, HAND, type World, blend, kf } from "./World";

/** 01 · THE LEADER (0.00–3.00). Steel fills the frame and is already moving: two blades, open. They snap shut and
 *  the camera is thrown back off them to a low hero angle: the man, the scissors planted like a cane, the office
 *  behind him, a spot from above. It circles him, then pushes at the screw the blades turn on — a circle, for the coin to come. */
const HOLD: Pose = { lean: 0.1, chest: 0, headX: 0.05, footL: [0.34, 0.1], footR: [-0.34, -0.02], armL: [0.2, 0.3, 0.6], armR: [1.32, 0.42, 0.28] };
const PLANT = V(-1.3, 1.78 * HAND, 0.1);
let P0: THREE.Vector3, dolly: THREE.CatmullRomCurve3, look: THREE.CatmullRomCurve3;
export const scene01 = (w: World, t: number) => {
  if (!P0) { w.leader.pose(HOLD); const L = w.leader.handPos(true); P0 = V(L.x + 0.34, L.y + 0.82, L.z + 0.04);   // blades up, a ring in his hand
    dolly = path([[P0.x + 0.03, P0.y + 0.34, P0.z + 1.1], [-0.9, 1.5, 2.3], [0.4, 0.8, 3.6], [0.9, 0.4, 4.3]]); look = path([[P0.x, P0.y + 0.3, P0.z], [-1.2, 1.7, 0.4], [-0.5, 1.78, 0], [-0.3, 1.8, 0]]); }
  const swing = kf(t, [[0.26, 0], [0.74, 1, "power3.inOut"]]), plant = Math.max(0, t - 0.74);
  w.leader.act((u) => blend(HOLD, { ...CONFIDENT, drop: 0.05 * ring(u - 0.74, 5, 0.12), headX: CONFIDENT.headX! - 0.03 * Math.sin(u * 1.3) }, kf(u, [[0.26, 0], [0.74, 1, "power3.inOut"]])), t);
  // the scissors: held up and snapping, then swung out, over and down, and planted
  const h = w.hand.root; h.visible = true; h.position.lerpVectors(P0, PLANT, smooth(swing)); h.position.x -= 0.35 * Math.sin(swing * Math.PI); h.position.y -= 0.035 * ring(plant, 14, 0.09); h.rotation.set(0, 0, mix(0.5 * Math.PI, 1.5 * Math.PI, swing));
  w.hand.set(t < 0.45 ? snip(t, 0.2, 0.62) : 0.05 + 0.015 * ring(plant, 26, 0.12));
  // camera: macro on the blades → thrown back → an arc around him → at the screw
  const out = kf(t, [[0.2, 0], [0.86, 1, "power4.out"]]), orbit = kf(t, [[0.8, 0], [2.3, 1, "sine.inOut"]]), dive = kf(t, [[2.3, 0], [2.96, 1, "expo.in"]]);
  const a = 0.206 - 0.35 * orbit, pos = dolly.getPoint(out); if (t > 0.86) pos.set(Math.sin(a) * 4.39, 0.4 + 0.08 * orbit, Math.cos(a) * 4.39);
  const screw = V(PLANT.x, PLANT.y, PLANT.z + 0.13), tgt = look.getPoint(out); if (t < 0.2) { pos.y += 0.5 * (t - 0.2); tgt.y += 0.42 * (t - 0.2); }
  pos.lerp(V(screw.x + 0.02, screw.y + 0.01, screw.z + 1.5), dive); tgt.lerp(screw, Math.min(1, dive * 1.6));
  const d = w.rig.shot(pos, tgt, mix(mix(60, 26, smooth(seg(t, 0.2, 0.6))), 92, Math.min(1, dive * 1.5)), 0.08 * (1 - out) - 0.02 * orbit);
  w.rig.shake(t, 0.2, 0.03, 0.2); w.rig.shake(t, 0.74, 0.03, 0.2);
  // light: a hard key from above with its shaft, a blade of light that runs down the steel
  w.lights.aim(V(1.2, 12.5, 3.2), V(-0.2, 1, 0), 230, 0.4, V(-5, 6.5, -9), 2.6); w.lights.shaft(t > 0.5, V(1.2, 12.5, 3.2), V(-0.2, 0, 0), 4.2, 0.26 * seg(t, 0.5, 1.1) * (1 - dive));
  w.lights.kick.position.set(t < 0.5 ? P0.x - 1.4 + 2.8 * (t / 0.28) : -2.6 + 2.6 * seg(t, 2.3, 3.0), t < 0.5 ? P0.y + 0.5 : 2.1, 2.2); w.lights.kick.intensity = t < 0.5 ? 1.6 : 2.4 * dive;
  Object.assign(w.R.look, { focus: t < 0.86 ? mix(1.1, d, out) : d, aperture: mix(mix(0.5, 0.9, out), 0.3, dive), blurX: 26 * Math.sin(seg(t, 0.22, 0.6) * Math.PI), blurY: 34 * Math.sin(seg(t, 0.22, 0.6) * Math.PI) + 30 * Math.sin(seg(t, 2.5, 2.93) * Math.PI), exposure: 0.95 + 0.45 * Math.exp(-Math.abs(t - 0.2) * 22) });
};
