import React from "react";
import { BLUE, INK, WHITE } from "../config/designTokens";

/** The two characters of the storyboard, rebuilt as vector rigs: small head, big round body, thick round limbs,
 *  one bold black outline, flat colour.  Every joint is driven per frame, the face has expressions — so the
 *  characters can act what the line says instead of wearing the one face a drawing was given.
 *
 *  Local space: the origin is the ground under the hips, x = forward (the way the figure faces), y = down
 *  (up is negative), about 1000 units tall. `face` −1 mirrors the whole figure. */
export type Expr = "calm" | "stern" | "focus" | "smile" | "happy" | "worried" | "lost" | "strain" | "shock" | "sad";
export type Pose = {
  x: number; y: number; s?: number; face?: 1 | -1; who: "senior" | "junior";
  facing?: number;                 // a turn as a number: 1 faces forward, −1 the other way, in between the figure is seen edge-on
  t?: number;                      // a clock (frames): the figure breathes on it
  sx?: number;                     // extra horizontal squash of the whole figure (a quick turn)
  hip?: number;                    // height of the hips above the ground (standing 400)
  dy?: number;                     // lift of the whole body (jump, bob)
  lean?: number;                   // torso, degrees forward
  torso?: [number, number];        // squash & stretch of the torso: [width, length] factors
  head?: { tilt?: number; dx?: number; dy?: number; turn?: number };
  handF?: [number, number]; handB?: [number, number];     // hand targets (front arm / back arm)
  bendF?: number; bendB?: number;                           // elbow side, 1 or −1 (in between: the arm swings through)
  footF?: [number, number]; footB?: [number, number];     // feet (default: standing)
  legs?: boolean;                  // false: seated behind something — no legs drawn
  expr?: Expr; look?: [number, number]; blink?: boolean; sweat?: number;   // sweat: 0–1 animation phase of a drop
  open?: boolean;                  // open hand (fingers spread) on the front arm
  opacity?: number;
};

const O = 13;                                             // outline
const cap = { strokeLinecap: "round", strokeLinejoin: "round", fill: "none" } as const;
const rot = (x: number, y: number, deg: number): [number, number] => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };

/** two-bone reach: the joint between a and b (lengths l1, l2), bending to side `bend` */
const reach = (ax: number, ay: number, bx: number, by: number, l1: number, l2: number, bend: number) => {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
  const max = l1 + l2 - 2;
  if (d > max) { bx = ax + (dx / d) * max; by = ay + (dy / d) * max; dx = bx - ax; dy = by - ay; d = max; }
  d = Math.max(d, Math.abs(l1 - l2) + 2);
  const a = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), base = Math.atan2(dy, dx);
  return { jx: ax + Math.cos(base + bend * a) * l1, jy: ay + Math.sin(base + bend * a) * l1, ex: bx, ey: by };
};

/** a limb: a thick round line with the outline around it (`rim`: a thin white edge, where black lies on black) */
const Tube: React.FC<{ d: string; w: number; fill: string; rim?: boolean; flat?: boolean }> = ({ d, w, fill, rim, flat }) => (
  <>
    <path d={d} stroke={rim ? WHITE : INK} strokeWidth={rim ? w + 12 : w + 2 * O} {...cap} strokeLinecap={flat ? "butt" : "round"} />
    <path d={d} stroke={fill} strokeWidth={w} {...cap} strokeLinecap={flat ? "butt" : "round"} />
  </>
);

const Hand: React.FC<{ x: number; y: number; ang: number; open?: boolean }> = ({ x, y, ang, open }) => (
  <g transform={`translate(${x} ${y}) rotate(${ang})`}>
    <ellipse cx={22} cy={0} rx={open ? 58 : 50} ry={open ? 50 : 46} fill={WHITE} stroke={INK} strokeWidth={O} />
    {open ? [-18, 0, 18].map((k) => <line key={k} x1={44} y1={k} x2={68} y2={k * 1.25} stroke={INK} strokeWidth={8} strokeLinecap="round" />) : <path d="M 30 -14 Q 46 0 30 14" stroke={INK} strokeWidth={8} {...cap} />}
  </g>
);

