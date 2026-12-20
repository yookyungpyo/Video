import React from "react";
import { IMPACT, S, TL, nat, spoken } from "./data";
import { Backing, Glow, Patch, Stage, Water, cam, camMix, cover, mid, onScreen, winMask } from "./components/Stage";
import { Cap } from "./components/Type";
import { CAP_Y, FOAM_RGB, GOLD_RGB, H, SAFE, TX, W, WIN, easeIn, easeInOut, easeExpo, easeOut, hit, mix, ramp, rnd } from "./theme";

type G = { g: number };

/** How many frames a scene takes to come in over the one before it. One thing happens in this film — a crystal goes
 *  into water — so the pictures run into each other: long dissolves, except the fall (S1 → S2), which is a cut. */
const XF: Record<number, number> = { 1: 0, 2: 0, 3: 14, 4: 18, 5: 16, 6: 22, 7: 26, 8: 30 };
const until = (n: number) => (n < 8 ? S(n + 1).from + XF[n + 1] : TL.totalFrames);
const arrive = (g: number, n: number) => (XF[n] ? ramp(g, S(n).from, S(n).from + XF[n], easeInOut) : 1);
const ALL = "linear-gradient(#000, #000)";

/** drawings over the picture, in screen pixels; they stay inside the window */
const Over: React.FC<{ children: React.ReactNode; opacity?: number }> = ({ children, opacity = 1 }) => {
  const m = winMask(WIN, [50, 70]);
  return <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, opacity, WebkitMaskImage: m, maskImage: m }}>{children}</svg>;
};

/** a flash of light over the window */
const Flash: React.FC<{ g: number; at: number; len?: number; colour?: string; amount?: number }> = ({ g, at, len = 12, colour = FOAM_RGB, amount = 1 }) => {
  const a = hit(g, at, len) * amount, m = winMask(WIN, [50, 70]);
  return a <= 0.004 ? null : <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: `rgba(${colour},${a})`, WebkitMaskImage: m, maskImage: m }} />;
};

/** light travelling over a surface: a slanted band, let through only by `mask` (in % of the picture) */
const Glint: React.FC<{ g: number; period?: number; mask: string; a?: number; width?: number }> = ({ g, period = 96, mask, a = 0.34, width = 7 }) => {
  const x = ((g % period) / period) * 150 - 25;
  return <div style={{ position: "absolute", inset: 0, mixBlendMode: "screen", background: `linear-gradient(104deg, rgba(255,246,228,0) ${x - width}%, rgba(255,246,228,${a}) ${x}%, rgba(255,246,228,0) ${x + width}%)`, WebkitMaskImage: mask, maskImage: mask }} />;
};

/** S01 — out of the dark: the crystal. It is there in a third of a second, light runs over its faces, the camera goes
 *  in close; the crystal is a layer of its own and turns a little against the small ones behind it. Then it falls. */
export const Scene1: React.FC<G> = ({ g }) => {
  const s = S(1), N = nat(1), end = until(1);
  if (g >= end) return null;
  const born = ramp(g, 1, 10, easeExpo), push = ramp(g, 1, 34, easeExpo), t = ramp(g, 0, end), fall = ramp(g, end - 8, end, easeIn), fl = hit(g, 3, 14), tremble = (1 - ramp(g, 4, 44)) * 2.4;
  const c = cover(1, camMix(cam(1230, 0.5, 0.47), cam(1760 + 170 * ramp(g, 20, end), 0.505, 0.465), push), WIN, 20);
  const CRYSTAL = "radial-gradient(ellipse 26.5% 49% at 50.5% 46%, #000 82%, transparent 100%)";
  return (
    <>
      <Backing n={1} c={c} win={WIN} opacity={born * (1 - fall)} strength={0.5} />
      <Stage n={1} c={c} win={WIN} opacity={ramp(g, 0, 5)} dy={900 * fall} dx={tremble * Math.sin(g * 5.3)} tilt={[0, mix(-7, 6, t), 0]} filter={`brightness(${born + 0.12 * fl})${fall > 0.01 ? ` blur(${14 * fall}px)` : ""}`}>
        <div style={{ position: "absolute", left: 0.225 * N.w, top: -0.06 * N.h, width: 0.56 * N.w, height: 1.04 * N.h, background: "radial-gradient(ellipse at center, rgb(13,14,16) 74%, rgba(13,14,16,0) 100%)" }} />
        <Patch n={1} mask={CRYSTAL} transform={`rotate(${mix(-3.2, 3.2, easeInOut(t))}deg) scale(${1 + 0.05 * t})`} origin={[0.505, 0.46]} />
        <div style={{ position: "absolute", inset: 0, transformOrigin: "50.5% 46%", transform: `rotate(${mix(-3.2, 3.2, easeInOut(t))}deg)` }}>
          <Glint g={g + 6} period={32} a={0.6} width={6} mask="radial-gradient(ellipse 21% 37% at 50.5% 46%, #000 70%, transparent 100%)" />
        </div>
        <Glow x={0.505 * N.w} y={0.46 * N.h} r={N.w * (0.2 + 0.16 * fl)} a={0.7 * fl} colour="255,240,214" />
      </Stage>
    </>
  );
};

