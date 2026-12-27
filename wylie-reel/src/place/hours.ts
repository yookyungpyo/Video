import { DAY, GLOOM, MORNING, STORM, SUNRISE } from "../intro/config";
import { Hour } from "../real/sky";

/** 시간대와, 그때 해가 있는 방위(북쪽 0°, 동쪽 90°, 남쪽 180°)와 높이. 거리의 실제 방향에 맞춰 햇빛이 든다 */
const EVENING: Hour = { ...SUNRISE, beam: "#ffb673", power: 11, zenith: [0.1, 0.16, 0.38], middle: [0.36, 0.38, 0.56], horizon: [0.95, 0.66, 0.46], warm: [1.45, 0.8, 0.4], lit: [1.75, 1.15, 0.8], haze: [0.86, 0.66, 0.52], world: 0.6, lamp: 0.45, exposure: 1.12 };
const NIGHT: Hour = { ...GLOOM, zenith: [0.012, 0.016, 0.032], middle: [0.03, 0.036, 0.06], horizon: [0.1, 0.09, 0.11], warm: [0.14, 0.11, 0.1], haze: [0.06, 0.06, 0.08], world: 0.1, lamp: 1.3, power: 0.35, beam: "#8fa6d8", exposure: 2.1 };
const CLOUDY: Hour = { ...STORM, power: 0.9, zenith: [0.4, 0.44, 0.5], middle: [0.52, 0.56, 0.62], horizon: [0.72, 0.75, 0.79], warm: [0.74, 0.76, 0.79], lit: [0.98, 0.99, 1.01], shade: [0.44, 0.46, 0.5], haze: [0.66, 0.69, 0.73], world: 0.8, lamp: 0.1, exposure: 1.2 };
export const TIMES = {
  아침: { hour: MORNING, az: 112, el: 27 },
  낮: { hour: { ...DAY, exposure: 1.14 }, az: 205, el: 52 },
  오후: { hour: { ...DAY, beam: "#ffe6c0", exposure: 1.12 }, az: 242, el: 36 },
  해질녘: { hour: EVENING, az: 262, el: 13 },
  흐림: { hour: CLOUDY, az: 190, el: 60 },
  밤: { hour: NIGHT, az: 200, el: 50 },
} as const satisfies Record<string, { hour: Hour; az: number; el: number }>;
export type Time = keyof typeof TIMES;
