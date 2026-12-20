import React from "react";
import { S, TL, nat, spoken } from "./data";
import { Backing, Cam, Glow, Patch, Shade, Stage, Water, cam, cover, onScreen } from "./components/Stage";
import { Grains } from "./components/Grains";
import { Cap } from "./components/Type";
import { BG_RGB, CX, CY, GOLD_RGB, H, W, WIN, easeInOut, easeExpo, easeOut, hit, mix, ramp } from "./theme";

/** One scale of the zoom: a picture, the frames it is on screen, and how the camera moves over it. */
type Shot = {
  n: number; from: number; to: number; cam: (g: number) => Cam; free?: boolean;                 // free: the camera may look past the picture's edge
  blur?: (g: number) => number; bright?: (g: number) => number; tilt?: (g: number) => [number, number, number];
  inner?: (g: number) => React.ReactNode;                                                        // drawn on the picture, in its pixels
  over?: (g: number, c: Cam) => React.ReactNode;                                                 // drawn over it, in screen pixels
};
/** How one shot becomes the next. in: the camera flies into the picture — it grows, and the next scale opens in the
 *  middle of it. out: the reverse, a pull out. fade: a dissolve (a pull of focus). a / b: the point of the first and of
 *  the second picture that are the same place (fractions; null = the middle of the screen). k: how many times larger. */
type Cut = { at: number; len: number; kind: "in" | "out" | "fade"; k?: number; a?: [number, number] | null; b?: [number, number] | null };

const v3 = spoken(3), v4 = spoken(4), v6 = spoken(6), v12 = spoken(12);
const ONE = v3[3][0], AI = v3[4][0];                    // 딱 … / AI에게 …
const Z = S(11).zooms as number[];
const lerp = (g: number, a: number, b: number, e: (t: number) => number = easeInOut) => ramp(g, a, b, e);
const SAND = "linear-gradient(to bottom, transparent 55%, #000 68%)";
const CRYSTAL4 = "radial-gradient(ellipse 24% 20% at 52% 57%, #000 60%, transparent 100%)";
const CRYSTAL12 = "radial-gradient(ellipse 33% 25% at 50% 48%, #000 62%, transparent 100%)";

/** light crossing a surface once, between frames a and b (mask in % of the picture) */
const Sweep: React.FC<{ g: number; a: number; b: number; mask: string; strength?: number }> = ({ g, a, b, mask, strength = 0.6 }) => {
  if (g < a || g > b) return null;
  const x = mix(-20, 120, (g - a) / (b - a));
  return <div style={{ position: "absolute", inset: 0, mixBlendMode: "screen", background: `linear-gradient(108deg, rgba(255,236,190,0) ${x - 9}%, rgba(255,240,205,${strength}) ${x}%, rgba(255,236,190,0) ${x + 9}%)`, WebkitMaskImage: mask, maskImage: mask }} />;
};

/** how far the camera has flown through the grains by frame g: fast until `slow`, then braking to a crawl */
const flown = (g: number, from: number, slow: number, fast = 0.05, crawl = 0.006) => (Math.min(g, slow) - from) * fast + (g > slow ? (g - slow) * crawl + (fast - crawl) * 12 * (1 - Math.exp(-(g - slow) / 12)) : 0);