/** S02 — the surface. A speed ramp: the fall is over in six frames, the impact lands (flash, a jolt, a ring), and time
 *  nearly stops — drops hang in the air, the water under the surface bends the light. */
export const Scene2: React.FC<G> = ({ g }) => {
  const s = S(2), N = nat(2), end = until(2);
  if (g < s.from || g >= end) return null;
  const drop = ramp(g, s.from, IMPACT, easeIn), k = hit(g, IMPACT, 18), slow = ramp(g, IMPACT, end), tau = g < IMPACT ? 0 : Math.min(g - IMPACT, 5) + Math.max(0, g - IMPACT - 5) * 0.1;   // time as the drops feel it
  const c = cover(2, camMix(cam(1500, 0.5, 0.5), cam(1640, 0.5, 0.55), easeOut(slow)), WIN, 34);
  const P = onScreen(2, c, WIN, 0.56, 0.27);
  return (
    <>
      <Backing n={2} c={c} win={WIN} strength={0.5} opacity={drop} />
      <Stage n={2} c={c} win={WIN} dy={430 * (1 - drop) + 18 * k * Math.cos(g * 3.6)} dx={13 * k * Math.sin(g * 2.9)} scale={1 + 0.05 * k} origin={[540, mid(WIN)]} filter={drop < 1 ? `blur(${mix(15, 0, drop)}px)` : undefined}>
        <Water n={2} id="w2" g={g} amount={9 + 30 * k} speed={mix(10, 2, ramp(g, IMPACT, IMPACT + 26))} mask="linear-gradient(to bottom, transparent 31%, #000 39%, #000 100%)" />
        <Glow x={0.87 * N.w} y={0.31 * N.h} r={N.w * 0.16} a={0.22 + 0.3 * k} colour={GOLD_RGB} />
      </Stage>
      <Over>
        {g < IMPACT ? null : Array.from({ length: 30 }, (_, i) => {      // drops, a layer of their own
          const a = -Math.PI / 2 + (rnd(i) - 0.5) * 2.5, sp = 30 + 62 * rnd(i + 3), x = P[0] + (rnd(i + 8) - 0.5) * 260 + Math.cos(a) * sp * tau, y = P[1] + 30 + Math.sin(a) * sp * tau + 1.3 * tau * tau, r = 5 + 13 * rnd(i + 5) * rnd(i + 6);
          const o = Math.min(1, (g - IMPACT) / 3) * (1 - ramp(g, end - 16, end));
          return (
            <g key={i} opacity={o}>
              <circle cx={x} cy={y} r={r} fill="rgba(190,222,245,0.16)" stroke="rgba(240,250,255,0.75)" strokeWidth={1.6} />
              <circle cx={x - r * 0.3} cy={y - r * 0.32} r={r * 0.26} fill="rgba(255,255,255,0.9)" />
            </g>
          );
        })}
        {[0, 1].map((q) => { const tt = g - IMPACT - q * 3; return tt <= 0 || tt > 30 ? null : <ellipse key={q} cx={P[0]} cy={P[1] + 36} rx={90 + 560 * easeOut(tt / 30)} ry={10 + 34 * easeOut(tt / 30)} fill="none" stroke={`rgba(${FOAM_RGB},${0.55 * (1 - tt / 30)})`} strokeWidth={5 * (1 - tt / 30) + 1.5} />; })}
      </Over>
      <Flash g={g} at={IMPACT} len={9} colour="255,255,255" amount={0.7} />
    </>
  );
};

