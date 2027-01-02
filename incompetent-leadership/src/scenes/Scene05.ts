import { V } from "../camera/CameraRig";
import type { Pose } from "../characters/Character";
import { mix, ring, seg, smooth } from "../config";
import { CONFIDENT, type World, blend, kf } from "./World";

/** 05 · FALSE VICTORY (16.00–20.00). The sheet becomes confetti. The camera comes up the leader from below;
 *  he sinks a little, then throws both arms at the sky, the scissors in one of them, and the cannons go off on both
 *  sides while the camera swings round him. The frame is cut at his knees on purpose: from here the floor — how
 *  little of it is left — cannot be seen. It looks like winning. */
export const VICTORY: Pose = { drop: -0.02, chest: -0.14, lean: -0.05, headX: 0.42, footL: [0.46, 0.04], footR: [-0.46, 0.04], armL: [0.12, 2.5, 0.1], armR: [0.1, 2.62, 0.06] };
const COIL: Pose = { drop: 0.2, lean: 0.14, chest: 0.08, headX: 0.12, footL: [0.42, 0.03], footR: [-0.42, 0.03], armL: [-0.35, 0.3, 0.55], armR: [0.1, 2.62, 0.06] };
export const victory = (u: number): Pose => { const coil = kf(u, [[16.95, 0], [17.26, 1, "power2.out"]]), up = kf(u, [[17.26, 0], [17.62, 1, "back.out(1.15)"]]), p = blend(blend(CONFIDENT, COIL, coil), VICTORY, up), b = Math.sin(u * 2.6) * 0.012 * up; return { ...p, drop: (p.drop ?? 0) + b - 0.05 * ring(u - 17.62, 4.5, 0.16), armL: [p.armL![0], p.armL![1] + 0.03 * ring(u - 17.62, 5, 0.2) + b, p.armL![2], p.armL![3]], headX: p.headX! - b }; };
export const scene05 = (w: World, t: number) => {
  w.leader.act(victory, t); w.carry(kf(t, [[17.26, 0], [17.62, 1, "back.out(1.15)"]])); w.hand.set(0.05 + 0.3 * smooth(seg(t, 17.5, 17.9)));
  w.confetti.mesh.visible = true; w.confetti.update(t - 16, 1.42, V(0, 1.6, 0));
  const rise = kf(t, [[16.0, 0], [17.0, 1, "power3.out"]]), swing = kf(t, [[17.0, 0], [18.0, 1, "power3.out"]]), push = kf(t, [[18.0, 0], [19.8, 1, "sine.inOut"]]);
  const a = 0.17 - 0.72 * swing - 0.07 * push, r = mix(2.35, 4.0, rise) - 0.25 * push, pos = V(Math.sin(a) * r, mix(0.5, 0.75, rise) - 0.12 * swing, Math.cos(a) * r), tgt = V(-0.1, mix(1.7, 2.45, rise) + 0.05 * swing, 0);
  const d = w.rig.shot(pos, tgt, mix(30, 32, rise), 0.05 * Math.sin(swing * Math.PI)); w.rig.shake(t, 17.45, 0.05, 0.3);
  w.lights.aim(V(2.5, 11, 6), V(0, 1.8, 0), 210, 0.5, V(-4.5, 6, -8), 3.0); w.lights.shaft(true, V(0.6, 13, 1.5), V(0, 0, 0), 4.4, 0.2 + 0.12 * swing);
  w.lights.kick.position.set(-2.6 + 5.2 * seg(t, 18.15, 19.1), 2.2, 2.6); w.lights.kick.intensity = 1.6 * Math.sin(seg(t, 18.15, 19.1) * Math.PI);
  Object.assign(w.R.look, { focus: d, aperture: 0.5, bloom: 0.34, blurX: 34 * Math.sin(seg(t, 17.02, 17.7) * Math.PI), blurY: 22 * Math.sin(seg(t, 16.0, 16.6) * Math.PI), exposure: 0.95 + 1.6 * (1 - seg(t, 16.0, 16.22)) + 0.3 * Math.exp(-Math.abs(t - 17.45) * 9) });
};