const SHOTS: Shot[] = [
  // 0 — the beach: the camera comes down from the horizon and flies at the sand (S1)
  {
    n: 1, from: 0, to: 98,
    cam: (g) => { const t = lerp(g, 0, 98, easeOut), f = 0.65 * lerp(g, 0, 46, easeExpo) + 0.35 * lerp(g, 0, 98, (x) => x); return cam(mix(1200, 1580, f), mix(0.5, 0.6, t), mix(0.38, 0.62, f)); },
    tilt: (g) => [mix(-5, 4, lerp(g, 0, 98, easeOut)), mix(-2, 2, lerp(g, 0, 98)), 0],
    inner: (g) => {
      const N = nat(1), f = 0.65 * lerp(g, 0, 46, easeExpo) + 0.35 * lerp(g, 0, 98, (x) => x);
      return (
        <>
          <Water n={1} id="sea1" g={g} amount={9} speed={6} freq={[0.004, 0.02]} mask="linear-gradient(to bottom, transparent 51%, #000 55%, #000 70%, transparent 76%)" mask2="linear-gradient(to right, #000 0%, #000 52%, transparent 66%)" />
          <Patch n={1} mask={SAND} transform={`scale(${1 + 0.2 * f})`} origin={[0.62, 1]} />
          <Glow x={0.63 * N.w} y={0.47 * N.h} r={N.w * 0.2} a={0.3 + 0.08 * Math.sin(g * 0.11)} colour="255,214,150" />
        </>
      );
    },
  },
  // 1 — the sand: down to the surface in half a second, then on between the grains; 딱 하나: the flight almost stops (S2, S3)
  {
    n: 2, from: 98, to: AI,
    cam: (g) => { const p = lerp(g, 100, 128, easeExpo), q = lerp(g, 128, AI); return cam(mix(1190, 1640, p) + 420 * q, mix(0.5, 0.44, q), mix(0.56, 0.74, p) + 0.04 * q); },
    blur: (g) => 9 * lerp(g, 146, 196) + 7 * hit(g, 100, 14),
    over: (g) => (
      <>
        <Grains ground travel={flown(g, 100, ONE - 8, 0.06)} lateral={0.9 * lerp(g, 162, ONE)} focus={1.0} spread={1.3} count={260} size={1.7} depth={3.6} centre={[CX, CY - 220]} opacity={lerp(g, 106, 132)} />
        <Glow x={CX} y={CY - 40} r={100 + 80 * lerp(g, ONE - 4, ONE + 20, easeOut)} a={0.55 * lerp(g, ONE - 4, ONE + 10)} colour={GOLD_RGB} />
        {g < ONE - 4 ? null : <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, opacity: lerp(g, ONE - 4, ONE + 6) }}><defs><radialGradient id="one" cx="38%" cy="34%" r="70%"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.5" stopColor="rgb(255,226,160)" /><stop offset="1" stopColor="rgb(226,160,70)" /></radialGradient></defs><ellipse cx={CX} cy={CY - 40} rx={15 + 9 * lerp(g, ONE, AI)} ry={12 + 7 * lerp(g, ONE, AI)} transform={`rotate(-20 ${CX} ${CY - 40})`} fill="url(#one)" /></svg>}
      </>
    ),
  },
  // 2 — whom we ask: for a moment, the cube on the sand (S3, 'AI에게 찾아오라고 시키고 있다')
  { n: 3, from: AI, to: 354, cam: (g) => cam(mix(1190, 1300, lerp(g, AI - 8, 360, easeOut)), 0.56, 0.6) },
  // 3 — the one grain: it comes into focus, and light crosses it (S4)
  {
    n: 4, from: 354, to: 432, free: true,
    cam: (g) => cam(mix(1190, 1400, lerp(g, 348, 432, easeOut)), 0.52, mix(0.64, 0.68, lerp(g, 348, 432))),
    blur: (g) => 11 * (1 - lerp(g, 360, 386)),
    inner: (g) => { const N = nat(4); return (<><Sweep g={g} a={v4[2][0] - 2} b={v4[2][0] + 22} mask={CRYSTAL4} /><Glow x={0.52 * N.w} y={0.6 * N.h} r={N.w * (0.2 + 0.1 * hit(g, v4[2][0], 30))} a={0.16 + 0.3 * hit(g, v4[2][0], 30)} colour={GOLD_RGB} /></>); },
  },
  // 4 — 몇 마디의 말로: everything stops; dim, out of focus sand and one line of type. Then the same sand comes back
  //     to light and the camera dives into it: all the possibilities, which close in on the middle (S5, S6)
  {
    n: 5, from: 432, to: 676,
    cam: (g) => { const q = lerp(g, 494, 676); return cam(mix(1260, 1300, lerp(g, 432, 494)) + 460 * q, 0.5, mix(0.5, 0.7, q)); },
    blur: (g) => mix(24, 4, lerp(g, 494, 532)) + 4 * lerp(g, 540, 600),
    bright: (g) => mix(0.3, 1, lerp(g, 494, 530)),
    over: (g) => {
      const s = S(5), narrow = lerp(g, v6[2][0] - 6, 670);
      return (
        <>
          <Grains travel={flown(g, 494, 640, 0.05, 0.012)} lateral={-0.5 * lerp(g, 494, 676)} focus={1.1} spread={mix(1.5, 0.36, narrow)} count={260} seed={40} size={1.6} depth={3.6} opacity={lerp(g, 500, 524)} />
          <Glow x={CX} y={CY - 30} r={120 + 200 * lerp(g, v6[3][0] - 4, v6[3][0] + 30, easeOut)} a={0.5 * lerp(g, v6[3][0] - 4, v6[3][0] + 16)} colour={GOLD_RGB} />
          {g >= s.to ? null : <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "495px 900px", transform: `scale(${mix(1.16, 1, lerp(g, s.from, s.from + 22, easeExpo)) + 0.03 * lerp(g, s.from, s.to, (x) => x)})` }}><Cap n={5} i={0} b={s.caps[0]} g={g} yc={900} glow={0.3} /></div>}
        </>
      );
    },
  },
  // 5 — context: the sand comes into focus (S7)
  {
    n: 2, from: 676, to: 732,
    cam: (g) => cam(mix(1330, 1400, lerp(g, 676, 732)), 0.4, 0.75),
    blur: (g) => mix(17, 1.2, lerp(g, 682, 724)),
    over: (g) => <Grains ground travel={0.6 + (g - 676) * 0.004} focus={1.0} spread={1.3} count={200} seed={80} size={1.6} haze={0.9 * (1 - lerp(g, 682, 724))} depth={2.4} centre={[CX, CY - 200]} opacity={lerp(g, 676, 690)} />,
  },
  // 6 — purpose, criteria: the field closes in; what is outside it goes soft and dark, the middle clears (S8)
  {
    n: 10, from: 732, to: 808,
    cam: (g) => cam(mix(1190, 1350, lerp(g, 726, 808)), 0.5, 0.52),
    inner: (g) => {
      const N = nat(10), t = lerp(g, 736, 806), R = mix(78, 34, t);
      return (
        <>
          <Patch n={10} filter="blur(9px)" mask={`radial-gradient(ellipse ${R}% ${R * 0.8}% at 50% 52%, transparent 62%, #000 100%)`} />
          <Patch n={10} filter={`contrast(${1 + 0.16 * t}) brightness(${1 + 0.06 * t})`} mask="radial-gradient(ellipse 26% 20% at 50% 52%, #000 40%, transparent 100%)" opacity={t} />
          <svg width={N.w} height={N.h} viewBox={`0 0 ${N.w} ${N.h}`} style={{ position: "absolute", left: 0, top: 0, mixBlendMode: "screen" }}>
            {[0, 1, 2].map((q) => { const u = lerp(g, 738 + q * 20, 782 + q * 20, easeOut), rx = N.w * mix(0.62, 0.09, u); return u <= 0 || u >= 1 ? null : <ellipse key={q} cx={0.5 * N.w} cy={0.52 * N.h} rx={rx} ry={rx * 0.36} fill="none" stroke={`rgba(${GOLD_RGB},${0.5 * Math.sin(Math.PI * u)})`} strokeWidth={10} />; })}
          </svg>
          <Glow x={0.5 * N.w} y={0.52 * N.h} r={N.w * (0.1 + 0.08 * t)} a={0.2 + 0.4 * t} colour={GOLD_RGB} />
          <Shade fx={0.5} fy={0.52} rx={mix(80, 46, t)} ry={mix(70, 40, t)} a={0.75 * t} />
        </>
      );
    },
  },
  // 7 — closer: a macro push in on the grain; the others drift out of the picture (S9)
  {
    n: 4, from: 808, to: 928, free: true,
    cam: (g) => cam(mix(1190, 1500, lerp(g, 800, 920)), 0.52, mix(0.64, 0.69, lerp(g, 800, 920))),
    blur: (g) => 5 * (1 - lerp(g, 812, 852)),
    inner: (g) => { const N = nat(4); return (<><Sweep g={g} a={858} b={894} mask={CRYSTAL4} strength={0.5} /><Glow x={0.52 * N.w} y={0.6 * N.h} r={N.w * 0.24} a={0.14 + 0.16 * lerp(g, 812, 910)} colour={GOLD_RGB} /></>); },
    over: (g) => <Grains travel={(g - 808) * 0.022} focus={0.8} spread={1.5} count={150} seed={120} size={1.6} depth={3.6} hole={mix(300, 420, lerp(g, 808, 914))} centre={[CX, CY - 150]} opacity={lerp(g, 812, 830) * (1 - lerp(g, 906, 922))} />,
  },
  // 8 — out: the question in the sand …
  { n: 6, from: 928, to: 958, cam: (g) => cam(mix(1480, 1230, lerp(g, 918, 962, (x) => x)), 0.5, mix(0.66, 0.56, lerp(g, 918, 962))) },
  // 9 — … and the one who asks it, on the beach (S10)
  { n: 9, from: 958, to: 986, cam: (g) => cam(mix(1440, 1200, lerp(g, 948, 986, easeOut)), 0.5, 0.5) },
  // 10–13 — and in again, in one breath: beach, sand, grain, crystal (S11)
  { n: 1, from: 986, to: Z[0], cam: (g) => cam(mix(1230, 1420, lerp(g, 980, Z[0] + 8, (x) => x)), 0.6, mix(0.52, 0.6, lerp(g, 980, Z[0] + 8))) },
  { n: 2, from: Z[0], to: Z[1], cam: (g) => cam(mix(1190, 1520, lerp(g, Z[0] - 10, Z[1] + 8, (x) => x)), 0.5, mix(0.58, 0.72, lerp(g, Z[0] - 10, Z[1] + 8))), over: (g) => <Grains ground travel={(g - Z[0]) * 0.07} focus={1.0} spread={1.3} count={220} seed={160} size={1.7} depth={3.6} centre={[CX, CY - 220]} opacity={lerp(g, Z[0] + 4, Z[0] + 16) * (1 - lerp(g, Z[1] - 4, Z[1] + 8))} /> },
  { n: 4, from: Z[1], to: Z[2], free: true, cam: (g) => cam(mix(1190, 1470, lerp(g, Z[1] - 10, Z[2] + 8, (x) => x)), 0.52, 0.64) },
  // 13 — the crystal fills the screen, eases back, turns slowly in its own light; then it rises to make room for the name (S11, S12)
  {
    n: 12, from: Z[2], to: TL.totalFrames, free: true,
    cam: (g) => { const s = S(12), up = lerp(g, s.caps[1].from - 14, s.caps[1].from + 26), w = mix(mix(1190, 1760, lerp(g, Z[2] - 10, s.from - 2)), 1330, lerp(g, s.from - 2, s.from + 44)); return cam(w, 0.5, 0.5 + 0.14 * up); },
    tilt: (g) => { const s = S(12), q = lerp(g, s.from - 10, s.from + 30); return [0, 8 * q * Math.sin((g - s.from) * 0.036), 1.6 * q * Math.sin((g - s.from) * 0.027)]; },
    bright: (g) => 1 - 0.12 * lerp(g, S(12).caps[1].from, S(12).caps[1].from + 30),
    inner: (g) => { const N = nat(12), s = S(12); return (<><Sweep g={(g - s.from + 400) % 110} a={0} b={44} mask={CRYSTAL12} strength={0.42} /><Glow x={0.5 * N.w} y={0.5 * N.h} r={N.w * (0.34 + 0.05 * Math.sin(g * 0.07))} a={0.2 + 0.07 * Math.sin(g * 0.07) + 0.22 * hit(g, v12[2][0], 40)} colour={GOLD_RGB} /></>); },
    over: (g) => {
      const s = S(12), ask = lerp(g, s.caps[1].from - 6, s.caps[1].from + 20), name = v12[2][0];
      return (
        <>
          <Grains travel={(g - s.from) * 0.004} focus={2.2} spread={1.6} count={46} seed={200} depth={4} size={0.8} opacity={0.7 * lerp(g, s.from, s.from + 30)} hole={260} centre={[CX, 710]} />
          <div style={{ position: "absolute", left: 0, top: 810, width: W, height: 720, opacity: ask, background: `linear-gradient(to bottom, rgba(${BG_RGB},0) 0%, rgba(${BG_RGB},0.62) 26%, rgba(${BG_RGB},0.7) 72%, rgba(${BG_RGB},0) 100%)` }} />
          {g < s.caps[1].from ? <Cap n={12} i={0} b={s.caps[0]} g={g} yc={1372} /> : null}
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "495px 1140px", transform: `scale(${1 + 0.05 * hit(g, name + 2, 16) + 0.02 * lerp(g, name, TL.totalFrames, (x) => x)})` }}>
            <Cap n={12} i={1} b={s.caps[1]} g={g} yc={1096} glow={0.45 + 0.2 * Math.sin((g - name) * 0.09) ** 2} />
          </div>
        </>
      );
    },
  },
];

