import React from "react";
import { GRAY, INK, IVORY, RED, STONE, T } from "../config";
import { Cam, Crowd, Ink, P, Svg, inExpo, shake } from "../components/kit";
import { clamp, mix, outCubic, outExpo, ring, rnd, seg, smooth } from "../motion";

/** 07 · 450–510 · THE POSSIBILITY and 08 · 510–600 · THE CONSEQUENCE — one place, one camera.
 *  A viaduct carries the crowd towards a city in front of the sun; the red line runs ahead of them, all the way in.
 *  On frame 510, without a fade, the same bridge ends in the dark. The front row stops, then the row behind it, and so
 *  on back. Only the line goes on, out over the edge — and snaps. */
const HZ = 1030, Y0 = 2050, SPAN = Y0 - HZ, HGT = 1500, DB = 3.1;
const bez = (t: number, a: number, b: number, c: number, d: number) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
const TAB = Array.from({ length: 201 }, (_, i) => [bez(i / 200, 240, 300, 900, 700), bez(i / 200, Y0, 1500, 1250, 1045)]);
/** the deck at distance D: its centre, how big things are there */
const deck = (D: number) => { const sc = 1 / (1 + Math.max(-0.3, D)), y = HZ + SPAN * sc; let i = 0; while (i < 199 && TAB[i + 1][1] > y) i++; const u = clamp((TAB[i][1] - y) / Math.max(1e-6, TAB[i][1] - TAB[i + 1][1])); return { x: mix(TAB[i][0], TAB[i + 1][0], u), y, sc, w: 600 * sc }; };
const L = (D: number) => { const q = deck(D); return [q.x - 0.55 * q.w, q.y]; }, R = (D: number) => { const q = deck(D); return [q.x + 0.45 * q.w, q.y]; };
const DS = (to: number) => { const out: number[] = []; for (let D = -0.28; D < to; D += D < 1 ? 0.06 : D < 6 ? 0.2 : 2) out.push(D); out.push(to); return out; };
const pts = (a: number[][]) => a.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L");
const E = deck(DB), EDGE: [number, number] = [E.x, E.y], VP: [number, number] = [700, 1045];
const TAN = (() => { const a = deck(DB - 0.3), b = deck(DB + 0.3), n = Math.hypot(b.x - a.x, b.y - a.y); return [(b.x - a.x) / n, (b.y - a.y) / n]; })();
const WALKERS = Array.from({ length: 300 }, (_, i) => ({ d: -0.25 + 2.85 * Math.pow(rnd(i, 1), 1.25), o: (rnd(i, 2) - 0.5) * 1.7, v: 0.86 + 0.3 * rnd(i, 3), ph: 6.28 * rnd(i, 4), j: rnd(i, 5) }));
const CITY = Array.from({ length: 26 }, (_, i) => ({ x: 520 + i * 15.5 + 6 * rnd(i, 7), w: 13 + 12 * rnd(i, 8), h: 46 + 270 * Math.pow(Math.sin(((i + 0.5) / 26) * Math.PI), 1.6) * (0.45 + 0.55 * rnd(i, 9)) }));
const STONES = Array.from({ length: 18 }, (_, i) => ({ at: 512 + Math.floor(66 * Math.pow(rnd(i, 11), 1.6)), vx: (rnd(i, 12) - 0.35) * 5, r: 5 + 11 * rnd(i, 13), x0: (rnd(i, 14) - 0.5) * 90, spin: (rnd(i, 15) - 0.5) * 30 }));

