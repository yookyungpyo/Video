import React from "react";
import { ASK, BRK, S, TL, nat, spoken } from "./data";
import { Backing, Cam, Glow, Patch, Shade, Stage, Water, Win, cam, camMix, cover, mid, winMask } from "./components/Stage";
import { Cap } from "./components/Type";
import { BG_RGB, FOAM_RGB, GOLD_RGB, H, SAFE, TX, W, WIN_A, WIN_B, WIN_C, easeIn, easeInOut, easeExpo, easeOut, hit, mix, ramp, rnd } from "./theme";

type G = { g: number };

/** The window at frame g: low and narrow while the sea is in the bottle, wider the moment the bottle breaks, and the
 *  whole safe height for the last question. */
export const winAt = (g: number): Win => {
  const o = ramp(g, BRK, BRK + 14, easeExpo), c = ramp(g, ASK - 6, ASK + 30, easeInOut);
  return [mix(mix(WIN_A[0], WIN_B[0], o), WIN_C[0], c), mix(mix(WIN_A[1], WIN_B[1], o), WIN_C[1], c)];
};
/** the middle of the caption block: between the window and the lower safe line (the last opening is not followed) */
export const capY = (g: number) => (mix(WIN_A[1], WIN_B[1], ramp(g, BRK, BRK + 14, easeExpo)) + SAFE.bottom) / 2 - 2;

/** how many frames a scene takes to come in over the one before it (0 = a hard cut) */
const XF: Record<number, number> = { 1: 0, 2: 6, 3: 5, 4: 4, 5: 0, 6: 8, 7: 7, 8: 14, 9: 0 };
const until = (n: number) => (n < 8 ? S(n + 1).from + XF[n + 1] : TL.totalFrames);
const arrive = (g: number, n: number) => (XF[n] ? ramp(g, S(n).from, S(n).from + XF[n]) : 1);

/** drawings over the picture, in screen pixels; they stay inside the safe band */
const Over: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const m = winMask([SAFE.top, SAFE.bottom], [36, 36]);
  return <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, WebkitMaskImage: m, maskImage: m }}>{children}</svg>;
};

/** a flash of light over the window */
export const Flash: React.FC<{ g: number; at: number; len?: number; colour?: string; amount?: number }> = ({ g, at, len = 12, colour = FOAM_RGB, amount = 1 }) => {
  const a = hit(g, at, len) * amount, win = winAt(g), m = winMask(win, [50, 60]);
  return a <= 0.004 ? null : <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: `rgba(${colour},${a})`, WebkitMaskImage: m, maskImage: m }} />;
};

/** a band of light that crosses the window once */
export const Sweep: React.FC<{ g: number; at: number; len?: number; colour?: string }> = ({ g, at, len = 18, colour = GOLD_RGB }) => {
  if (g < at - 2 || g > at + len) return null;
  const t = ramp(g, at - 2, at + len, easeInOut), win = winAt(g), m = winMask(win, [50, 60]), x = mix(-500, W + 200, t);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, WebkitMaskImage: m, maskImage: m, mixBlendMode: "screen" }}>
      <div style={{ position: "absolute", left: x, top: win[0] - 200, width: 320, height: win[1] - win[0] + 400, transform: "skewX(-18deg)", background: `linear-gradient(to right, rgba(${colour},0), rgba(${colour},${0.5 * Math.sin(Math.PI * t)}), rgba(255,255,255,${0.35 * Math.sin(Math.PI * t)}), rgba(${colour},0))` }} />
    </div>
  );
};

/** light travelling over glass: a slanted band, let through only where the bottle is (mask in % of the picture) */
const Glint: React.FC<{ g: number; period?: number; mask: string; a?: number }> = ({ g, period = 96, mask, a = 0.34 }) => {
  const x = ((g % period) / period) * 140 - 20;
  return <div style={{ position: "absolute", inset: 0, mixBlendMode: "screen", background: `linear-gradient(104deg, rgba(210,238,255,0) ${x - 7}%, rgba(210,238,255,${a}) ${x}%, rgba(210,238,255,0) ${x + 7}%)`, WebkitMaskImage: mask, maskImage: mask }} />;
};