const CUTS: Cut[] = [
  { at: 98, len: 22, kind: "in", k: 3, a: [0.62, 0.86], b: [0.5, 0.62] },          // beach → sand
  { at: AI - 2, len: 22, kind: "in", k: 2.6, a: null, b: [0.57, 0.62] },           // the one grain → whom we ask
  { at: 354, len: 20, kind: "in", k: 3, a: [0.5, 0.86], b: [0.52, 0.6] },          // the sand at its foot → the grain
  { at: 432, len: 8, kind: "fade" },                                               // stop
  { at: 676, len: 18, kind: "fade" },                                              // a pull of focus
  { at: 732, len: 18, kind: "in", k: 2.4, a: null, b: [0.5, 0.52] },
  { at: 808, len: 20, kind: "in", k: 3, a: [0.5, 0.52], b: [0.52, 0.6] },          // the middle of the rings → the grain
  { at: 928, len: 20, kind: "out", k: 3, a: [0.52, 0.6], b: [0.53, 0.8] },         // the grain → the dot of the question mark
  { at: 958, len: 22, kind: "out", k: 3, a: [0.5, 0.6], b: [0.8, 0.9] },           // the question → the sand beside the one who asks
  { at: 986, len: 14, kind: "fade" },                                              // sunset to sunset
  { at: Z[0], len: 24, kind: "in", k: 3, a: [0.62, 0.86], b: [0.5, 0.62] },
  { at: Z[1], len: 24, kind: "in", k: 3, a: null, b: [0.52, 0.6] },
  { at: Z[2], len: 24, kind: "in", k: 2.6, a: [0.52, 0.6], b: [0.5, 0.5] },
];