const Mouth: React.FC<{ e: Expr; x: number; y: number }> = ({ e, x, y }) => {
  const s = { stroke: INK, strokeWidth: 9, ...cap };
  switch (e) {
    case "smile": return <path d={`M ${x - 20} ${y - 4} Q ${x} ${y + 16} ${x + 22} ${y - 6}`} {...s} />;
    case "happy": return <path d={`M ${x - 24} ${y - 8} Q ${x} ${y + 34} ${x + 26} ${y - 10} Z`} fill={INK} stroke={INK} strokeWidth={8} strokeLinejoin="round" />;
    case "stern": return <path d={`M ${x - 20} ${y + 4} L ${x + 20} ${y}`} {...s} />;
    case "focus": return <path d={`M ${x - 14} ${y + 2} Q ${x} ${y - 4} ${x + 16} ${y}`} {...s} />;
    case "worried": return <path d={`M ${x - 20} ${y + 8} Q ${x - 6} ${y - 8} ${x + 4} ${y + 4} Q ${x + 12} ${y + 12} ${x + 22} ${y + 2}`} {...s} />;
    case "sad": return <path d={`M ${x - 20} ${y + 10} Q ${x} ${y - 10} ${x + 22} ${y + 8}`} {...s} />;
    case "lost": return <ellipse cx={x + 2} cy={y + 2} rx={10} ry={12} fill={INK} />;
    case "shock": return <ellipse cx={x + 2} cy={y + 6} rx={17} ry={22} fill={INK} />;
    case "strain": return (
      <g>
        <rect x={x - 26} y={y - 11} width={54} height={26} rx={10} fill={WHITE} stroke={INK} strokeWidth={8} />
        <line x1={x - 8} y1={y - 9} x2={x - 8} y2={y + 13} stroke={INK} strokeWidth={5} /><line x1={x + 10} y1={y - 9} x2={x + 10} y2={y + 13} stroke={INK} strokeWidth={5} />
      </g>
    );
    default: return <path d={`M ${x - 16} ${y} Q ${x} ${y + 6} ${x + 18} ${y - 2}`} {...s} />;
  }
};
/** eyebrows: [inner end lift, outer end lift] per expression (positive = up) */
const BROW: Record<Expr, [number, number] | null> = { calm: null, smile: null, happy: [4, 6], focus: [-3, 2], stern: [-10, 4], worried: [12, -6], lost: [14, 0], sad: [12, -8], strain: [-14, 8], shock: [14, 14] };