/** S01 — the wave in the bottle: a fast push in; the water moves, light runs over the glass. Picture and words from frame 0. */
export const Scene1: React.FC<G> = ({ g }) => {
  const s = S(1), win = winAt(g), end = until(1);
  if (g >= end) return null;
  const push = ramp(g, 0, 26, easeExpo), drift = ramp(g, 14, end);
  const c = cover(1, camMix(cam(1150, 0.5, 0.5), cam(1540 + 240 * drift, mix(0.47, 0.42, drift), 0.52), push), win, 16);
  return (
    <>
      <Backing n={1} c={c} win={win} />
      <Stage n={1} c={c} win={win} tilt={[0, mix(-5, 4, ramp(g, 0, s.to)), 0]}>
        <Water n={1} id="w1" g={g} amount={15 + 5 * Math.sin(g * 0.12)} mask="radial-gradient(ellipse 34% 37% at 40% 53%, #000 62%, transparent 100%)" />
        <Glint g={g} period={84} mask="radial-gradient(ellipse 46% 40% at 50% 52%, #000 72%, transparent 100%)" />
        <Shade fx={0.44} fy={0.52} rx={54} ry={64} a={0.92} />
      </Stage>
    </>
  );
};

/** S02 — the one who looks at it: from the bottle to the face, slowly; everything else sinks into the dark. */
export const Scene2: React.FC<G> = ({ g }) => {
  const s = S(2), N = nat(2), win = winAt(g), end = until(2);
  if (g < s.from || g >= end) return null;
  const t = easeInOut(ramp(g, s.from + 16, s.from + 86)), whip = ramp(g, S(3).from - 5, end, easeIn);
  const c = cover(2, camMix(cam(1900, 0.36, 0.64), cam(1820, 0.72, 0.44), t), win, 20);
  return (
    <>
      <Backing n={2} c={c} win={win} opacity={arrive(g, 2)} />
      <Stage n={2} c={c} win={win} opacity={arrive(g, 2)} tilt={[0, mix(5, -4, t), 0]} dx={-260 * whip} filter={whip > 0.01 ? `blur(${9 * whip}px)` : undefined}>
        <Water n={2} id="w2" g={g} amount={9} mask="radial-gradient(ellipse 21% 23% at 30% 70%, #000 58%, transparent 100%)" />
        <Glint g={g} period={110} a={0.24} mask="radial-gradient(ellipse 27% 25% at 34% 68%, #000 70%, transparent 100%)" />
        <Glow x={0.18 * N.w} y={0.14 * N.h} r={N.w * 0.16} a={0.16 + 0.05 * Math.sin(g * 0.5) * Math.sin(g * 0.13)} colour="255,214,150" />
        <Shade fx={mix(0.33, 0.7, t)} fy={mix(0.68, 0.4, t)} rx={38} ry={52} a={0.96} />
      </Stage>
    </>
  );
};