/** S03 — it comes apart. The camera goes round it (the plane turns, the picture slides the other way); the edges of the
 *  crystal give way more and more. And the words 특별한 존재감 go the same way: into grains, and gone. */
export const Scene3: React.FC<G> = ({ g }) => {
  const s = S(3), v = spoken(3), N = nat(3), end = until(3);
  if (g < s.from || g >= end) return null;
  const t = ramp(g, s.from, end), orbit = mix(-1, 1, easeInOut(t)), melt = ramp(g, s.from + 16, end, easeIn);
  const c = cover(3, camMix(cam(1560, 0.43, 0.55), cam(1700, 0.45, 0.57), t), WIN, 40);
  const gone = v[2][0] + 1, d = ramp(g, gone, gone + 34, easeIn), LY = CAP_Y + 4;
  return (
    <>
      <Backing n={3} c={c} win={WIN} strength={0.5} opacity={arrive(g, 3)} />
      <Stage n={3} c={c} win={WIN} opacity={arrive(g, 3)} tilt={[0, 9 * orbit, 0]} dx={-34 * orbit}>
        <Water n={3} id="w3" g={g} amount={7 + 34 * melt} freq={[0.009, 0.013]} speed={4} mask="radial-gradient(ellipse 36% 48% at 44% 62%, #000 52%, transparent 100%)" filter={`blur(${3.2 * melt}px) brightness(${1 + 0.12 * melt})`} />
        <Glow x={0.43 * N.w} y={0.6 * N.h} r={N.w * (0.2 + 0.12 * melt)} a={0.08 + 0.18 * melt} />
      </Stage>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id="grain" x="-20%" y="-60%" width="140%" height="220%">
          <feTurbulence type="fractalNoise" baseFrequency="0.09 0.11" numOctaves={2} seed={4} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale={120 * d} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <Cap n={3} i={0} b={s.caps[0]} g={g} yc={CAP_Y} fx={(li) => (li === 1 && d > 0 ? { opacity: 1 - ramp(g, gone + 8, gone + 34), filter: "url(#grain)", clip: "inset(-200px 62px -200px 62px)" } : undefined)} />
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0 }}>
        {d <= 0 ? null : Array.from({ length: 150 }, (_, i) => {      // the grains the words turn into
          const born = gone + rnd(i + 2) * 22, tt = g - born;
          if (tt <= 0 || tt > 40) return null;
          const x0 = TX - 370 + 740 * rnd(i), y0 = LY - 52 + 104 * rnd(i + 7), a = -Math.PI / 2 - 0.25 + (rnd(i + 3) - 0.5) * 1.5, sp = 1.2 + 3.4 * rnd(i + 5);
          return <circle key={i} cx={Math.min(918, Math.max(70, x0 + Math.cos(a) * sp * tt + 9 * Math.sin(tt * 0.2 + i)))} cy={Math.max(SAFE.top + 20, y0 + Math.sin(a) * sp * tt)} r={1.4 + 3 * rnd(i + 9)} fill={i % 3 ? `rgb(${GOLD_RGB})` : "#FFFFFF"} opacity={0.9 * Math.sin((Math.PI * tt) / 40)} />;
        })}
      </svg>
    </>
  );
};