const camOf = (i: number, g: number) => (SHOTS[i].free ? SHOTS[i].cam(g) : cover(SHOTS[i].n, SHOTS[i].cam(g), WIN, 24));
const at = (i: number, g: number, f?: [number, number] | null): [number, number] => (f ? onScreen(SHOTS[i].n, camOf(i, g), WIN, f[0], f[1]) : [CX, CY]);

/** every shot of the film, each at the scale the zoom has reached */
export const Shots: React.FC<{ g: number }> = ({ g }) => (
  <>
    {SHOTS.map((sh, i) => {
      const enter = i > 0 ? CUTS[i - 1] : null, exit = i < SHOTS.length - 1 ? CUTS[i] : null;
      const PRE = 6;      // before a pull out, the picture that leaves gets its soft edge while it still fills the screen
      const start = enter ? enter.at - enter.len / 2 - (enter.kind === "out" ? PRE : 0) : sh.from, end = exit ? exit.at + exit.len / 2 : sh.to;
      if (g < start || g >= end) return null;
      const c = camOf(i, g);
      let scale = 1, opacity = 1, blur = sh.blur?.(g) ?? 0, tx = 0, ty = 0, soft = 0, z = i * 2, origin: [number, number] = [CX, CY];
      if (enter && g < enter.at + enter.len / 2) {
        const p = ramp(g, enter.at - enter.len / 2, enter.at + enter.len / 2, easeInOut), k = enter.k ?? 1;
        if (enter.kind === "fade") opacity *= p;
        else {
          const PA = at(i - 1, g, enter.a), PB = at(i, g, enter.b);
          origin = PB; tx = (PA[0] - PB[0]) * (1 - p); ty = (PA[1] - PB[1]) * (1 - p); blur += 11 * Math.sin(Math.PI * p);
          if (enter.kind === "in") { scale *= Math.pow(k, p - 1); opacity *= ramp(p, 0.04, 0.4); soft = Math.max(0.001, 1 - ramp(p, 0.62, 1)); }
          else { scale *= Math.pow(k, 1 - p); blur += 9 * (1 - ramp(p, 0, 0.5)); }
        }
      }
      if (exit && g >= exit.at - exit.len / 2 - (exit.kind === "out" ? PRE : 0)) {
        const p = ramp(g, exit.at - exit.len / 2, exit.at + exit.len / 2, easeInOut), k = exit.k ?? 1;
        if (exit.kind !== "fade") {
          const PA = at(i, g, exit.a), PB = at(i + 1, g, exit.b);
          origin = PA; blur += 11 * Math.sin(Math.PI * p);
          if (exit.kind === "in") { scale *= Math.pow(k, p); opacity *= 1 - ramp(p, 0.86, 1); }
          else { scale *= Math.pow(k, -p); tx = (PB[0] - PA[0]) * p; ty = (PB[1] - PA[1]) * p; opacity *= 1 - ramp(p, 0.6, 0.96); soft = Math.max(0.001, 0.7 * ramp(g, exit.at - exit.len / 2 - PRE, exit.at - exit.len / 2) + 0.3 * ramp(p, 0, 0.25)); z = i * 2 + 3; }
        }
      }
      const moving = Math.abs(Math.log(scale)) > 0.02, b = sh.bright?.(g) ?? 1;
      const filter = [blur > 0.15 ? `blur(${blur.toFixed(2)}px)` : "", b !== 1 ? `brightness(${b.toFixed(3)})` : ""].join(" ").trim() || undefined;
      return (
        <div key={i} style={{ position: "absolute", left: 0, top: 0, width: W, height: H, zIndex: z }}>
          <Backing n={sh.n} c={c} win={WIN} opacity={moving ? 0 : opacity * b} strength={0.7} />
          <Stage n={sh.n} c={c} win={WIN} opacity={opacity} dx={tx} dy={ty} scale={scale} origin={origin} soft={soft} filter={filter} tilt={sh.tilt?.(g)}>
            {sh.inner?.(g)}
          </Stage>
          {sh.over && !moving ? <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity }}>{sh.over(g, c)}</div> : sh.over ? <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity: opacity * (exit && g >= exit.at - exit.len / 2 ? 1 - ramp(g, exit.at - exit.len / 2, exit.at) : 1) }}>{sh.over(g, c)}</div> : null}
        </div>
      );
    })}
  </>
);

