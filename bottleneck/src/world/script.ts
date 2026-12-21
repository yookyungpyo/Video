import { PerspectiveCamera, Vector3 } from "three";
import { S, TL, keyAt, spoken } from "../data";
import { H, W, easeBack, easeExpo, easeIn, easeInOut, easeOut, hit, mix, mix3, ramp, rnd } from "../theme";

/* The production line and everything that happens on it, as pure functions of time.
 * Time g is in thirtieths of a second (the film runs at 60 fps: g = frame / 2). Lengths are metres.
 * The line runs along +x: six gates, 8 m apart; boxes travel from −x to +x on a belt whose top is 1 m above the floor. */

export const N = 6, GAP = 8, BN = 3;                     // BN: the gate the warning settles on (it carries no department)
export const GX = (i: number) => i * GAP;
export const BELT_Y = 1.0, BOX = 0.7, BELT_FROM = -16, BELT_TO = 54;
const v1 = spoken(1), v8 = spoken(8), v12 = spoken(12);
export const T = {
  stop: v1[1][1],                                         // 어디인가? — the flight stops
  s2: S(2).from, s3: S(3).from, s4: S(4).from, s5: S(5).from, s6: S(6).from, s7: S(7).from,
  shut: S(7).from + 36, shock: keyAt(7) + 30,
  s8: S(8).from, settle: v8[2][0],                        // 병목을 — the warning stops moving
  s9: S(9).from, s10: S(10).from, s11: S(11).from, dock: spoken(11)[0][1] - 2,   // 쉬운 — the chip lands on the easy gate
  s12: S(12).from, lock: v12[0][3],                       // 병목인가? — the target stops
  fix: v12[0][3] + 27, end: S(13).from, total: TL.totalFrames,
};

// ---- the camera -----------------------------------------------------------------------------------------------
type Key = { g: number; p: number[]; l: number[]; fov: number; e?: (t: number) => number };
const rush = (t: number) => (t < 0.86 ? (t / 0.86) * 0.975 : 0.975 + 0.025 * easeOut((t - 0.86) / 0.14));   // flat out, then a hard stop
/** a view of gate i from far off and above (the isometric look of the storyboard): az = round the line (0 = looking straight
 *  down it, positive = from the +z side), el = how high, d = how far; the camera looks at a point dx along the line, ly up */