/** S04 — into the water. What was the crystal is a cloud, and its grains go up and out; the camera goes with them. */
export const Scene4: React.FC<G> = ({ g }) => {
  const s = S(4), end = until(4);
  if (g < s.from || g >= end) return null;
  const t = ramp(g, s.from, end), inn = arrive(g, 4);
  const c = cover(4, camMix(cam(1700, 0.62, 0.63), cam(1560, 0.57, 0.5), easeInOut(t)), WIN, 16);
  const P = onScreen(4, c, WIN, 0.6, 0.62);
  return (
    <>
      <Backing n={4} c={c} win={WIN} strength={0.5} opacity={inn} />
      <Stage n={4} c={c} win={WIN} opacity={inn}>
        <Water n={4} id="w4" g={g} amount={15 + 60 * (1 - inn)} speed={4.5} mask={ALL} />
      </Stage>
      <Over opacity={inn}>
        {Array.from({ length: 90 }, (_, i) => {
          const life = (((g - s.from) * (0.012 + 0.012 * rnd(i + 1)) + rnd(i)) % 1), a = -Math.PI / 2 + (rnd(i + 2) - 0.5) * 2.4, dist = 60 + 620 * life * (0.5 + 0.5 * rnd(i + 3));
          return <circle key={i} cx={P[0] + Math.cos(a) * dist + 26 * Math.sin(life * 6 + i)} cy={P[1] + Math.sin(a) * dist * 0.9} r={(1.2 + 3.6 * rnd(i + 4)) * (1 - 0.5 * life)} fill={`rgb(${FOAM_RGB})`} opacity={0.75 * Math.sin(Math.PI * life) ** 0.8} />;
        })}
      </Over>
    </>
  );
};

/** S05 — between people: two streams. The same water comes from the other side as well (the picture, mirrored), the
 *  two close in, and where they meet the light bends and a ripple goes out. The camera crosses the screen. */