const SeniorHead: React.FC<{ e: Expr; look: [number, number]; blink?: boolean }> = ({ e, look, blink }) => {
  const b = BROW[e], lx = look[0] * 9, ly = look[1] * 7;
  return (
    <g>
      {/* hair: the mass behind and on top, with the curl of the storyboard */}
      <circle cx={-10} cy={-104} r={92} fill={INK} />
      <circle cx={30} cy={-178} r={50} fill={INK} />
      <path d="M 12 -196 Q 34 -216 54 -194" stroke={WHITE} strokeWidth={8} {...cap} />
      {/* face */}
      <path d="M -48 -150 Q 30 -196 92 -150 Q 112 -96 96 -40 Q 70 6 10 2 Q -40 -4 -56 -60 Z" fill={WHITE} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      <path d="M -64 -150 Q -20 -186 40 -172 Q 0 -150 -30 -112 Q -50 -96 -62 -70 Z" fill={INK} />
      <circle cx={-52} cy={-70} r={24} fill={WHITE} stroke={INK} strokeWidth={O} />
      {/* glasses */}
      <line x1={-30} y1={-104} x2={-6} y2={-100} stroke={INK} strokeWidth={11} strokeLinecap="round" />
      <circle cx={26} cy={-96} r={35} fill={WHITE} stroke={INK} strokeWidth={13} />
      <circle cx={92} cy={-100} r={30} fill={WHITE} stroke={INK} strokeWidth={13} />
      <line x1={59} y1={-99} x2={64} y2={-99} stroke={INK} strokeWidth={11} strokeLinecap="round" />
      {blink ? <><line x1={12} y1={-94} x2={40} y2={-94} stroke={INK} strokeWidth={8} strokeLinecap="round" /><line x1={80} y1={-98} x2={104} y2={-98} stroke={INK} strokeWidth={8} strokeLinecap="round" /></> : <><circle cx={28 + lx} cy={-95 + ly} r={e === "shock" ? 7 : 10} fill={INK} /><circle cx={93 + lx} cy={-99 + ly} r={e === "shock" ? 6 : 9} fill={INK} /></>}
      {b ? <><line x1={2} y1={-146 - b[1]} x2={46} y2={-146 - b[0]} stroke={INK} strokeWidth={10} strokeLinecap="round" /><line x1={74} y1={-146 - b[0]} x2={112} y2={-146 - b[1]} stroke={INK} strokeWidth={10} strokeLinecap="round" /></> : null}
      <path d="M 66 -62 Q 78 -54 68 -46" stroke={INK} strokeWidth={8} {...cap} />
      <Mouth e={e} x={50} y={-24} />
    </g>
  );
};

const JuniorHead: React.FC<{ e: Expr; look: [number, number]; blink?: boolean }> = ({ e, look, blink }) => {
  const b = BROW[e], lx = look[0] * 8, ly = look[1] * 6, wide = e === "shock" || e === "lost";
  return (
    <g>
      {/* hair: a bob behind the face */}
      <path d="M -96 -150 Q -120 -60 -86 0 Q -70 26 -40 14 Q -30 -40 -20 -120 Z" fill={INK} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      <circle cx={-78} cy={6} r={26} fill={INK} />
      {/* face */}
      <path d="M -40 -150 Q 30 -180 88 -140 Q 108 -90 92 -40 Q 66 4 12 2 Q -30 -2 -44 -50 Z" fill={WHITE} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      <path d="M -56 -150 Q -28 -160 -14 -150 Q -30 -100 -40 -52 Q -52 -70 -58 -100 Z" fill={INK} />
      {/* cap: white crown, black brim */}
      <path d="M -104 -128 Q -100 -246 6 -250 Q 100 -246 112 -150 Q 20 -176 -104 -128 Z" fill={WHITE} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      <path d="M 18 -166 Q 110 -190 196 -150 Q 214 -134 190 -128 Q 110 -140 34 -128 Z" fill={INK} stroke={INK} strokeWidth={O} strokeLinejoin="round" />
      {/* eyes */}
      {blink ? <><line x1={22} y1={-86} x2={44} y2={-86} stroke={INK} strokeWidth={8} strokeLinecap="round" /><line x1={70} y1={-88} x2={90} y2={-88} stroke={INK} strokeWidth={8} strokeLinecap="round" /></> : <><ellipse cx={34 + lx} cy={-88 + ly} rx={wide ? 9 : 9} ry={wide ? 10 : 15} fill={INK} /><ellipse cx={80 + lx} cy={-90 + ly} rx={wide ? 8 : 8} ry={wide ? 9 : 14} fill={INK} /></>}
      {b ? <><line x1={16} y1={-118 - b[1]} x2={46} y2={-118 - b[0]} stroke={INK} strokeWidth={9} strokeLinecap="round" /><line x1={68} y1={-120 - b[0]} x2={96} y2={-120 - b[1]} stroke={INK} strokeWidth={9} strokeLinecap="round" /></> : null}
      <Mouth e={e} x={56} y={-38} />
    </g>
  );
};