const iso = (i: number, az: number, el: number, d: number, dx = 0.5, ly = 3.4) => { const lx = GX(i) + dx; return { p: [lx - d * Math.cos(el) * Math.cos(az), ly + d * Math.sin(el), d * Math.cos(el) * Math.sin(az)], l: [lx, ly, 0] }; };
const far = (d: number, fov: number, lx = 20, ly = -4, az = 0.4, el = 0.5) => ({ p: [lx - d * Math.cos(el) * Math.cos(az), ly + d * Math.sin(el), d * Math.cos(el) * Math.sin(az)], l: [lx, ly, 0], fov });
const WIDE = far(74, 40);                               // the whole line, first gate lower left, last gate upper right
const KEYS: Key[] = [
  // S1 — down the line against the flow, through five gates, and a dead stop in front of the first
  { g: 0, p: [50, 3.05, 0], l: [30, 2.3, 0], fov: 56 },
  { g: 6, p: [48.6, 3.05, 0], l: [28.6, 2.3, 0], fov: 56, e: easeIn },
  { g: T.stop, p: [6.4, 3.05, 0], l: [-13.6, 0.4, 0], fov: 56, e: rush },
  { g: T.s2 - 8, p: [6.1, 3.1, 0.1], l: [-13.9, 0.4, 0], fov: 54 },
  // S2 영업 — round the first gate
  { g: T.s2 + 10, ...iso(0, 0.62, 0.42, 42, 0.5, 4.3), fov: 30, e: easeInOut },
  { g: T.s3 - 6, ...iso(0, 0.98, 0.38, 40, 0.5, 4.3), fov: 30, e: easeInOut },
  // S3 제안 — a whip along the line to the second gate, lower, from the other side
  { g: T.s3 + 8, ...iso(1, -0.72, 0.3, 42, 0.5, 4.5), fov: 30, e: easeInOut },
  { g: T.s4 - 6, ...iso(1, -0.6, 0.28, 37, 0.5, 4.3), fov: 30 },
  // S4 기획 — from above: the paths beyond the third gate
  { g: T.s4 + 10, ...iso(2, 0.5, 0.95, 46, 3.6, 5.2), fov: 30, e: easeInOut },
  { g: T.s5 - 6, ...iso(2, 0.32, 1.02, 44, 3.9, 5.2), fov: 30 },
  // S5 디자인 — a fast push in
  { g: T.s5 + 4, ...iso(3, 0.78, 0.5, 74, 0.5, 5), fov: 30, e: easeInOut },
  { g: T.s5 + 24, ...iso(3, 0.78, 0.42, 40, 0.5, 4.3), fov: 30, e: easeExpo },
  { g: T.s6 - 6, ...iso(3, 0.72, 0.42, 38, 0.5, 4.3), fov: 30 },
  // S6 개발 — close on the pile, then pulled out to see how much there is
  { g: T.s6 + 8, ...iso(4, 0.5, 0.3, 27, -2.6, 4.4), fov: 30, e: easeInOut },
  { g: T.s6 + 56, ...iso(4, 0.52, 0.31, 26, -2.6, 4.4), fov: 30 },
  { g: T.s7 - 8, ...iso(4, 0.64, 0.5, 50, -2.4, 5.0), fov: 30, e: easeExpo },
  // S7 경영진 — nearly head on, still; a slow dolly zoom while the shutter comes down
  { g: T.s7 + 8, ...iso(5, 0.42, 0.36, 44, 0, 4.6), fov: 26, e: easeInOut },
  { g: T.s8 - 4, ...iso(5, 0.42, 0.36, 27, 0, 4.6), fov: 41.5 },
  // S8 — up and away, to see the whole line
  { g: T.s8 + 44, ...WIDE, e: easeInOut },
  { g: T.s9, ...far(71, 40) },
  // S9 — and hard in on the one gate
  { g: T.s9 + 70, ...iso(BN, 0.42, 0.3, 36, -0.6, 4.4), fov: 30, e: Easing_inExpoOut },
  { g: T.s10 - 4, ...iso(BN, 0.4, 0.3, 34, -0.6, 4.4), fov: 30 },
  // S10 — a scan along every gate, from the side
  { g: T.s10 + 8, ...iso(0, 1.12, 0.3, 40, 0, 5.2), fov: 30, e: easeInOut },
  { g: T.s11 - 6, ...iso(5, 1.12, 0.3, 40, 0, 5.2), fov: 30, e: easeInOut },
  // S11 — the easy gate; then back, and what was not solved comes into view
  { g: T.s11 + 8, ...iso(0, 0.6, 0.4, 42, 0.5, 4.8), fov: 30, e: easeInOut },
  { g: T.dock + 10, ...iso(0, 0.56, 0.4, 40, 0.5, 4.8), fov: 30 },
  { g: T.s12 - 6, ...WIDE, e: easeExpo },
  // S12 — the whole line under the radar; in on the gate it finds; and up as the line runs free
  { g: T.lock - 4, ...far(71, 40) },
  { g: T.fix + 4, ...iso(BN, 0.55, 0.42, 46, -1.5, 4.6), fov: 30, e: easeInOut },
  { g: T.end - 4, ...far(80, 40), e: easeInOut },
  // Ending — away, until the line is one light
  { g: T.end + 70, ...far(300, 30, 20, 2), e: easeIn },
  { g: T.total, ...far(320, 30, 20, 2) },
];
function Easing_inExpoOut(t: number) { return t < 0.5 ? 0.5 * easeIn(t * 2) : 0.5 + 0.5 * easeExpo((t - 0.5) * 2); }

export const camera = (g: number) => {
  let i = 0;
  while (i < KEYS.length - 2 && g >= KEYS[i + 1].g) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = ramp(g, a.g, b.g, b.e ?? ((x) => x));
  const k = hit(g, T.stop, 10) * 0.12 + hit(g, T.shock, 14) * 0.16 + hit(g, T.fix, 14) * 0.14 + hit(g, T.s7 + 2, 8) * 0.06;     // the hits shake it
  const sh = [k * Math.sin(g * 7.3), k * Math.cos(g * 9.1), k * Math.sin(g * 5.7)];
  const p = mix3(a.p, b.p, t), l = mix3(a.l, b.l, t);
  return { p: [p[0] + sh[0], p[1] + sh[1], p[2] + sh[2]] as [number, number, number], l, fov: mix(a.fov, b.fov, t) };
};
/** how fast the camera is moving (m per frame of film): for the blur of the whips */
export const camSpeed = (g: number) => { const a = camera(g - 0.5), b = camera(g + 0.5); return Math.hypot(b.p[0] - a.p[0] + b.l[0] - a.l[0], b.p[1] - a.p[1], b.p[2] - a.p[2] + b.l[2] - a.l[2]) / 2; };