export const Scene5: React.FC<G> = ({ g }) => {
  const s = S(5), v = spoken(5), N = nat(5), end = until(5);
  if (g < s.from || g >= end) return null;
  const t = ramp(g, s.from, end), inn = arrive(g, 5), meet = v[0][2], conv = ramp(g, s.from, meet, easeOut), k = hit(g, meet, 34);
  const c = cover(5, cam(1640, mix(0.4, 0.6, easeInOut(t)), 0.5), WIN, 20);
  const P = [540, mid(WIN) + 20];
  return (
    <>
      <Backing n={5} c={c} win={WIN} strength={0.5} opacity={inn} />
      <Stage n={5} c={c} win={WIN} opacity={inn}>
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${-150 * (1 - conv)}px)` }}>
          <Water n={5} id="w5" g={g} amount={14 + 50 * (1 - inn) + 16 * k} speed={5} mask={ALL} />
        </div>
        <div style={{ position: "absolute", inset: 0, transform: `translateX(${300 * (1 - conv)}px) translateY(-7%) scale(-1.18, 1.18)`, mixBlendMode: "screen", opacity: mix(0.42, 0.1, ramp(g, meet, meet + 44, easeInOut)) }}>
          <Water n={5} id="w5b" g={g + 40} amount={18 + 16 * k} speed={-4} mask={ALL} />
        </div>
        <Glow x={c.cx * N.w} y={0.5 * N.h} r={N.w * (0.14 + 0.2 * k)} a={0.34 * k} />
      </Stage>
      <Over opacity={inn}>
        {[0, 1, 2].map((q) => { const tt = g - meet - q * 7; return tt <= 0 || tt > 44 ? null : <ellipse key={q} cx={P[0]} cy={P[1]} rx={40 + 520 * easeOut(tt / 44)} ry={(40 + 520 * easeOut(tt / 44)) * 0.62} fill="none" stroke={`rgba(${FOAM_RGB},${0.36 * (1 - tt / 44)})`} strokeWidth={3.5 * (1 - tt / 44) + 1} />; })}
      </Over>
    </>
  );
};

/** S06 — everywhere: fine grains over the whole picture, a slow pull out; they get smaller and fainter, and the picture
 *  itself gets simpler (softer, flatter) as it goes. */
export const Scene6: React.FC<G> = ({ g }) => {
  const s = S(6), end = until(6);
  if (g < s.from || g >= end) return null;
  const t = ramp(g, s.from, end), inn = arrive(g, 6), calm = easeInOut(t);
  const c = cover(6, camMix(cam(2200, 0.56, 0.45), cam(1500, 0.5, 0.5), easeInOut(t)), WIN, 12);
  return (
    <>
      <Backing n={6} c={c} win={WIN} strength={0.5} opacity={inn} />
      <Stage n={6} c={c} win={WIN} opacity={inn} filter={`blur(${1.8 * calm}px) contrast(${1 - 0.14 * calm}) brightness(${1 - 0.06 * calm})`}>
        <Water n={6} id="w6" g={g} amount={(13 + 40 * (1 - inn)) * (1 - 0.7 * calm)} speed={3.5} mask={ALL} />
      </Stage>
      <Over opacity={inn}>
        {Array.from({ length: 120 }, (_, i) => {
          const a = rnd(i) * 6.283, d0 = 60 + 620 * Math.sqrt(rnd(i + 1)), d = d0 * (0.62 + 0.5 * t), tw = 0.6 + 0.4 * Math.sin(g * 0.13 + i * 2.1);
          return <circle key={i} cx={540 + Math.cos(a) * d} cy={mid(WIN) + Math.sin(a) * d * 0.8 - 30 * t} r={(1.6 + 4.6 * rnd(i + 4) * rnd(i + 6)) * (1 - 0.72 * calm)} fill={i % 5 ? `rgb(${FOAM_RGB})` : `rgb(${GOLD_RGB})`} opacity={0.8 * tw * (1 - 0.85 * calm)} />;
        })}
      </Over>
    </>
  );
};

/** S07 — it settles. The water moves less and less, the camera slows to a stop, a last few rings go out — and the cold
 *  navy turns, slowly, to a quiet gold. */
export const Scene7: React.FC<G> = ({ g }) => {
  const s = S(7), end = until(7);
  if (g < s.from || g >= end) return null;
  const t = ramp(g, s.from, end), inn = arrive(g, 7), still = easeOut(t), warm = easeInOut(ramp(g, s.from + 16, s.to - 6));
  const c = cover(7, camMix(cam(1720, 0.5, 0.46), cam(1520, 0.5, 0.5), still), WIN, 10);
  const P = onScreen(7, c, WIN, 0.5, 0.45);
  return (
    <>
      <Backing n={7} c={c} win={WIN} strength={0.5} opacity={inn} />
      <Stage n={7} c={c} win={WIN} opacity={inn} filter={`sepia(${0.55 * warm}) saturate(${1 + 0.3 * warm}) brightness(${1 + 0.05 * warm})`}>
        <Water n={7} id="w7" g={g} amount={20 * (1 - still) + 2.5} speed={mix(6, 1.2, still)} freq={[0.004, 0.016]} mask={ALL} />
        <div style={{ position: "absolute", inset: 0, mixBlendMode: "soft-light", opacity: warm, background: `radial-gradient(ellipse 80% 90% at 78% 22%, rgba(${GOLD_RGB},0.85) 0%, rgba(${GOLD_RGB},0.35) 45%, rgba(${GOLD_RGB},0) 100%)` }} />
      </Stage>
      <Over opacity={inn}>
        {[8, 44, 84].map((at, q) => { const tt = g - s.from - at, L = 70; return tt <= 0 || tt > L ? null : <ellipse key={q} cx={P[0]} cy={P[1]} rx={60 + 470 * easeOut(tt / L)} ry={(60 + 470 * easeOut(tt / L)) * 0.26} fill="none" stroke={`rgba(255,250,240,${(0.3 - 0.07 * q) * Math.sin((Math.PI * tt) / L)})`} strokeWidth={2.4} />; })}
      </Over>
    </>
  );
};

/** S08 — still water. Nothing to see of the crystal; only the surface breathes, and the camera has all but stopped. */
export const Scene8: React.FC<G> = ({ g }) => {
  const s = S(8);
  if (g < s.from) return null;
  const t = ramp(g, s.from, TL.totalFrames), inn = arrive(g, 8);
  const c = cover(8, cam(mix(1500, 1534, t), 0.5, mix(0.5, 0.505, t)), WIN, 4);
  return (
    <>
      <Backing n={8} c={c} win={WIN} strength={0.5} opacity={inn} />
      <Stage n={8} c={c} win={WIN} opacity={inn} filter={`sepia(${mix(0.34, 0.14, ramp(g, s.from, s.from + 110))})`}>
        <Water n={8} id="w8" g={g} amount={3} speed={1.4} freq={[0.003, 0.02]} mask="linear-gradient(to bottom, transparent 15%, #000 21%, #000 35%, transparent 42%)" />
        <Glint g={g} period={300} a={0.13} width={10} mask="linear-gradient(to bottom, transparent 16%, #000 24%, #000 100%)" />
      </Stage>
    </>
  );
};