export const Figure: React.FC<Pose> = (p) => {
  const { x, y, s = 1, face = 1, sx = 1, who, hip = 400, dy = 0, lean = 0, bendF = 1, bendB = 1, legs = true, expr = "calm", look = [0, 0], blink, sweat, open, opacity = 1 } = p;
  if (opacity <= 0.003) return null;
  const senior = who === "senior";
  const br = p.t === undefined ? 0 : Math.sin(p.t * 0.105 + (senior ? 0 : 1.9));                 // breathing: the chest widens, the head follows a moment later
  const brH = p.t === undefined ? 0 : Math.sin(p.t * 0.105 + (senior ? 0 : 1.9) - 0.9);
  const torso: [number, number] = [(p.torso?.[0] ?? 1) * (1 + 0.012 * br), (p.torso?.[1] ?? 1) * (1 + 0.008 * br)];
  const head = { ...(p.head ?? {}), dy: (p.head?.dy ?? 0) - 2.5 * brH };
  const turn = p.facing === undefined ? face * sx : (p.facing < 0 ? -1 : 1) * (0.42 + 0.58 * Math.abs(p.facing));   // a turn: narrows, swaps sides at its narrowest, widens again
  const TL = 330 * torso[1], TW = (senior ? 372 : 352) * torso[0];               // torso length (hip → neck) and width
  const H: [number, number] = [0, -hip - dy];
  const up = (ux: number, uy: number): [number, number] => { const [rx, ry] = rot(ux, uy, lean); return [H[0] + rx, H[1] + ry]; };   // a point of the torso
  const neck = up(8, -TL), sF = up(70, -TL + 78), sB = up(-86, -TL + 72);
  const hc = up(12 + (head.dx ?? 0), -TL - 6 + (head.dy ?? 0));
  // arms
  const AU = 168, AF = 168, AW = senior ? 92 : 90;
  const restF: [number, number] = [sF[0] + 40, sF[1] + 324], restB: [number, number] = [sB[0] - 24, sB[1] + 324];
  const hf = p.handF ?? restF, hb = p.handB ?? restB;
  const aF = reach(sF[0], sF[1], hf[0], hf[1] - (p.handF ? dy : 0), AU, AF, bendF), aB = reach(sB[0], sB[1], hb[0], hb[1] - (p.handB ? dy : 0), AU, AF, bendB);
  const arm = (a: typeof aF, sh: [number, number]) => `M ${sh[0]} ${sh[1]} Q ${1.35 * a.jx - 0.175 * (sh[0] + a.ex)} ${1.35 * a.jy - 0.175 * (sh[1] + a.ey)} ${a.ex} ${a.ey}`;
  const hang = (a: typeof aF) => (Math.atan2(a.ey - a.jy, a.ex - a.jx) * 180) / Math.PI;
  // legs
  const LU = 186, LL = 186, LW = senior ? 118 : 104;
  const hF: [number, number] = [H[0] + 44, H[1] + 4], hB: [number, number] = [H[0] - 52, H[1] + 4];
  const fF = p.footF ?? [50, 0], fB = p.footB ?? [-58, 0];
  const lF = reach(hF[0], hF[1], fF[0], fF[1] - 30, LU, LL, -1), lB = reach(hB[0], hB[1], fB[0], fB[1] - 30, LU, LL, -1);
  const leg = (l: typeof lF, h: [number, number]) => `M ${h[0]} ${h[1]} L ${l.jx} ${l.jy} L ${l.ex} ${l.ey}`;
  const shoe = (l: typeof lF, key: string) => {
    const lift = Math.min(40, Math.max(0, -(l.ey + 34)) * 0.35);                                 // a lifted foot points down a little
    return <g key={key} transform={`translate(${l.ex} ${l.ey}) rotate(${lift})`}><path d="M -46 -8 Q -50 34 -10 34 H 78 Q 104 34 96 8 Q 78 -22 30 -22 H -20 Q -44 -22 -46 -8 Z" fill={senior ? INK : WHITE} stroke={INK} strokeWidth={O} strokeLinejoin="round" /></g>;
  };
  const body = senior ? INK : BLUE, pants = senior ? WHITE : INK;
  const tA = up(0, -TW / 2 + 34), tB = up(4, Math.min(-TW / 2 + 30, -TL + TW / 2 - 46));
  const headDeg = lean * 0.45 + (head.tilt ?? 0);
  return (
    <svg width={10} height={10} style={{ position: "absolute", left: x, top: y, overflow: "visible", opacity }}>
      <g transform={`scale(${s * turn} ${s})`}>
        {/* back arm */}
        <Tube d={arm(aB, sB)} w={AW} fill={body} rim={senior} />
        <Hand x={aB.ex} y={aB.ey} ang={hang(aB)} />
        {legs ? (
          <>
            <Tube d={leg(lB, hB)} w={LW} fill={pants} flat />
            {shoe(lB, "sb")}
            {senior ? <ellipse cx={H[0] - 4} cy={H[1] + 6} rx={150} ry={86} fill={INK} /> : null}
            <Tube d={leg(lF, hF)} w={LW} fill={pants} rim={!senior} flat />
            {senior ? <ellipse cx={H[0] - 4} cy={H[1] + 6} rx={150 - O} ry={86 - O} fill={WHITE} /> : <ellipse cx={H[0] - 4} cy={H[1] + 6} rx={140} ry={80} fill={INK} />}
            {senior ? <path d={leg(lF, hF)} stroke={WHITE} strokeWidth={LW} {...cap} strokeLinecap="butt" /> : null}
            {shoe(lF, "sf")}
          </>
        ) : null}
        {/* hood */}
        {!senior ? <g transform={`translate(${neck[0]} ${neck[1]}) rotate(${lean})`}><path d="M -150 40 Q -176 -70 -70 -96 Q 10 -100 40 -30 Q -40 20 -150 40 Z" fill={BLUE} stroke={INK} strokeWidth={O} strokeLinejoin="round" /></g> : null}
        {/* torso: one big round body */}
        {senior ? <path d={`M ${tA[0]} ${tA[1]} L ${tB[0]} ${tB[1]}`} stroke={INK} strokeWidth={TW} {...cap} /> : <Tube d={`M ${tA[0]} ${tA[1]} L ${tB[0]} ${tB[1]}`} w={TW - 2 * O} fill={BLUE} />}
        {/* neck and collar */}
        <g transform={`translate(${neck[0]} ${neck[1]}) rotate(${lean})`}>
          {senior ? <path d="M -46 -30 L 0 44 L 58 -22 Z" fill={WHITE} stroke={INK} strokeWidth={10} strokeLinejoin="round" /> : (
            <>
              <path d="M -84 30 Q -6 96 92 22" stroke={INK} strokeWidth={32} {...cap} /><path d="M -84 30 Q -6 96 92 22" stroke={WHITE} strokeWidth={10} {...cap} />
              <circle cx={-90} cy={44} r={42} fill={WHITE} stroke={INK} strokeWidth={O} /><circle cx={-90} cy={44} r={14} fill={BLUE} />
              <circle cx={98} cy={32} r={38} fill={WHITE} stroke={INK} strokeWidth={O} /><circle cx={98} cy={32} r={12} fill={BLUE} />
            </>
          )}
        </g>
        {/* head */}
        <g transform={`translate(${hc[0]} ${hc[1]}) rotate(${headDeg}) scale(${((head.turn ?? 1) < 0 ? -1 : 1) * (0.42 + 0.58 * Math.abs(head.turn ?? 1))} 1)`}>
          {senior ? <SeniorHead e={expr} look={look} blink={blink} /> : <JuniorHead e={expr} look={look} blink={blink} />}
          {sweat !== undefined && sweat > 0 && sweat < 1 ? <path d="M 0 -20 Q 16 6 0 16 Q -16 6 0 -20 Z" transform={`translate(${-96 - sweat * 30} ${-150 + sweat * 110}) scale(${1.2 - sweat * 0.3})`} fill={senior || true ? BLUE : WHITE} stroke={INK} strokeWidth={7} strokeLinejoin="round" opacity={sweat > 0.8 ? (1 - sweat) * 5 : 1} /> : null}
        </g>
        {/* front arm */}
        <Tube d={arm(aF, sF)} w={AW} fill={body} rim={senior} />
        <Hand x={aF.ex} y={aF.ey} ang={hang(aF)} open={open} />
      </g>
    </svg>
  );
};