const CAM = new PerspectiveCamera(40, W / H, 0.1, 400), V = new Vector3();
/** where a point of the world is on the screen: [x, y, distance], or null behind the camera */
export const project = (g: number, pt: number[]): [number, number, number] | null => {
  const c = camera(g);
  CAM.fov = c.fov; CAM.position.set(c.p[0], c.p[1], c.p[2]); CAM.lookAt(c.l[0], c.l[1], c.l[2]); CAM.updateProjectionMatrix(); CAM.updateMatrixWorld();
  V.set(pt[0], pt[1], pt[2]).project(CAM);
  if (V.z > 1) return null;
  return [(V.x * 0.5 + 0.5) * W, (-V.y * 0.5 + 0.5) * H, Math.hypot(pt[0] - c.p[0], pt[1] - c.p[1], pt[2] - c.p[2])];
};

// ---- the belt ---------------------------------------------------------------------------------------------------
const speed = (g: number) => {                              // m per thirtieth of a second
  if (g < T.s2) return 0.16;
  if (g < T.s7) return 0.07;
  if (g < T.s8) return 0.07 * (1 - ramp(g, T.s7, T.s7 + 5));                      // the line stops dead
  if (g < T.fix) return mix(0.02, 0.15, ramp(g, T.s8, T.s8 + 20));
  return mix(0.15, 0.2, ramp(g, T.fix, T.fix + 20));
};
const PH: number[] = [];
{ let s = 0; for (let i = 0; i <= T.total * 2 + 4; i++) { PH.push(s); s += speed(i / 2) / 2; } }
/** how far the belt has run by time g */
export const phase = (g: number) => { const x = Math.max(0, Math.min(PH.length - 2, g * 2)), i = Math.floor(x); return mix(PH[i], PH[i + 1], x - i); };

// ---- the boxes --------------------------------------------------------------------------------------------------
export type Box = { p: [number, number, number]; r: [number, number, number]; s: number; warn?: number };
const SPACING = 2.2, LEN = BELT_TO - BELT_FROM - 2, FLOW = Math.floor(LEN / SPACING), Y0 = BELT_Y + BOX / 2;
const V_S = 0.07;                                          // the belt's speed through the station scenes

/** the slots of the heap in front of the bottleneck gate, nearest and lowest first */
const SLOTS: [number, number, number][] = [];
[[10, 0], [9, 1], [7, 2], [5, 3], [3, 4]].forEach(([rows, L]) => { for (let r = 0; r < rows; r++) for (let c = 0; c < 2; c++) SLOTS.push([-1.05 - r * 0.78 - L * 0.36, Y0 + L * BOX, (c - 0.5) * 0.76]); });
for (let i = 0; i < 16; i++) SLOTS.push([-1.6 - (i % 8) * 0.9, BOX / 2 + (i >= 8 ? BOX : 0), (i % 2 ? 1 : -1) * (1.55 + 0.1 * (i % 3))]);          // and what falls off the belt
const heapCount = (g: number) => (g < T.settle ? 0 : Math.min(SLOTS.length, 2.2 * Math.exp((g - T.settle) / 112)) * (1 - ramp(g, T.fix, T.fix + 52)));
const heapBorn = (j: number) => (j < 2 ? T.settle + 2 + j * 6 : T.settle + 112 * Math.log((j + 1) / 2.2));

/** seen from far off, the boxes are drawn larger than they are, so that the flow can be read */
export const farness = (g: number) => { const c = camera(g); return ramp(Math.hypot(c.p[0] - c.l[0], c.p[1] - c.l[1], c.p[2] - c.l[2]), 52, 70); };

