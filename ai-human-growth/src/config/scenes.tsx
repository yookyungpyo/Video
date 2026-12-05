import React from "react";
import { CUE, SCENE_T } from "../data";
import { Look, Patch, Placement, Pose, Stroke, boilAt, loop, track } from "../components/Sketch";
import { INK, ORANGE, STAGE_H, W, easeBack, easeExpo, easeIn, easeInOut, easeOut, easeSine, linear, ramp, rand } from "../theme";

// What the drawing does, scene by scene: where the camera is, what moves, how a scene arrives and leaves.
// g is the global frame. The words are in subtitles.tsx; the shared moments are in src/data/timing.json (cues).
//
// How the scenes are joined (no slide show):
//   1 is drawn on · 2 is drawn on · 3 cuts in with the fall · 4 rises from below · 5 opens like a lift door ·
//   5 shoots up and 6 comes down from above (the camera follows the lift) · 6 parts in the middle into the two
//   halves of 7 · 8 is drawn on · 9 comes down from above (the camera keeps climbing) · 9 fades into the paper
const S = SCENE_T;
const P = (z: number, x: number, y: number): Pose => ({ z, x, y });
export type Layer = { pose: Pose; look: Look; draw?: { id: string; t: number } };

/** a pulse that jumps to 1 on frame `at` and dies away */
const hit = (g: number, at: number, len = 14) => (g >= at ? 1 - ramp(g, at, at + len, easeOut) : 0);
/** the bob of a step: one step every `per` frames from `from` */
const bob = (g: number, from: number, per = 12, amp = 7) => (g < from ? 0 : -amp * Math.abs(Math.sin((Math.PI * (g - from)) / per)));
/** short pen marks that flick out from a point and fade — sweat, effort */
const flicks = (p: Placement, x: number, y: number, g: number, from: number, to: number, n = 3, color = INK) => {
  if (g < from || g >= to) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const life = (((g - from) / 16 + i / n) % 1);
        const ang = -2.6 + i * 0.5 + 0.3 * rand(i + Math.floor((g - from) / 16 + i / n));
        const [cx, cy] = p.P(x, y);
        const d0 = (20 + 60 * life) * p.z, d1 = d0 + 26 * p.z;
        return <Stroke key={i} d={`M ${cx + Math.cos(ang) * d0},${cy + Math.sin(ang) * d0} L ${cx + Math.cos(ang) * d1},${cy + Math.sin(ang) * d1}`} t={1} color={color} width={5} opacity={Math.sin(Math.PI * life)} />;
      })}
    </>
  );
};
/** speed lines racing down the stage — the lift is going up */
const speedLines = (g: number, a: number) => {
  if (a <= 0.01) return null;
  return (
    <>
      {Array.from({ length: 16 }, (_, i) => {
        const x = 40 + rand(i + 3) * (W - 80);
        const len = 120 + 260 * rand(i + 9);
        const y = ((g * (46 + 40 * rand(i + 5)) + rand(i) * 1400) % (STAGE_H + 500)) - 300;
        return <Stroke key={i} d={`M ${x},${y} L ${x},${y + len}`} t={1} color={i % 5 === 0 ? ORANGE : INK} width={i % 3 === 0 ? 5 : 3} opacity={a * (0.35 + 0.5 * rand(i + 13))} />;
      })}
    </>
  );
};