/** S03 — the old work, only faster: the three panels switch on, then short jump cuts in time with the words. */
export const Scene3: React.FC<G> = ({ g }) => {
  const s = S(3), v = spoken(3), N = nat(3), win = winAt(g), end = until(3);
  if (g < s.from || g >= end) return null;
  const cuts: { at: number; a: Cam; b: Cam }[] = [
    { at: s.from, a: cam(1300, 0.5, 0.5), b: cam(1400, 0.5, 0.48) },           // all of it
    { at: v[3][0], a: cam(1780, 0.53, 0.44), b: cam(1860, 0.53, 0.44) },       // 기획자는 — the face
    { at: v[4][1], a: cam(1900, 0.24, 0.3), b: cam(1980, 0.24, 0.3) },         // 더 빠르게 — the chart
    { at: v[5][0], a: cam(1780, 0.62, 0.62), b: cam(1860, 0.62, 0.62) },       // 디자이너는 — the hands on the keys
    { at: v[6][1], a: cam(1900, 0.76, 0.28), b: cam(1980, 0.76, 0.28) },       // 더 빠르게 — the picture, the page
  ];
  const i = cuts.reduce((k, q, j) => (g >= q.at ? j : k), 0), q = cuts[i], punch = i > 0 ? hit(g, q.at, 8) : 0;
  const base = camMix(q.a, q.b, ramp(g, q.at, q.at + 60)), dive = ramp(g, S(4).from - 9, end, easeIn);
  const c = cover(3, camMix({ ...base, w: base.w * (1 + 0.07 * punch) }, cam(3300, 0.3, 0.8), dive), win, 16);
  const whip = 1 - ramp(g, s.from, s.from + 8, easeExpo);
  const icons: [number, number, number, number, number][] = [[0.205, 0.26, 0.13, 0.22, v[0][0]], [0.695, 0.17, 0.105, 0.16, v[1][0]], [0.85, 0.415, 0.125, 0.22, v[2][0]]];
  return (
    <>
      <Backing n={3} c={c} win={win} opacity={arrive(g, 3)} />
      <Stage n={3} c={c} win={win} opacity={arrive(g, 3)} dx={260 * whip} filter={whip > 0.01 ? `blur(${9 * whip}px)` : dive > 0.01 ? `blur(${5 * dive}px)` : undefined}>
        <Water n={3} id="w3" g={g} amount={7} mask="radial-gradient(ellipse 15% 13% at 29% 78%, #000 55%, transparent 100%)" />
        {icons.map(([fx, fy, rx, ry, at], k) => {
          const on = ramp(g, at, at + 3), pop = hit(g, at, 14), m = `radial-gradient(ellipse ${rx * 100}% ${ry * 100}% at ${fx * 100}% ${fy * 100}%, #000 70%, transparent 100%)`;
          return (
            <React.Fragment key={k}>
              <div style={{ position: "absolute", left: (fx - rx * 1.25) * N.w, top: (fy - ry * 1.25) * N.h, width: rx * 2.5 * N.w, height: ry * 2.5 * N.h, opacity: 1 - on, background: `radial-gradient(ellipse at center, rgba(${BG_RGB},0.93) 52%, rgba(${BG_RGB},0) 100%)` }} />
              <Patch n={3} mask={m} opacity={pop} filter={`brightness(${1 + 0.9 * pop})`} transform={`scale(${1 + 0.12 * pop})`} origin={[fx, fy]} />
              <Glow x={fx * N.w} y={fy * N.h} r={N.w * rx * (1.2 + 0.8 * pop)} a={0.5 * pop} />
            </React.Fragment>
          );
        })}
        <Shade fx={0.5} fy={0.45} rx={56} ry={66} a={0.7} />
      </Stage>
    </>
  );
};

/** a crack in the glass: a jagged line that grows (picture pixels) */
const crack = (seed: number, ox: number, oy: number, ang: number, len: number) => {
  let x = ox, y = oy, a = ang, d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
  for (let i = 0; i < 6; i++) { a += (rnd(seed + i) - 0.5) * 1.9; const l = (len / 6) * (0.5 + 1.0 * rnd(seed + i + 20)); x += Math.cos(a) * l; y += Math.sin(a) * l; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; }
  return d;
};