export const boxes = (g: number): Box[] => {
  const out: Box[] = [], ph = phase(g), big = 1 + 0.55 * farness(g);
  const heap = heapCount(g), heapBack = GX(BN) - 1.4 - Math.min(10, Math.ceil(heap / 2)) * 0.78;
  for (let k = 0; k < FLOW; k++) {
    const x = BELT_FROM + 1 + ((((k * SPACING + ph) % LEN) + LEN) % LEN);
    let s = Math.min(1, (x - BELT_FROM - 1) / 1.2, (BELT_TO - 1 - x) / 1.2), p: [number, number, number] = [x, Y0, 0], r: [number, number, number] = [0, 0, 0], warn = 0;
    if (g >= T.s2 && g < T.s3 + 6) {                                                 // S2: no supply — they go out, one by one
      if (x < 12) { const t0 = T.s2 + 16 + ((k * 7) % FLOW) * 2.6; s *= 1 - ramp(g, t0, t0 + 5, easeIn); warn = hit(g, t0 - 2, 7); }
    } else if (g >= T.s3 && g < T.s4 + 6) {                                         // S3: turned back at the gate, one after the other
      const xr = GX(1) - 1.0, dt = (x - xr) / V_S;
      if (x > GX(1) + 9) s = 0;
      else if (dt > 0) {
        if (g - dt < T.s3 + 4) s = 0;
        else { const u = Math.min(1, dt / 16), side = k % 2 ? 1 : -1; p = [xr - 1.5 * easeOut(u), dt < 16 ? Y0 + 1.3 * Math.sin(Math.PI * u) : Math.max(BOX / 2, Y0 + 1.3 * 0 - (dt - 16) * 0.12), side * 1.9 * easeOut(u)]; r = [dt * 0.16, dt * 0.05, side * dt * 0.21]; s *= 1 - ramp(dt, 30, 44); warn = hit(dt, 0, 10); }
      }
    } else if (g >= T.s4 && g < T.s5 + 6) { if (x > GX(2) - 6 && x < GX(2) + 12) s = 0; }
    else if (g >= T.s5 && g < T.s6 + 6) { if (x > GX(3) - 7 && x < GX(3) + 12) s = 0; }
    else if (g >= T.s6 && g < T.s7 + 6) { if (x > GX(4) - 8 && x < GX(4) + 12) s = 0; }
    else if (g >= T.s8) {                                                           // the bottleneck: a heap in front of it, next to nothing behind it
      if (g >= T.settle && x > heapBack && x <= GX(BN) + 0.3) s = 0;
      if (x > GX(BN) + 0.3) { const free = g >= T.fix && x < GX(BN) + (g - T.fix) * 0.5; if (!free && k % 6 !== 0 && g >= T.settle - 30) s *= 1 - ramp(g, T.settle - 30, T.settle); }
    }
    if (s > 0.01) out.push({ p: [p[0], p[1] + (big - 1) * BOX / 2, p[2]], r, s: s * big, warn });
  }
  if (g >= T.s4 && g < T.s5 + 6) {                                                  // S4: through the gate, and then: which way?
    const go = ramp(g, T.s4 + 6, T.s4 + 40, easeOut), lost = ramp(g, T.s4 + 40, T.s4 + 52);
    out.push({ p: [mix(GX(2) - 4, GX(2) + 3.2, go), Y0, 0], r: [0, lost * 0.7 * Math.sin((g - T.s4) * 0.19) + lost * 0.25 * Math.sin((g - T.s4) * 0.53), 0], s: 1, warn: 0.5 * lost * (0.5 + 0.5 * Math.sin(g * 0.5)) });
  }
  if (g >= T.s5 && g < T.s6 + 6) {                                                  // S5: forward, and back again, and again
    const per = 26, u = (((g - T.s5 - 8) % per) + per) % per, fwd = u < 19 ? easeInOut(u / 19) : 1 - easeIn((u - 19) / 7);
    out.push({ p: [GX(3) - 3.6 + 3.0 * fwd, Y0, 0], r: [0, 0, 0], s: 1, warn: u >= 19 ? 1 : 0 });
    out.push({ p: [GX(3) - 6.0 + 1.2 * fwd, Y0, 0], r: [0, 0, 0], s: 1 });
  }
  if (g >= T.s6 - 2 && g < T.s7 + 6) {                                              // S6: they keep coming down, faster than they are taken away
    for (let j = 0; j < 34; j++) {
      const born = T.s6 + 4 + 62 * Math.pow(j / 33, 0.62), tt = g - born, slot = SLOTS[j];
      if (tt <= 0) continue;
      const fall = Math.min(1, tt / 9), y = slot[1] + 7 * (1 - fall * fall) + (tt > 9 ? 0.16 * Math.exp(-(tt - 9) / 3) * Math.abs(Math.sin((tt - 9) * 0.9)) : 0);
      out.push({ p: [GX(4) + slot[0] + (rnd(j) - 0.5) * 0.16, y, slot[2] + (rnd(j + 5) - 0.5) * 0.1], r: [0, (rnd(j + 9) - 0.5) * 0.5, (1 - fall) * (rnd(j + 3) - 0.5) * 2], s: 1 });
    }
  }
  for (let j = 0; j < Math.ceil(heap); j++) {                                       // the heap
    const slot = SLOTS[j], tt = g - heapBorn(j), fall = Math.min(1, Math.max(0, tt) / 7), gone = g >= T.fix ? 1 - ramp(heap, j, j + 1) : 0;
    if (tt <= 0) continue;
    out.push({ p: [GX(BN) + slot[0] + (rnd(j + 30) - 0.5) * 0.14 + gone * 2.2, slot[1] + 3.5 * (1 - fall * fall) - gone * (slot[1] - Y0), slot[2] * (1 - 0.6 * gone) + (rnd(j + 35) - 0.5) * 0.1], r: [0, (rnd(j + 39) - 0.5) * 0.6, (1 - fall) * (rnd(j + 33) - 0.5) * 1.6], s: 1 - gone, warn: 0.35 * (1 - ramp(g, T.fix, T.fix + 10)) });
  }
  return out;
};