/** a walk cycle: phase in turns (1 = two steps). Returns the pose pieces for `Figure`. stride in units. */
export const walk = (phase: number, stride = 150, liftH = 70): Pick<Pose, "footF" | "footB" | "handF" | "handB" | "dy" | "lean"> => {
  const a = phase * Math.PI * 2;
  const foot = (ph: number): [number, number] => [Math.cos(ph) * stride, -Math.max(0, Math.sin(ph)) * liftH];   // on the ground while it travels back, lifted while it comes forward
  const sw = Math.sin(a) * 120;
  return { footF: [foot(a)[0] + 10, foot(a)[1]], footB: [foot(a + Math.PI)[0] - 20, foot(a + Math.PI)[1]], handF: [60 - sw, -360], handB: [-70 + sw, -360], dy: Math.abs(Math.sin(a)) * 16 - 8, lean: 4 };
};

/** eyes close for three frames now and then (seed shifts the rhythm) */
export const blinks = (f: number, seed = 0) => (f + seed * 23) % 78 < 3;
/** a drop of sweat that forms and runs down, again and again: phase for `sweat` (0 = none) */
export const sweating = (f: number, from: number, period = 26) => (f < from ? 0 : (((f - from) % period) + 1) / period);

/* ───────────────────────── acting ─────────────────────────
 * A performance is written as key poses on frames. Between them every joint settles on a critically damped curve
 * (the Cinetic kit's `settle`: starts from rest, long soft tail, no dead stop) — or, with `z` below 1, on a spring that
 * overshoots a little. Eyes lead (they get there first), the head trails the body: overlapping action for free. */
