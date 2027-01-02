import { V, path } from "../camera/CameraRig";
import { mix, seg, smooth } from "../config";
import { HIGH, HIGH_AT, SLUMP } from "./Scene06";
import { type World, kf } from "./World";

/** 07 · THE LAST TILE (22.00–26.50). Three of the four tiles go. The camera falls from the sky to his shoes and
 *  brakes hard. Under the tile there is nothing. The scissors come up out of it, open, take the last tile between
 *  their blades and begin to close — and stop. The fourth cut does not come. */
const DIR = V(-0.55, 0, -0.84).normalize(), PIVOT = V(0.96, -0.23, 1.47), YAW = Math.atan2(0.84, -0.55), Y = V(0, 1, 0), SCALE = 1.8;
const glide = path([[1.55, 0.42, 2.35], [2.3, 1.5, 3.7], [2.6, 2.9, 4.6], [2.25, 2.3, 3.95]], 0.5), watch = path([[0.05, 0.0, 0.25], [0.35, -0.2, 0.7], [0.5, -0.3, 0.95], [0.42, -0.25, 0.8]], 0.5);
export const scene07 = (w: World, t: number) => {
  w.leader.act((u) => ({ ...SLUMP, headX: 0.55 + 0.12 * smooth(seg(u, 23.2, 24.2)), headY: -0.38 * smooth(seg(u, 23.4, 24.4)), lean: 0.17 + 0.06 * smooth(seg(u, 24, 25)), sway: 0.015 * Math.sin(u * 7) * seg(u, 25, 25.9) }), t); w.carry(0);
  const c = w.cutter, rise = kf(t, [[23.0, 0], [24.0, 1, "power3.out"]]); c.root.visible = t > 23.0; c.root.scale.setScalar(SCALE); c.root.rotation.set(-Math.PI / 2, 0, 0); c.root.rotateOnWorldAxis(Y, YAW); c.root.position.copy(PIVOT).setY(-0.23 - 7 * (1 - rise));
  c.set(kf(t, [[23.0, 0.14], [24.0, 0.18], [25.0, 1.28, "sine.inOut"], [25.9, 1.1, "power2.in"]]) + (t > 25.9 ? 0.003 * Math.sin(t * 61) : 0));
  const fall = kf(t, [[22.0, 0.02], [23.0, 1, "power4.out"]]), along = kf(t, [[23.0, 0], [24.0, 1 / 3, "sine.inOut"], [25.0, 2 / 3, "sine.inOut"], [25.9, 1, "power2.inOut"]]);
  const pos = t < 23 ? HIGH.clone().lerp(glide.getPoint(0), fall) : glide.getPoint(along), tgt = t < 23 ? HIGH_AT.clone().lerp(watch.getPoint(0), fall) : watch.getPoint(along);
  const d = w.rig.shot(pos, tgt, kf(t, [[22.0, 50], [23.0, 32, "power3.out"], [25.0, 32], [25.9, 40, "sine.inOut"]]), 0.04 * smooth(seg(t, 25, 25.9)));
  w.lights.aim(V(0.8, 10, 3), V(0.2, 0, 0.5), 170, mix(0.2, 0.42, fall), V(7, 5, -6), 1.3);   // the rim comes from the far right, so that it does not glare off the flat of the blades into the lens w.lights.fill.intensity = 0.2; w.lights.kick.position.set(2.2, 1.2, 2.6); w.lights.kick.intensity = 0.7 * seg(t, 23.6, 24.4);
  Object.assign(w.R.look, { focus: d, aperture: kf(t, [[22.0, 0], [23.0, 0.7], [25.0, 0.3], [25.9, 0.45]]), blurY: 60 * Math.sin(seg(t, 22.1, 22.9) * Math.PI), bloom: 0.2, vignette: 0.7 });
};
export const S7 = { DIR, PIVOT, YAW, SCALE };