// ---- the gates --------------------------------------------------------------------------------------------------
export type Gate = { on: number; red: number; wide: number; icon: number; alert: number; boost: number };
const HOPS: [number, number][] = [[T.settle - 52, 1], [T.settle - 40, 4], [T.settle - 30, 0], [T.settle - 21, 5], [T.settle - 13, 2], [T.settle - 6, 4], [T.settle, BN]];
const SEEK: [number, number][] = [[T.s12 + 10, 0], [T.s12 + 19, 4], [T.s12 + 27, 1], [T.s12 + 34, 5], [T.s12 + 40, 2], [T.lock - 3, BN]];
/** which gate the radar's target is on in S12 (−1 = none), and how long it has been there */
export const seek = (g: number): [number, number] => { let cur: [number, number] = [-1, 0]; for (const [t, i] of SEEK) if (g >= t) cur = [i, g - t]; return g >= T.fix + 30 ? [-1, 0] : cur; };

export const gates = (g: number): Gate[] => Array.from({ length: N }, (_, i) => {
  const on = ramp(g, 5 + (N - 1 - i) * 5, 9 + (N - 1 - i) * 5) * (g >= T.s7 && g < T.s8 ? mix(1, 0.25, ramp(g, T.s7, T.s7 + 5)) : 1);
  let red = 0, boost = 0;
  if (i === 0) red = hit(g, keyAt(2) - 2, 9) + hit(g, keyAt(2) + 8, 12);
  if (i === 1 && g >= T.s3 && g < T.s4) { const per = SPACING / V_S, u = (((g - T.s3 - 4) % per) + per) % per; red = Math.max(0, 1 - u / 10); }
  if (i === 2 && g >= T.s4 + 44 && g < T.s5) red = 0.55 * (Math.sin(g * 0.9) > 0.3 ? 1 : 0.15);
  if (i === 3 && g >= T.s5 && g < T.s6) { const per = 26, u = (((g - T.s5 - 8) % per) + per) % per; red = u >= 19 ? 1 : 0; }
  if (i === 4 && g >= T.s6 && g < T.s7) red = ramp(g, T.s6 + 40, T.s6 + 80);
  if (i === 5 && g >= T.s7 && g < T.s8) red = ramp(g, T.shut + 30, T.shut + 36) * (0.75 + 0.25 * Math.sin(g * 0.4)) + hit(g, T.shock, 16);
  if (g >= T.s8) {
    let cur = -1; for (const [t, j] of HOPS) if (g >= t) cur = j;
    if (cur === i) red = i === BN && g >= T.settle ? 1 - ramp(g, T.fix, T.fix + 8) : g < T.settle ? 1 : 0;
    boost = g >= T.fix ? hit(g, T.fix + 8 + Math.abs(i - BN) * 7, 24) : 0;
    if (i === 0 && g >= T.dock && g < T.lock) boost = Math.max(boost, 0.8 + 0.2 * Math.sin(g * 0.6));
    if (g >= T.s10 && g < T.s11) boost = Math.max(boost, hit(g, T.s10 + 10 + i * 17, 26));
  }
  return { on, red: Math.min(1, red), wide: i === BN ? ramp(g, T.fix, T.fix + 16, easeBack) : 0, icon: 1 - 0.86 * ramp(g, T.s8 + 6, T.s8 + 30), alert: i === BN ? ramp(g, T.settle, T.settle + 4) * (1 - ramp(g, T.fix, T.fix + 8)) : 0, boost };
});