export type Key = Partial<Omit<Pose, "who" | "handF" | "handB" | "face" | "sx">> & { at: number; hl?: number; z?: number; handF?: [number, number] | "rest"; handB?: [number, number] | "rest" };
/** 0 → 1 from t = 0: half-way after `hl` frames; z 1 = no overshoot, z 0.6 = about 10 % overshoot */
export const step = (t: number, hl = 5, z = 1) => {
  if (t <= 0) return 0;
  if (z >= 1) { const q = (t * 1.6783) / Math.max(0.001, hl); return 1 - (1 + q) * Math.exp(-q); }
  const w = 1.45 / Math.max(0.001, hl), wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + ((z * w) / wd) * Math.sin(wd * t));
};
/** a smooth push that comes and goes: 0 → 1 (at `at + up`) → 0, starts without a jerk and dies away softly */
export const swell = (f: number, at: number, up = 3) => { const t = (f - at) / up; return t <= 0 ? 0 : t * t * Math.exp(2 * (1 - t)); };
const REST = { x: 0, y: 0, s: 1, hip: 400, dy: 0, lean: 0, facing: 1, tw: 1, tl: 1, tilt: 0, hdx: 0, hdy: 0, hturn: 1, ffx: 50, ffy: 0, fbx: -58, fby: 0, lx: 0, ly: 0, bF: 1, bB: 1 };
type Ch = keyof typeof REST | "hfx" | "hfy" | "hbx" | "hby";
const SLOW: Partial<Record<Ch, number>> = { tilt: 1.35, hdx: 1.35, hdy: 1.35, lx: 0.55, ly: 0.55, hturn: 0.7, bF: 0.6, bB: 0.6 };
const flat = (k: Key, hip: number): Partial<Record<Ch, number>> => {
  const o: Partial<Record<Ch, number>> = {};
  const put = (c: Ch, v: number | undefined) => { if (v !== undefined) o[c] = v; };
  put("x", k.x); put("y", k.y); put("s", k.s); put("hip", k.hip); put("dy", k.dy); put("lean", k.lean); put("facing", k.facing);
  put("tw", k.torso?.[0]); put("tl", k.torso?.[1]); put("tilt", k.head?.tilt); put("hdx", k.head?.dx); put("hdy", k.head?.dy); put("hturn", k.head?.turn);
  put("ffx", k.footF?.[0]); put("ffy", k.footF?.[1]); put("fbx", k.footB?.[0]); put("fby", k.footB?.[1]); put("lx", k.look?.[0]); put("ly", k.look?.[1]); put("bF", k.bendF); put("bB", k.bendB);
  if (k.handF) { const h = k.handF === "rest" ? [110, -hip + 72] : k.handF; o.hfx = h[0]; o.hfy = h[1]; }
  if (k.handB) { const h = k.handB === "rest" ? [-110, -hip + 66] : k.handB; o.hbx = h[0]; o.hby = h[1]; }
  return o;
};
export const act = (f: number, who: Pose["who"], keys: Key[]): Pose => {
  const v: Record<string, number> = { ...REST, hfx: 110, hfy: -328, hbx: -110, hby: -334 };
  const last: Record<string, number> = {};
  let hip = keys[0].hip ?? 400;
  const out: Pose = { who, x: 0, y: 0 };
  keys.forEach((k, i) => {
    if (k.hip !== undefined) hip = k.hip;
    const ch = flat(k, hip);
    (Object.keys(ch) as Ch[]).forEach((c) => {
      const to = ch[c] as number;
      if (i === 0) { v[c] = to; last[c] = to; return; }
      const from = last[c] ?? v[c];
      if (i > 0 && last[c] === undefined) last[c] = v[c];
      v[c] += (to - from) * step(f - k.at, (k.hl ?? 5) * (SLOW[c] ?? 1), k.z ?? 1);
      last[c] = to;
    });
    if (i === 0 || f >= k.at) {
      if (k.expr !== undefined) out.expr = k.expr;
      if (k.open !== undefined) out.open = k.open;
      if (k.legs !== undefined) out.legs = k.legs;
      if (k.opacity !== undefined) out.opacity = k.opacity;
    }
  });
  return { ...out, x: v.x, y: v.y, s: v.s, hip: v.hip, dy: v.dy, lean: v.lean, facing: v.facing, torso: [v.tw, v.tl], head: { tilt: v.tilt, dx: v.hdx, dy: v.hdy, turn: v.hturn },
    handF: [v.hfx, v.hfy], handB: [v.hbx, v.hby], footF: [v.ffx, v.ffy], footB: [v.fbx, v.fby], look: [v.lx, v.ly], bendF: v.bF, bendB: v.bB };
};
/** a pose with a walk cycle mixed in: w 1 = walking, 0 = the acted pose */
export const stride = (pose: Pose, w: number, cycle: ReturnType<typeof walk>): Pose => {
  if (w <= 0.001) return pose;
  const m = (a: [number, number] | undefined, b: [number, number] | undefined): [number, number] | undefined => (a && b ? [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w] : a);
  return { ...pose, footF: m(pose.footF, cycle.footF), footB: m(pose.footB, cycle.footB), handF: m(pose.handF, cycle.handF), handB: m(pose.handB, cycle.handB), dy: (pose.dy ?? 0) + (cycle.dy ?? 0) * w, lean: (pose.lean ?? 0) + ((cycle.lean ?? 0) - (pose.lean ?? 0)) * w * 0.5 };
};
