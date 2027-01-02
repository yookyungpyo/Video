import * as THREE from "three";
import { V, path } from "../camera/CameraRig";
import { ring, seg, smooth } from "../config";
import { snip } from "../objects/Scissors";
import { Supplies } from "../objects/Supplies";
import { CONFIDENT, CUT, type World, kf } from "./World";

/** 04 · EVEN THE SUPPLIES (11.50–16.00). Out of the dark, a great ring — the core of a roll of tissue, lit like
 *  a turbine. The camera tracks past cups and a ream as if they were plant. The scissors come up from below; the
 *  third cut is too big for what it cuts. The floor tips: cups come apart, the roll rolls off, paper takes the air.
 *  A sheet crosses the lens, white. */
const R0 = Supplies.ROLL;
const cam = path([[R0.x, R0.y, R0.z + 0.72], [2.5, 0.38, 3.3], [4.3, 0.42, 1.55], [6.1, 0.55, 1.15], [9.0, 1.5, 2.6], [8.7, 0.9, 3.4], [7.6, 0.5, 2.9]], 0.45), aim = path([[R0.x, R0.y, R0.z], [R0.x, 0.72, R0.z], [5.3, 0.45, 0.1], [6.9, 0.35, -1.3], [3.9, 0.3, -2.0], [4.8, 0.5, -0.9], [5.3, 0.2, -0.8]], 0.45);
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
export const scene04 = (w: World, t: number) => {
  w.leader.root.rotation.y = Math.PI / 2; w.leader.act(() => ({ ...CONFIDENT, headX: -0.04 }), t); w.carry(0);
  const c = w.cutter, rise = kf(t, [[13.15, 0], [13.9, 1, "power3.out"]]); c.root.visible = t > 13.15 && t < 15.1; c.root.rotation.set(0, -Math.PI / 2, 0.04 * ring(t - CUT.supplies, 6, 0.32)); c.root.position.set(1, -0.23 - 6 * (1 - rise), -4.7);
  c.set(t < 13.95 ? kf(t, [[13.15, 0.25], [13.95, 0.8, "sine.inOut"]]) : snip(t, CUT.supplies, 0.8, 1));
  const u = kf(t, [[11.5, 0], [12.5, 1 / 6, "power4.out"], [13.0, 2 / 6, "power2.inOut"], [13.5, 3 / 6, "none"], [14.05, 4 / 6, "power3.out"], [14.9, 5 / 6, "power2.in"], [16.0, 1, "none"]]), pos = cam.getPoint(u), tgt = aim.getPoint(u);
  // once the floor has gone the camera goes down with what falls: it holds on the cups and lets the paper rush up past it
  const follow = smooth(seg(t, 14.45, 15.0)), cup = w.supplies.cups[2].position; tgt.lerp(V(cup.x, cup.y + 0.2, cup.z), follow); pos.lerp(V(cup.x + 2.5 - 0.8 * seg(t, 15.0, 16.0), cup.y + 0.9 - 1.3 * seg(t, 15.0, 16.0), cup.z + 2.3), follow);
  const d = w.rig.shot(pos, tgt, kf(t, [[11.5, 85], [12.4, 30, "power3.out"], [13.0, 44], [14.0, 32], [16.0, 28]]), kf(t, [[11.5, 0.25], [12.5, 0, "power3.out"], [13.5, 0.08], [14.1, 0], [15.2, -0.14]]));
  w.rig.shake(t, CUT.supplies, 0.24, 0.55);
  // the sheet that takes the lens
  if (t > 15.4) { const k = kf(t, [[15.4, 0], [15.97, 1, "power2.in"]]), cq = w.rig.cam.quaternion; fwd.set(0, 0, -1).applyQuaternion(cq); right.set(1, 0, 0).applyQuaternion(cq); up.set(0, 1, 0).applyQuaternion(cq); w.wipe.visible = true; w.wipe.position.copy(w.rig.cam.position).addScaledVector(fwd, 0.55 - 0.3 * k).addScaledVector(right, 1.3 * (1 - k)).addScaledVector(up, -0.7 * (1 - k)); w.wipe.quaternion.copy(cq).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.9 * (1 - k), -1.1 * (1 - k), 0.8 * (1 - k)))); w.wipe.scale.setScalar(1 + 0.4 * k); }
  w.lights.aim(V(5, 12, 5), V(4.6, 0, -0.6), 250, 0.5, V(12, 6, -9), 2.4); w.lights.kick.position.copy(pos).add(V(0.4, 0.9, 0.2)); w.lights.kick.intensity = t > 15.3 ? 3 * seg(t, 15.3, 15.9) : 0.5;
  Object.assign(w.R.look, { focus: d, aperture: kf(t, [[11.5, 0.5], [12.5, 0.8], [13.9, 0.8], [14.3, 0.35], [15.4, 0.5]]), blurX: 22 * Math.sin(seg(t, 12.5, 13.6) * Math.PI) + 40 * seg(t, 15.6, 16.0), blurY: 30 * Math.sin(seg(t, 11.5, 12.1) * Math.PI), exposure: 1 + 0.8 * Math.exp(-Math.abs(t - CUT.supplies) * 16) + 1.3 * seg(t, 15.8, 16.0), fade: seg(t, 11.5, 11.68) });
};
