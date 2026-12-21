import { INT } from "../config";
import { Cam, camOf, speed } from "../components/Camera";
import { clamp, wobble } from "../theme";

/** the camera of scene n at frame f, with shake, plus the blur that belongs to its movement:
 *  mb = smear along the pan (px), ghost = smear along the zoom (−1 … 1) */
export const view = (n: number, f: number, o: { margin?: number; shake?: number; seed?: number; still?: boolean } = {}) => {
  const base = camOf(n, f), prev = camOf(n, f - 1);
  const amp = (o.shake ?? 0) * INT.shake;
  const cam: Cam = { ...base, sx: wobble(f, o.seed ?? n) * amp, sy: wobble(f, (o.seed ?? n) + 5) * amp };
  const [vx, vy, vz] = speed(n, prev, base, o.margin ?? 0);
  const jump = o.still || Math.abs(vx) > 420 && Math.abs(vz) < 0.02 || Math.abs(vy) > 520 && Math.abs(vz) < 0.02;
  const k = (0.42 * INT.motionBlur) / (1 + Math.abs(vz) * 30);
  return { cam, mb: (jump ? [0, 0] : [clamp(vx * k, -46, 46), clamp(vy * k, -46, 46)]) as [number, number], ghost: jump ? 0 : clamp(vz * 9 * INT.motionBlur, -1, 1) };
};