const Bridge: React.FC<{ to: number; dark: boolean; crack: number }> = ({ to, dark, crack }) => {
  const ds = DS(to), face = [...ds.map(R), ...ds.slice().reverse().map((D) => { const q = R(D); return [q[0], q[1] + HGT * deck(D).sc]; })];
  return (
    <g>
      <path d={`M${pts(face)}Z`} fill={STONE} />
      <g stroke={GRAY} strokeWidth={1.4} opacity={0.8}>{ds.filter((_, i) => i % 1 === 0).map((D, i) => { const q = R(D), sc = deck(D).sc; return <line key={i} x1={q[0]} y1={q[1]} x2={q[0]} y2={q[1] + 150 * sc} />; })}</g>
      {Array.from({ length: 14 }, (_, k) => { const a = 0.02 + k * 0.5, b = a + 0.36; if (b > to - 0.05) return null; const A = R(a), B = R(b), M = R((a + b) / 2), sa = deck(a).sc, sb = deck(b).sc, sm = deck((a + b) / 2).sc;
        return <path key={k} d={`M${A[0]} ${A[1] + HGT * sa}L${A[0]} ${A[1] + 330 * sa}Q${M[0]} ${M[1] - 40 * sm} ${B[0]} ${B[1] + 330 * sb}L${B[0]} ${B[1] + HGT * sb}Z`} fill={INK} />; })}
      <path d={`M${pts(ds.map(L))}L${pts(ds.slice().reverse().map(R))}Z`} fill={IVORY} />
      <g stroke={GRAY} strokeWidth={1.3} opacity={0.7}>{ds.map((D, i) => { const a = L(D), b = R(D); return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} />; })}</g>
      <path d={`M${pts(ds.map(L))}`} fill="none" stroke={INK} strokeWidth={3} />
      <path d={`M${pts(ds.map(R))}`} fill="none" stroke={INK} strokeWidth={4} />
      {dark ? (
        <g>
          <path d={`M${R(to)[0]} ${R(to)[1]}l34 26l-12 40l26 58l-18 70l22 80l-14 ${HGT * E.sc - 274}L${R(to)[0]} ${R(to)[1] + HGT * E.sc}Z`} fill="#8C8474" />
          <path d={`M${L(to)[0]} ${L(to)[1]}l18 -9l22 7l26 -12l30 8l20 -10L${R(to)[0]} ${R(to)[1]}Z`} fill={IVORY} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          <g fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${crack} 2`}>
            <path d={`M${R(to)[0] - 4} ${R(to)[1] + 6}l-16 44l12 36l-22 52l10 60l-18 70`} pathLength={1} />
            <path d={`M${R(to)[0] - 12} ${R(to)[1] + 74}l-40 26l-14 48`} pathLength={1} />
            <path d={`M${E.x + 10} ${E.y + 2}l-22 30l8 34l-30 40`} pathLength={1} />
            <path d={`M${L(to)[0] + 30} ${L(to)[1]}l14 40l-18 30`} pathLength={1} />
          </g>
        </g>
      ) : null}
    </g>
  );
};

export const Scene07: React.FC<{ f: number }> = ({ f }) => {
  if (f < 450 || f >= 600) return null;
  const dark = f >= T.cut, k7 = mix(1, 1.12, outExpo(seg(f, 450, 474))) * mix(1, 1.1, seg(f, 474, 510));
  const E2: [number, number] = [VP[0] + (EDGE[0] - VP[0]) * 1.232, VP[1] + (EDGE[1] - VP[1]) * 1.232], push = 1 + 0.42 * smooth(seg(f, 515, 586)), fall = inExpo(seg(f, 584, 598)), [sx, sy] = shake(f, T.cut, 22, 12);
  const people: P[] = WALKERS.map((p) => {
    const front = -0.25 + 2.85 + 0.008 * 60, at510 = p.d + 0.008 * 60 * p.v, stop = T.cut + 2 + (front - at510) * 9 + 5 * p.j;
    const D = f < stop ? p.d + 0.008 * (f - 450) * p.v : p.d + 0.008 * (stop - 450) * p.v + 0.008 * 4 * (1 - Math.exp(-(f - stop) / 4)), q = deck(D), mv = f < stop ? 1 : Math.exp(-(f - stop) / 5);
    return { x: q.x - 0.05 * q.w + p.o * 0.42 * q.w * 0.5 * 2 * 0.5, y: q.y, h: 215 * q.sc * p.v, a: -Math.PI / 2 + 0.35, ph: p.ph + (f < stop ? f : stop) * 0.55, mv };
  });
  const draw = outCubic(seg(f, 452, 484)), far = dark ? DB : mix(-0.2, 70, draw * draw * draw), ext = dark ? 250 * outCubic(seg(f, 516, T.snap)) : 0, snapped = f >= T.snap;
  const keep = snapped ? ext * (0.5 - 0.22 * (1 - Math.exp(-(f - T.snap) / 4))) : ext, sag = snapped ? 30 * ring(f, T.snap, 8, 7) : 0;
  const line = DS(far).map((D) => { const q = deck(D); return [q.x + 0.06 * q.w, q.y]; }), tip = [EDGE[0] + 0.06 * E.w + TAN[0] * keep, EDGE[1] + TAN[1] * keep];
  return (
    <Cam id="mb8" ax={E2[0]} ay={E2[1]} px={E2[0] + sx} py={E2[1] + sy - 7000 * fall} k={dark ? push : 1} blur={[0, 60 * fall]}>
      <Cam id="mb7" ax={VP[0]} ay={VP[1]} k={dark ? 1.232 : k7}>
        <Svg>
          {dark ? <rect x={-900} y={-1200} width={2900} height={6000} fill={INK} /> : (
            <g>
              <circle cx={690} cy={880} r={290} fill="#FBF7EE" stroke={GRAY} strokeWidth={2} />
              <g stroke={GRAY} strokeWidth={1.4} opacity={0.7}>{Array.from({ length: 70 }, (_, i) => <line key={i} x1={-300} y1={HZ + 6 + i * i * 0.21} x2={1400} y2={HZ + 6 + i * i * 0.21} strokeDasharray={`${200 + 400 * rnd(i, 3)} ${30 + 90 * rnd(i, 4)}`} />)}</g>
              {CITY.map((b, i) => { const g = outCubic(seg(f, 454 + i * 1.1, 470 + i * 1.1)); return g > 0 ? <g key={i}><rect x={b.x} y={HZ - b.h * g} width={b.w} height={b.h * g} fill={IVORY} stroke={INK} strokeWidth={2} /><line x1={b.x + b.w * 0.5} y1={HZ - b.h * g + 4} x2={b.x + b.w * 0.5} y2={HZ} stroke={GRAY} strokeWidth={1.4} /></g> : null; })}
              <line x1={-300} y1={HZ} x2={1400} y2={HZ} stroke={INK} strokeWidth={2.5} />
            </g>
          )}
          <Bridge to={dark ? DB : 80} dark={dark} crack={outCubic(seg(f, T.cut + 1, T.cut + 22))} />
          <path d={`M${pts(line)}`} fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          {dark && ext > 0 ? <path d={`M${EDGE[0] + 0.06 * E.w} ${EDGE[1]}Q${(EDGE[0] + 0.06 * E.w + tip[0]) / 2 - TAN[1] * sag} ${(EDGE[1] + tip[1]) / 2 + TAN[0] * sag + Math.abs(sag) * 0.4} ${tip[0]} ${tip[1]}`} fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" /> : null}
          {snapped && f < T.snap + 9 ? <line x1={EDGE[0] + TAN[0] * ext * 0.62} y1={EDGE[1] + TAN[1] * ext * 0.62 + 2.2 * (f - T.snap) ** 2} x2={EDGE[0] + TAN[0] * ext} y2={EDGE[1] + TAN[1] * ext + 1.5 * (f - T.snap) ** 2} stroke={RED} strokeWidth={5} strokeLinecap="round" opacity={1 - (f - T.snap) / 9} /> : null}
        </Svg>
        <Crowd people={people} shadow={dark ? null : [-0.5, 0.2]} alpha={0.22} line={dark ? "#6B665B" : undefined} />
        {dark ? (
          <Svg>
            {STONES.map((s, i) => { const t = f - s.at; if (t < 0 || t > 60) return null; const x = R(DB)[0] + 6 + s.x0 * 0.3 + s.vx * t, y = R(DB)[1] + 10 + Math.abs(s.x0) + 0.5 * 0.5 * t * t; return <rect key={i} x={x - s.r / 2} y={y - s.r / 2} width={s.r} height={s.r * 0.8} fill={i % 3 ? STONE : IVORY} transform={`rotate(${s.spin * t} ${x} ${y})`} />; })}
            <Ink f={f} at={T.cut + 1} x={R(DB)[0]} y={R(DB)[1] + 10} n={18} seed={71} color={IVORY} speed={8} grav={0.5} life={30} cone={2.6} dir={0.2} />
            <Ink f={f} at={T.snap} x={tip[0]} y={tip[1]} n={8} seed={75} color={RED} speed={9} grav={0.3} cone={6} />
          </Svg>
        ) : <div style={{ position: "absolute", left: -600, top: -600, width: 2300, height: 3200, background: INK, opacity: mix(0.6, 0, seg(f, 450, 466)) }} />}
      </Cam>
    </Cam>
  );
};