// ------------------------------------------------------------------ the scenes ----
const scene: Record<number, (g: number) => Layer[]> = {
  // 01  two people, one trophy: a fast push in on the trophy, then both of them in turn
  1: (g) => {
    const pose = track(g, [[0, P(1.0, 0.5, 0.5)], [14, P(1.5, 0.515, 0.3), easeExpo], [32, P(1.56, 0.515, 0.3), linear], [46, P(1.0, 0.5, 0.5), easeInOut], [S[1].to, P(1.06, 0.5, 0.5), linear]]);
    const [a, b] = CUE.who1;
    const pulse = 1 + 0.1 * hit(g, 12, 10) + 0.07 * hit(g, CUE.ask1, 12) + 0.03 * Math.sin(g / 4);
    return [{ pose, draw: { id: "draw-1", t: ramp(g, 0, 11) },
      look: { alpha: 1 - ramp(g, S[1].to - 3, S[1].to + 3), boil: boilAt(g), accent: { center: [0.515, 0.14], reveal: ramp(g, 8, 22), scale: pulse },
        overlay: (p) => (
          <>
            <Stroke d={loop(...p.P(0.2, 0.66), 0.17 * p.wi, 0.3 * p.hi)} t={ramp(g, a, a + 10, easeOut)} color={ORANGE} width={7} opacity={1 - ramp(g, S[1].to - 8, S[1].to - 2)} />
            <Stroke d={loop(...p.P(0.83, 0.66), 0.17 * p.wi, 0.3 * p.hi)} t={ramp(g, b, b + 10, easeOut)} color={ORANGE} width={7} opacity={1 - ramp(g, S[1].to - 8, S[1].to - 2)} />
          </>
        ) } }];
  },
  // 02  up the stairs, step by step: tilt up, a small bob with every step, sweat
  2: (g) => {
    const f = S[2].from;
    const pose = track(g, [[f, P(1.3, 0.45, 0.57)], [S[2].to, P(1.36, 0.56, 0.42), easeSine]]);
    const k = g - f;
    const patches: Patch[] = [
      { box: [0.2, 0.08, 0.32, 0.42], transform: `translate(${(-1.2 * Math.abs(Math.sin(k / 5))).toFixed(2)}%, ${(2.2 * Math.sin(k / 5)).toFixed(2)}%) scale(${(1 + 0.12 * Math.abs(Math.sin(k / 5))).toFixed(3)})` },
      { box: [0.07, 0.5, 0.21, 0.8], transform: `translateX(${(-1.6 * Math.abs(Math.sin(k / 4))).toFixed(2)}%)` },
    ];
    return [{ pose, draw: { id: "draw-2", t: ramp(g, f - 1, f + 10) }, look: { alpha: g >= S[2].to ? 0 : 1, boil: boilAt(g), shiftY: bob(g, CUE.steps2[0] - 6), patches, overlay: (p) => flicks(p, 0.3, 0.22, g, f + 10, S[2].to) } }];
  },
  // 03  the fall: the picture slams down and shakes; the scribble spins in over his head
  3: (g) => {
    const f = CUE.fall3;
    const k = g - f;
    const shake = Math.exp(-k / 5) * (k >= 0 ? 1 : 0);
    const pose = P(1.4, 0.43, 0.55);
    const pop = ramp(g, f + 4, f + 15, easeBack);
    const patches: Patch[] = [
      { box: [0.25, 0.04, 0.49, 0.49], origin: [0.375, 0.22], transform: `rotate(${(-200 * (1 - ramp(g, f + 4, f + 16, easeOut)) + 7 * Math.sin(k / 6)).toFixed(2)}deg) scale(${pop.toFixed(3)})`, opacity: ramp(g, f + 4, f + 7) },
      { box: [0.13, 0.46, 0.24, 0.68], transform: `translate(${(-1.5 * Math.abs(Math.sin(k / 6))).toFixed(2)}%, ${(1.5 * Math.sin(k / 6)).toFixed(2)}%)` },
    ];
    return [{ pose, look: { alpha: g >= f ? 1 - ramp(g, S[3].to - 2, S[3].to + 3) : 0, boil: boilAt(g), patches,
      shiftX: 26 * shake * Math.sin(k * 2.4), shiftY: -150 * (1 - ramp(g, f, f + 4, easeIn)) + 34 * shake * Math.cos(k * 2.9) + (g >= S[3].to - 2 ? 300 * ramp(g, S[3].to - 2, S[3].to + 4, easeIn) : 0),
      rot: 2.2 * shake * Math.sin(k * 1.7) } }];
  },
  // 04  up again: he rises into the picture, the camera climbs from his feet to his fist, the orange lines come one by one
  4: (g) => {
    const f = S[4].from;
    const pose = track(g, [[f, P(1.15, 0.5, 0.74)], [f + 34, P(1.15, 0.5, 0.46), easeInOut], [CUE.grow4 - 26, P(1.18, 0.5, 0.45), linear], [CUE.grow4 + 2, P(1.62, 0.66, 0.36), easeInOut], [S[4].to, P(1.7, 0.66, 0.35), linear]]);
    const pulse = 1 + 0.12 * hit(g, CUE.grow4, 12) + 0.03 * Math.sin(g / 4);
    return [{ pose, look: { alpha: g >= f - 2 && g < S[4].to + 2 ? 1 - ramp(g, S[4].to - 3, S[4].to + 2) : 0, boil: boilAt(g), shiftY: 520 * (1 - ramp(g, f - 2, f + 10, easeBack)),
      accent: { center: [0.7, 0.4], from: -60, reveal: ramp(g, CUE.grow4 - 22, CUE.grow4 - 2), scale: pulse },
      patches: [{ box: [0.12, 0.38, 0.28, 0.66], transform: `translateX(${(-1.8 * Math.abs(Math.sin((g - f) / 5))).toFixed(2)}%)` }] } }];
  },
  // 05  the lift: opens like a door, the chip pulses, then it is gone — straight up
  5: (g) => {
    const f = CUE.door5;
    const open = ramp(g, f - 1, f + 13, easeInOut);
    const cx = 0.57 * W;
    const go = ramp(g, CUE.shoot5, CUE.shoot5 + 24, easeIn);
    const pose = track(g, [[f, P(1.1, 0.57, 0.5)], [CUE.shoot5, P(1.2, 0.57, 0.5), linear]]);
    const pulse = 1 + 0.16 * Math.max(...CUE.chip5.map((c) => hit(g, c, 12)), hit(g, CUE.skip5, 10)) + 0.03 * Math.sin(g / 3);
    const lines = ramp(g, CUE.shoot5 - 6, CUE.shoot5 + 6) * (1 - ramp(g, CUE.arrive6 - 4, CUE.arrive6 + 6));
    return [
      { pose, look: { alpha: g >= f - 1 && go < 1 ? 1 : 0, boil: boilAt(g), stageClip: open < 1 ? `inset(0 ${((1 - open) * (W - cx)).toFixed(1)}px 0 ${((1 - open) * cx).toFixed(1)}px)` : undefined,
        shiftY: -1150 * go - 5 * Math.sin(g * 1.9) * ramp(g, CUE.shoot5 - 10, CUE.shoot5), blurY: 34 * go,
        accent: { center: [0.565, 0.13], reveal: ramp(g, f + 8, f + 22), scale: pulse } } },
      // the shaft after the lift has left: only speed
      { pose, look: { alpha: lines > 0.01 ? 1 : 0, boil: null, picClip: "inset(0 100% 0 0)", overlay: () => speedLines(g, lines) } },
    ];
  },
  // 06  both at the top: the summit comes down into the picture, then a pull out from the trophy to both of them
  6: (g) => {
    const f = CUE.arrive6;
    const arrive = ramp(g, f - 10, f + 6, easeOut);
    const pose = track(g, [[f, P(1.55, 0.52, 0.34)], [f + 8, P(1.55, 0.52, 0.34)], [f + 64, P(1.0, 0.5, 0.5), easeInOut], [S[6].to, P(1.04, 0.5, 0.5), linear]]);
    const pulse = 1 + 0.14 * hit(g, f + 2, 14) + 0.03 * Math.sin(g / 4);
    const part = ramp(g, S[6].to - 5, S[6].to + 7, easeIn);                // the picture parts in the middle
    const on = g >= f - 10 && part < 1;
    const base: Look = { alpha: on ? 1 : 0, boil: boilAt(g), shiftY: -950 * (1 - arrive), blurY: 26 * (1 - arrive) * (arrive > 0 ? 1 : 0), accent: { center: [0.52, 0.3], reveal: ramp(g, f, f + 12), scale: pulse } };
    if (part <= 0) return [{ pose, look: base }];
    return [
      { pose, look: { ...base, picClip: "inset(0 50% 0 0)", shiftX: -640 * part } },
      { pose, look: { ...base, picClip: "inset(0 0 0 50%)", shiftX: 640 * part, accent: undefined } },
    ];
  },
  // 07  side by side: the two halves slide in; the muscle grows on the left, the stopwatch on the right
  7: (g) => {
    const f = S[7].from;
    const inn = ramp(g, f - 3, f + 11, easeOut);
    const pose = track(g, [[f, P(1.0, 0.5, 0.5)], [S[7].to, P(1.05, 0.5, 0.5), linear]]);
    const [a, b] = CUE.bubbles7;
    const grow = (at: number) => 1 + 0.12 * ramp(g, at, at + 12, easeBack) + 0.1 * hit(g, at + 2, 12) + 0.015 * Math.sin((g - at) / 7) * (g > at ? 1 : 0);
    const alpha = g >= f - 3 ? 1 - ramp(g, S[7].to - 3, S[7].to + 3) : 0;
    const tick = g > b ? 5 * Math.sin((g - b) / 2.5) * Math.exp(-(g - b) / 30) : 0;
    return [
      { pose, look: { alpha, boil: boilAt(g), picClip: "inset(0 50% 0 0)", shiftX: -640 * (1 - inn),
        patches: [{ box: [0.07, 0.0, 0.47, 0.4], origin: [0.14, 0.38], transform: `scale(${grow(a).toFixed(4)})` }],
        accent: { center: [0.14, 0.38], scale: grow(a) } } },
      { pose, look: { alpha, boil: boilAt(g), picClip: "inset(0 0 0 50%)", shiftX: 640 * (1 - inn),
        patches: [{ box: [0.57, 0.0, 0.97, 0.41], origin: [0.9, 0.38], transform: `scale(${grow(b).toFixed(4)}) rotate(${(tick * 0.5).toFixed(2)}deg)` }],
        overlay: (p) => <Stroke d={`M ${p.P(0.5, 0.44)[0] + 3},${p.P(0.5, 0.44)[1]} C ${p.P(0.5, 0.6)[0] - 6},${p.P(0.5, 0.6)[1]} ${p.P(0.5, 0.8)[0] + 7},${p.P(0.5, 0.8)[1]} ${p.P(0.5, 0.97)[0] - 2},${p.P(0.5, 0.97)[1]}`}
          t={ramp(g, f + 6, f + 20, easeOut)} color={INK} width={5} dash="2 16" /> } },
    ];
  },
  // 08  the laptop keeps working while he climbs: close on the laptop, then over to him — the laptop stays in the picture
  8: (g) => {
    const f = S[8].from;
    const pose = track(g, [[f, P(1.7, 0.23, 0.6)], [CUE.move8, P(1.78, 0.23, 0.6), linear], [CUE.judge8, P(1.22, 0.47, 0.5), easeInOut], [S[8].to, P(1.27, 0.5, 0.46), linear]]);
    const k = g - CUE.work8;
    const pulse = 1 + 0.1 * Math.max(0, Math.sin(k / 3.2)) ** 3 + 0.02 * Math.sin(g / 4);
    const out = ramp(g, S[8].to - 4, S[8].to + 8, easeIn);
    return [{ pose, draw: { id: "draw-8", t: ramp(g, f - 1, f + 11) },
      look: { alpha: g >= f - 1 && out < 1 ? 1 : 0, boil: boilAt(g), shiftY: bob(g, CUE.steps8[0] - 7, 14, 6) + 950 * out, blurY: 18 * Math.sin(Math.PI * out),
        accent: { center: [0.16, 0.5], scale: pulse, reveal: ramp(g, f + 6, f + 18), from: -120 },
        patches: [{ box: [0.29, 0.36, 0.4, 0.52], transform: `translateX(${(-1.6 * Math.abs(Math.sin((g - f) / 5))).toFixed(2)}%)` }],
        overlay: (p) => {
          if (k < 0) return null;
          const [cx, cy] = p.P(0.205, 0.685);
          const r = 0.062 * p.wi;
          const a0 = k * 0.21;
          const arc = (s: number, e: number) => `M ${cx + r * Math.cos(s)},${cy + r * Math.sin(s)} A ${r} ${r} 0 ${e - s > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(e)},${cy + r * Math.sin(e)}`;
          return (
            <>
              <Stroke d={arc(a0, a0 + 1.9)} t={1} color={ORANGE} width={6} opacity={ramp(g, CUE.work8, CUE.work8 + 6)} />
              <Stroke d={arc(a0 + Math.PI, a0 + Math.PI + 1.1)} t={1} color={ORANGE} width={6} opacity={0.7 * ramp(g, CUE.work8, CUE.work8 + 6)} />
              {[0, 1, 2].map((i) => { const [dx, dy] = p.P(0.165 + i * 0.04, 0.87); return <Stroke key={i} d={`M ${dx},${dy} L ${dx + 0.1},${dy}`} t={1} color={ORANGE} width={11 * p.z * 0.75} opacity={0.25 + 0.75 * Math.max(0, Math.sin(k / 4 - i * 0.9)) ** 2} />; })}
            </>
          );
        } } }];
  },
  // 09  higher: the picture comes down from above, the camera climbs slowly towards the flag; then the drawing fades into the paper
  9: (g) => {
    const f = S[9].from;
    const inn = ramp(g, f - 4, f + 10, easeOut);
    const pose = track(g, [[f, P(1.2, 0.45, 0.6)], [CUE.fade9[1], P(1.24, 0.58, 0.4), easeSine]]);
    const gone = ramp(g, CUE.fade9[0], CUE.fade9[1], easeInOut);
    const pulse = 1 + 0.16 * Math.max(...CUE.flag9.map((c) => hit(g, c, 14))) + 0.03 * Math.sin(g / 4);
    return [{ pose, look: { alpha: g >= f - 4 ? 1 - gone : 0, boil: boilAt(g), shiftY: -950 * (1 - inn) + bob(g, f + 12, 16, 5) * (1 - gone), blurY: 18 * Math.sin(Math.PI * inn), blur: 10 * gone,
      accent: { center: [0.77, 0.12], reveal: ramp(g, f + 10, f + 24), scale: pulse } } }];
  },
};

/** everything that is on the stage at frame g, back to front */
export const layersAt = (g: number): { n: number; layers: Layer[] }[] => {
  const out: { n: number; layers: Layer[] }[] = [];
  for (let n = 1; n <= 9; n++) {
    if (g < S[n].from - 12 || g > S[n].to + 12) continue;
    const layers = scene[n](g).filter((l) => (l.look.alpha ?? 1) > 0.003);
    if (layers.length) out.push({ n, layers });
  }
  return out;
};
/** the largest vertical motion blur asked for at frame g (one shared SVG filter) */
export const blurYAt = (g: number) => Math.max(0, ...layersAt(g).flatMap((s) => s.layers.map((l) => l.look.blurY ?? 0)));