/** how dark the hall is (0 = lit, 1 = the lights are down): the moment the line stops in S7, and the end */
export const dark = (g: number) => (g >= T.s7 && g < T.s8 ? 0.62 * ramp(g, T.s7, T.s7 + 5) * (1 - ramp(g, T.s8 - 8, T.s8)) : 0);
/** the shutter that comes down in front of the last gate (its height above the belt), and whether it is there */
export const shutter = (g: number): number | null => (g < T.shut || g >= T.s8 + 14 ? null : g < T.s8 ? mix(7.5, 0, easeIn(ramp(g, T.shut, T.shut + 26))) + 0.12 * hit(g, T.shut + 26, 8) : mix(0, 7.5, easeIn(ramp(g, T.s8, T.s8 + 14))));
/** the chip: where it is, how it is turned, how large (0 = not there) */
export const chip = (g: number): { p: [number, number, number]; r: [number, number, number]; s: number } => {
  if (g < T.s10) return { p: [0, 0, 0], r: [0, 0, 0], s: 0 };
  const c = camera(g), hover: [number, number, number] = [c.l[0] + 0.5, 6.9 + 0.2 * Math.sin(g * 0.13), 2.6];
  const onEasy: [number, number, number] = [GX(0), 6.0, 0], onBN: [number, number, number] = [GX(BN), 6.0, 0];
  const a = ramp(g, T.s11 + 2, T.dock, easeInOut), b = ramp(g, T.lock + 2, T.fix - 2, easeInOut);
  const p = b > 0 ? mix3(onEasy, onBN, b) : mix3(hover, onEasy, a);
  p[1] += 2.2 * Math.sin(Math.PI * b) + 0.5 * Math.sin(Math.PI * a);
  const docked = (a >= 1 && b <= 0) || b >= 1;
  return { p, r: [docked ? 0 : 0.5 + 0.2 * Math.sin(g * 0.1), docked ? Math.PI / 2 : g * 0.11, 0], s: 1.7 * ramp(g, T.s10 + 4, T.s10 + 14, easeBack) * mix(1, 0.7, Math.max(a, 0)) * (1 - ramp(g, T.end + 20, T.end + 40)) };
};
/** S9: how strongly the streams of energy that run into the one gate are lit */
export const lanes = (g: number) => ramp(g, T.s9 + 2, T.s9 + 16) * (1 - ramp(g, T.s10 - 6, T.s10 + 2));
/** S4: the paths beyond the third gate — how far they have grown, and which of them is lit right now */
export const paths = (g: number) => ({ grow: ramp(g, T.s4 + 30, T.s4 + 56, easeOut), pick: Math.floor((g - T.s4) / 7) % 4, on: g >= T.s4 + 28 && g < T.s5 + 4 ? 1 - ramp(g, T.s5 - 4, T.s5 + 4) : 0 });
/** the ending: the line becomes one light (0–1), and the picture goes to black (0–1) */
export const closing = (g: number) => ({ glow: ramp(g, T.end, T.end + 40, easeIn), black: ramp(g, T.end + 36, T.end + 62) });
/** S5: 1 while the box is being pulled back to where it started (the picture glitches with it) */
export const rewinding = (g: number) => (g >= T.s5 && g < T.s6 && (((g - T.s5 - 8) % 26) + 26) % 26 >= 19 ? 1 : 0);