/** S04 — the sea held in the bottle: the camera goes inside; the water rises, the glass begins to crack and to shake. */
export const Scene4: React.FC<G> = ({ g }) => {
  const s = S(4), N = nat(4), win = winAt(g);
  if (g < s.from || g >= BRK) return null;
  const settle = ramp(g, s.from, s.from + 14, easeExpo), enter = easeInOut(ramp(g, s.from + 34, BRK - 4)), rise = ramp(g, s.from, BRK, easeIn), strain = ramp(g, BRK - 90, BRK, easeIn);
  const c = cover(4, camMix(camMix(cam(1900, 0.4, 0.72), cam(1400, 0.52, 0.58), settle), cam(2150, 0.46, 0.72), enter), win, 30);
  const sh = strain * strain * 10;
  const origins: [number, number, number][] = [[0.52, 0.5, BRK - 70], [0.3, 0.6, BRK - 52], [0.64, 0.6, BRK - 38], [0.41, 0.66, BRK - 26], [0.57, 0.7, BRK - 16], [0.47, 0.57, BRK - 9]];
  return (
    <>
      <Backing n={4} c={c} win={win} opacity={arrive(g, 4)} />
      <Stage n={4} c={c} win={win} opacity={arrive(g, 4)} dx={sh * Math.sin(g * 2.7)} dy={sh * 0.7 * Math.cos(g * 3.3)} filter={settle < 0.99 ? `blur(${5 * (1 - settle)}px)` : undefined}>
        <Water n={4} id="w4" g={g} amount={6 + 34 * rise} speed={5 + 6 * rise} mask="radial-gradient(ellipse 31% 14% at 44% 81%, #000 68%, transparent 100%)" filter={`brightness(${1 + 0.3 * strain})`} />
        <Glow x={0.44 * N.w} y={0.76 * N.h} r={N.w * (0.2 + 0.14 * strain)} a={0.12 + 0.34 * strain + 0.1 * strain * Math.sin(g * 0.9)} colour={FOAM_RGB} />
        <Glint g={g} period={mix(100, 34, strain)} a={0.22 + 0.2 * strain} mask="radial-gradient(ellipse 40% 36% at 50% 62%, #000 72%, transparent 100%)" />
        <svg width={N.w} height={N.h} viewBox={`0 0 ${N.w} ${N.h}`} style={{ position: "absolute", left: 0, top: 0 }}>
          {origins.flatMap(([fx, fy, at], k) => [0, 1, 2].map((j) => {
            const grow = ramp(g, at + j * 4, at + j * 4 + 16, easeOut), d = crack(k * 31 + j * 7, fx * N.w, fy * N.h, (j + rnd(k * 5 + j)) * 2.09, N.w * (0.045 + 0.05 * rnd(k + j * 3)));
            return grow <= 0 ? null : (
              <g key={`${k}-${j}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={d} pathLength={1} strokeDasharray={`${grow} 1`} stroke={`rgba(${FOAM_RGB},0.16)`} strokeWidth={6} />
                <path d={d} pathLength={1} strokeDasharray={`${grow} 1`} stroke="rgba(245,252,255,0.9)" strokeWidth={1.9} />
              </g>
            );
          }))}
        </svg>
        <Shade fx={0.47} fy={0.66} rx={50} ry={60} a={0.8} />
      </Stage>
    </>
  );
};

/** S05 — the bottle breaks: a hard cut on the heaviest beat, the room opens, glass and water fly, the picture shakes. */
export const Scene5: React.FC<G> = ({ g }) => {
  const s = S(5), win = winAt(g), end = until(5);
  if (g < s.from || g >= end) return null;
  const burst = ramp(g, BRK, BRK + 16, easeExpo), drift = ramp(g, BRK + 8, end), k = hit(g, BRK, 20);
  const c = cover(5, camMix(cam(2500, 0.42, 0.52), cam(1640 + 100 * drift, mix(0.47, 0.57, drift), 0.5), burst), win, 30);
  const O = [460, mid(win) + 10];
  return (
    <>
      <Backing n={5} c={c} win={win} />
      <Stage n={5} c={c} win={win} dx={26 * k * Math.sin(g * 2.9)} dy={18 * k * Math.cos(g * 3.7)} tilt={[0, mix(-4, 3, drift), 0]}>
        <Water n={5} id="w5" g={g} amount={13} speed={7} mask="linear-gradient(to bottom, transparent 34%, #000 46%, #000 100%)" mask2="linear-gradient(to right, transparent 26%, #000 40%)" />
        <Glow x={0.86 * nat(5).w} y={0.6 * nat(5).h} r={nat(5).w * 0.34} a={0.22 + 0.4 * k} colour={FOAM_RGB} />
      </Stage>
      <Over>
        <defs>
          <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="rgba(255,255,255,0.6)" /><stop offset="0.45" stopColor="rgba(150,215,255,0.3)" /><stop offset="1" stopColor="rgba(90,170,235,0.42)" /></linearGradient>
          <radialGradient id="burst"><stop offset="0" stopColor={`rgba(${FOAM_RGB},0.75)`} /><stop offset="0.5" stopColor={`rgba(${FOAM_RGB},0.25)`} /><stop offset="1" stopColor={`rgba(${FOAM_RGB},0)`} /></radialGradient>
        </defs>
        {Array.from({ length: 72 }, (_, i) => {      // water
          const tt = g - BRK - rnd(i + 40) * 4;
          if (tt <= 0 || tt > 40) return null;
          const a = -2.6 + rnd(i + 11) * 4.6, sp = 300 + 1000 * rnd(i + 13), d = sp * (1 - Math.exp(-tt / 12));
          return <circle key={`d${i}`} cx={O[0] + Math.cos(a) * d} cy={O[1] + Math.sin(a) * d * 0.8 + 0.26 * tt * tt} r={3 + 8 * rnd(i + 17)} fill={i % 3 ? `rgb(${FOAM_RGB})` : "#FFFFFF"} opacity={0.85 * Math.max(0, 1 - tt / 40)} />;
        })}
        {Array.from({ length: 22 }, (_, i) => {      // glass
          const tt = g - BRK - rnd(i + 9) * 3;
          if (tt <= 0 || tt > 46) return null;
          const a = rnd(i) * 6.283, sp = 360 + 900 * rnd(i + 3), d = sp * (1 - Math.exp(-tt / 11)), x = O[0] + Math.cos(a) * d, y = O[1] + Math.sin(a) * d * 0.82 + 0.2 * tt * tt;
          const sz = 44 + 120 * rnd(i + 5), rot = rnd(i + 1) * 360 + tt * (5 + 13 * rnd(i + 2)) * (i % 2 ? 1 : -1), j = (q: number) => 0.75 + 0.5 * rnd(i * 7 + q);
          const pts = [[-0.5 * j(1), -0.3 * j(2)], [0.4 * j(3), -0.5 * j(4)], [0.55 * j(5), 0.3 * j(6)], [-0.2 * j(7), 0.5 * j(8)]].slice(0, i % 2 ? 4 : 3).map(([px, py]) => `${(px * sz).toFixed(1)},${(py * sz).toFixed(1)}`).join(" ");
          return (
            <g key={`s${i}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`} opacity={Math.max(0, 1 - tt / 46)}>
              <polygon points={pts} fill="url(#glass)" stroke="rgba(246,252,255,0.95)" strokeWidth={3} strokeLinejoin="round" />
              <polygon points={`${(-0.3 * sz).toFixed(1)},${(-0.2 * sz).toFixed(1)} ${(0.1 * sz).toFixed(1)},${(-0.3 * sz).toFixed(1)} ${(-0.1 * sz).toFixed(1)},${(0.1 * sz).toFixed(1)}`} fill="rgba(255,255,255,0.55)" />
            </g>
          );
        })}
        <circle cx={O[0]} cy={O[1]} r={120 + 500 * ramp(g, BRK, BRK + 16, easeExpo)} fill="url(#burst)" opacity={hit(g, BRK, 18)} />
      </Over>
      <Flash g={g} at={BRK} len={11} colour="255,255,255" amount={0.95} />
    </>
  );
};

/** S06 — the open sea: a sudden pull out, the dark lifts into bright blue, the sea moves. */
export const Scene6: React.FC<G> = ({ g }) => {
  const s = S(6), N = nat(6), win = winAt(g), end = until(6);
  if (g < s.from || g >= end) return null;
  const out = ramp(g, s.from, s.from + 28, easeExpo), drift = ramp(g, s.from + 10, end), lift = ramp(g, s.from, s.from + 38, easeOut);
  const c = cover(6, camMix(cam(2700, 0.44, 0.4), cam(1625, mix(0.46, 0.55, drift), 0.5), out), win, 24);
  return (
    <>
      <Backing n={6} c={c} win={win} opacity={arrive(g, 6)} strength={mix(0.35, 0.8, lift)} />
      <Stage n={6} c={c} win={win} opacity={arrive(g, 6)} tilt={[0, mix(-3, 3, drift), 0]} filter={`brightness(${mix(0.5, 1, lift)}) saturate(${mix(0.55, 1.08, lift)})`}>
        <Water n={6} id="w6" g={g} amount={9} freq={[0.004, 0.02]} mask="linear-gradient(to bottom, transparent 61%, #000 69%, #000 100%)" mask2="linear-gradient(to right, #000 0%, #000 22%, transparent 30%, transparent 60%, #000 68%, #000 100%)" />
        <Glow x={0.87 * N.w} y={0.55 * N.h} r={N.w * 0.3} a={0.16 + 0.06 * Math.sin(g * 0.07)} colour={GOLD_RGB} />
      </Stage>
    </>
  );
};

/** S07 — arms wide: a crane up, gold light spreading from the sun, and the one word: 가능성. */
export const Scene7: React.FC<G> = ({ g }) => {
  const s = S(7), v = spoken(7), N = nat(7), win = winAt(g), end = until(7);
  if (g < s.from || g >= end) return null;
  const up = easeInOut(ramp(g, s.from - 4, s.to - 8)), can = v[1][0], k = hit(g, can, 34), gold = ramp(g, can - 8, can + 34, easeOut), leave = ramp(g, s.to, end, easeIn);
  const c = cover(7, camMix(cam(1780, 0.42, 0.7), cam(1640, 0.45, 0.46), up), win, 26);
  return (
    <>
      <Backing n={7} c={c} win={win} opacity={arrive(g, 7) * (1 - leave)} />
      <Stage n={7} c={c} win={win} opacity={arrive(g, 7) * (1 - 0.6 * leave)} tilt={[mix(9, 0, up), mix(-3, 2, up), 0]} scale={1 - 0.45 * leave} origin={[540, mid(win) + 60]}>
        <Water n={7} id="w7" g={g} amount={8} freq={[0.004, 0.02]} mask="linear-gradient(to bottom, transparent 71%, #000 79%, #000 100%)" mask2="linear-gradient(to right, transparent 54%, #000 62%)" />
        <div style={{ position: "absolute", inset: 0, mixBlendMode: "screen", opacity: gold, background: `radial-gradient(circle at 80% 63%, rgba(${GOLD_RGB},0.55) 0%, rgba(${GOLD_RGB},0.2) 34%, rgba(${GOLD_RGB},0) 68%)` }} />
        <Glow x={0.8 * N.w} y={0.63 * N.h} r={N.w * (0.22 + 0.3 * gold + 0.1 * k)} a={0.25 + 0.4 * gold} colour={GOLD_RGB} />
      </Stage>
      <Over>
        {Array.from({ length: 22 }, (_, i) => { const u = ((g - s.from) * (0.006 + 0.008 * rnd(i)) + rnd(i + 4)) % 1; return <circle key={i} cx={90 + rnd(i + 1) * 900} cy={win[1] - 40 - u * 720} r={3 + 7 * rnd(i + 2)} fill={i % 3 ? `rgb(${GOLD_RGB})` : "#FFFFFF"} opacity={0.75 * gold * Math.sin(Math.PI * u) * (1 - leave)} />; })}
      </Over>
      <Cap n={7} i={0} b={s.caps[0]} g={g} yc={capY(g) - 26} glow={0.35 * gold} />
    </>
  );
};

/** S08 — the horizon: out and out, the figure small and the world wide; the window takes the whole height, and the
 *  last question stands in the middle of the screen and stays. */
export const Scene8: React.FC<G> = ({ g }) => {
  const s = S(8), v = spoken(8), N = nat(8), win = winAt(g);
  if (g < s.from) return null;
  const inn = ramp(g, s.from, s.from + 18, easeExpo), far = ramp(g, s.from + 6, TL.totalFrames, easeOut), ask = ramp(g, ASK, ASK + 22, easeInOut), last = v[4][1];
  const c = cover(8, camMix(cam(3300, 0.51, 0.66), cam(mix(2750, 2290, far), 0.51, mix(0.6, 0.5, far)), inn), win, 8);
  const QY = 724, grow = 1 + 0.03 * ramp(g, ASK, TL.totalFrames);
  return (
    <>
      <Backing n={8} c={c} win={win} opacity={arrive(g, 8)} />
      <Stage n={8} c={c} win={win} opacity={arrive(g, 8)} filter={inn < 0.98 ? `blur(${4 * (1 - inn)}px)` : undefined}>
        <Glow x={0.51 * N.w} y={0.5 * N.h} r={N.w * (0.2 + 0.03 * Math.sin(g * 0.06))} a={(0.2 + 0.08 * Math.sin(g * 0.06)) * (1 - 0.7 * ask)} colour={GOLD_RGB} />
      </Stage>
      <div style={{ position: "absolute", left: TX - 560, top: QY - 380, width: 1120, height: 760, opacity: ask, background: `radial-gradient(ellipse at center, rgba(${BG_RGB},0.74) 0%, rgba(${BG_RGB},0.56) 40%, rgba(${BG_RGB},0) 72%)` }} />
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: `${TX}px ${QY}px`, transform: `scale(${grow})` }}>
        <Cap n={8} i={1} b={s.caps[1]} g={g} yc={QY} hold glow={0.3 + 0.25 * Math.sin((g - last) * 0.09) ** 2} />
      </div>
    </>
  );
};

