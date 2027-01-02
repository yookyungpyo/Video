import { V } from "../camera/CameraRig";
import type { Pose } from "../characters/Character";
import { mix } from "../config";
import { VICTORY } from "./Scene05";
import { type World, blend, kf } from "./World";

/** 06 · THE REALITY (20.00–22.00). A hard cut to very far and very high, and to silence. Black, and in the middle
 *  of it four tiles and one man. The camera does not move. His arms come down. Then a crack. */
export const SLUMP: Pose = { lean: 0.17, chest: 0.12, headX: 0.55, drop: 0.03, footL: [0.32, 0.02], footR: [-0.32, 0.02], armL: [0.04, 0.14, 0.12], armR: [0.1, 2.62, 0.06] };
export const HIGH = V(-1, 30.5, 13.5), HIGH_AT = V(-1, 0.6, -1);
export const slump = (u: number): Pose => blend(VICTORY, SLUMP, kf(u, [[20.5, 0], [21.6, 1, "sine.inOut"]]));
export const scene06 = (w: World, t: number) => {
  w.leader.act(slump, t); w.carry(kf(t, [[20.55, 1], [21.5, 0, "power2.inOut"]])); w.hand.set(mix(0.35, 0.05, kf(t, [[20.5, 0], [21.2, 1]])));
  const go = kf(t, [[21.6, 0], [22.0, 0.02, "power2.in"]]); w.rig.shot(HIGH.clone().lerp(V(1.55, 0.42, 2.35), go), HIGH_AT.clone().lerp(V(0.05, 0.2, 0.25), go), 50);
  w.lights.aim(V(-1, 15, 1.5), V(-1, 0, -1), 230, 0.2, V(-6, 8, -9), 0.9); w.lights.fill.intensity = 0.12;
  Object.assign(w.R.look, { aperture: 0, bloom: 0.18, vignette: 0.8 });
};
