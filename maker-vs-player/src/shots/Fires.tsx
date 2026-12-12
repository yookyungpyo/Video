import React from "react";
import { interpolateColors } from "remotion";
import { T, nat, part } from "../data";
import { Burst, Drop, Fire, FreeFlame, Glow, Layer, Puffs, Ring, Sparks, Stage, aim, cam, camMix } from "../components/Stage";
import { FLOOR, KR, TEXT, TX, easeExpo, easeIn, easeInOut, easeOut, hit, mix, ramp, rnd, spring, wobble } from "../theme";

/** where the ember of S05 glows — the fire of S06 is lit on exactly this spot */
export const EMBER = { x: 520, y: 1250 };
const SEED = 0.32;                                 // the size of that ember (1 = the full flame of S06)

/** S05 — the roles step aside; what matters more appears between them: a small ember. */
export const Attitude: React.FC<{ g: number }> = ({ g }) => {
  const s = T(5), f = g - s.from, dur = s.to - s.from;
  if (f < -4 || f >= dur) return null;
  const AP = s.words.a[1] - 2, EB = s.cues.b, KC = s.words.c[1];
  const inn = ramp(f, 0, 10, easeExpo), m = ramp(f, AP, AP + 16, easeInOut), out = 1 - ramp(f, dur - 5, dur - 1);
  const col = interpolateColors(m, [0, 1], [TEXT, "#A29DA0"]);
  const word = (text: string, y0: number, side: -1 | 1) => (
    <div style={{ position: "absolute", left: TX, width: 930 - TX, top: mix(y0, 740, m), height: 166, opacity: out }}>
      <span style={{ position: "absolute", left: `${mix(50, side < 0 ? 0 : 100, m)}%`, top: 0, lineHeight: "166px", fontFamily: KR, fontSize: 150, fontWeight: 800, letterSpacing: "-0.03em", color: col, whiteSpace: "nowrap", transformOrigin: side < 0 ? "0 50%" : "100% 50%", transform: `translateX(${mix(-50, side < 0 ? 0 : -100, m)}%) translateX(${side * (1 - inn) * 1000}px) scale(${mix(1, 0.42, m) * (1 + 0.035 * ramp(f, 0, AP) + 0.02 * ramp(f, AP + 16, dur))})` }}>{text}</span>
    </div>
  );
  const pw = 0.14 * spring(f, EB, 0.45) + 0.09 * ramp(f, EB + 10, KC) + (SEED - 0.23) * spring(f, KC, 0.6);
  return (
    <>
      {word("MAKER", 856, -1)}
      {word("PLAYER", 1022, 1)}
      <div style={{ position: "absolute", left: 324, top: 822, width: 350 * (0.25 * ramp(m, 0.6, 1, easeOut) + 0.75 * ramp(f, AP + 12, EB + 20, easeInOut)), height: 3, background: "#B9B4B6", opacity: out }} />
      <div style={{ position: "absolute", inset: 0, WebkitMaskImage: FLOOR, maskImage: FLOOR }}>
      <Ring x={EMBER.x} y={EMBER.y - 40} r={60 + 420 * ramp(f, KC, KC + 22, easeExpo)} a={hit(f, KC, 22) * 0.75} width={12} />
      <Ring x={EMBER.x} y={EMBER.y - 40} r={40 + 300 * ramp(f, KC + 7, KC + 29, easeExpo)} a={hit(f, KC + 7, 22) * 0.55} width={8} />
      <Ring x={EMBER.x} y={EMBER.y - 20} r={20 + 150 * ramp(f, EB, EB + 16, easeExpo)} a={hit(f, EB, 16) * 0.7} width={7} />
      {[0, 1, 2, 3].map((i) => { const at = EB + 22 + i * 17; return at < KC - 6 ? <Ring key={i} x={EMBER.x} y={EMBER.y - 30} r={24 + 230 * ramp(f, at, at + 30, easeOut)} a={hit(f, at, 30) * 0.4} width={5} /> : null; })}
      <Burst x={EMBER.x} y={EMBER.y - 30} f={f} at={EB} reach={150} n={10} size={13} len={16} up={0.5} />
      <FreeFlame n={3} x={EMBER.x} y={EMBER.y} size={371} power={pw} f={g} seed={2} sparks={pw * 1.6} />
      </div>
    </>
  );
};

/** S06 발화성 — lights the fire himself: the ember becomes a flame, the camera rushes in. */
export const Fire6: React.FC<{ g: number }> = ({ g }) => {
  const s = T(6), f = g - s.from, dur = s.to - s.from;
  if (f < 0 || f > dur + 3) return null;
  const n = 3, N = nat(n), base = part(n, "flame").base as number[];
  const IG = s.cues.ignite;
  const c0 = aim(n, 1.25, base[0], base[1], EMBER.x, EMBER.y);
  const t1 = ramp(f, 0, 15, easeInOut), t2 = ramp(f, IG, IG + 10, easeExpo), ex = ramp(f, dur - 5, dur + 2, easeIn);
  let c = camMix(camMix(c0, cam(1.05, 0.52, 0.55), t1), cam(1.3, 0.63, 0.67), t2);
  c = camMix({ ...c, s: c.s + 0.06 * ramp(f, IG + 10, dur) }, cam(3.2, base[0], base[1] - 0.14), ex);
  const pw = mix(SEED, 0.2, ramp(f, 0, IG)) * (1 - ramp(f, IG, IG + 2)) + spring(f, IG, 0.42, 1.15) * (1 + 0.5 * ex);
  const r = 60 + ramp(f, -1, 13, easeOut) * 1800;
  const bx = base[0] * N.w, by = base[1] * N.h;
  return (
    <Stage n={n} c={c} window={f < 13 ? `circle(${r}px at ${EMBER.x}px ${EMBER.y}px)` : undefined}>
      <Fire n={n} f={g} power={pw} seed={1} />
      <Glow x={bx} y={by - 0.1 * N.h} r={N.w * (0.2 + 0.5 * ramp(f, IG, IG + 12, easeExpo))} a={hit(f, IG, 16) * 0.85} colour="252,255,150" />
      <Ring x={bx} y={by - 0.1 * N.h} r={N.w * (0.08 + 0.5 * ramp(f, IG, IG + 18, easeExpo))} a={hit(f, IG, 18) * 0.8} width={12} />
      <Burst x={bx} y={by - 0.08 * N.h} f={f} at={IG} reach={N.w * 0.36} n={18} size={N.w * 0.022} len={22} up={0.45} />
    </Stage>
  );
};

/** S07 조연성 — makes someone else's fire bigger: small flame → big flame, waves reach both, the camera pulls out. */
export const Fire7: React.FC<{ g: number }> = ({ g }) => {
  const s = T(7), f = g - s.from, dur = s.to - s.from;
  if (f < 0 || f > dur + 5) return null;
  const n = 4, N = nat(n), base = part(n, "flame").base as number[];
  const GA = s.cues.a, GB = s.cues.big;
  const pull = ramp(f, GA - 2, GB + 4, easeInOut), ex = ramp(f, dur - 3, dur + 4, easeIn);
  const c = camMix(cam(2.05 - 0.12 * ramp(f, 0, GA), base[0], 0.73), cam(1 + 0.03 * ramp(f, GB, dur), 0.5, 0.5), pull);
  const pw = mix(0.34, 1, ramp(f, GA + 4, GB, easeInOut)) + 0.13 * wobble(f, GB, 0.8) + 0.05 * ramp(f, GB, dur);
  const bx = base[0] * N.w, cy = 0.64 * N.h;
  return (
    <Stage n={n} c={c} dx={-ex * 1300} filter={ex > 0.01 ? `blur(${ex * 9}px)` : undefined}>
      {[GB - 8, GB + 5, GB + 18].map((at, i) => <Ring key={i} x={bx} y={cy} r={N.w * (0.1 + 0.62 * ramp(f, at, at + 26, easeOut))} a={hit(f, at, 26) * 0.7} width={13 - 3 * i} />)}
      <Fire n={n} f={g} power={pw} seed={3} sparks={pw * 0.9} />
      <Burst x={0.2 * N.w} y={0.4 * N.h} f={f} at={GB + 2} reach={N.w * 0.16} n={9} size={N.w * 0.016} len={18} seed={5} up={0.6} />
      <Burst x={0.87 * N.w} y={0.5 * N.h} f={f} at={GB + 6} reach={N.w * 0.14} n={8} size={N.w * 0.015} len={18} seed={9} up={0.6} />
    </Stage>
  );
};

/** S08 가연성 — once lit, burns on his own: the light crosses over, a flame stands on his hands, the glow grows. */
export const Fire8: React.FC<{ g: number }> = ({ g }) => {
  const s = T(8), f = g - s.from, dur = s.to - s.from;
  if (f < -4 || f >= dur) return null;
  const n = 5, N = nat(n), base = part(n, "flame").base as number[];
  const OA = s.cues.a - 2, OB = s.words.a[1] + 6, LIT = s.cues.lit;
  const en = ramp(f, -4, 7, easeExpo);
  const c = camMix(cam(1.1, 0.56, 0.56), cam(1.2 + 0.04 * ramp(f, LIT, dur), 0.45, 0.56), ramp(f, OA + 4, LIT + 8, easeInOut));
  const u = ramp(f, OA, OB, easeInOut);
  const F = [base[0], base[1] - 0.15], Hd = [0.492, 0.615];
  const orb = (v: number) => ({ x: mix(F[0], Hd[0], v) * N.w, y: (mix(F[1], Hd[1], v) - 0.13 * Math.sin(Math.PI * v)) * N.h });
  const au = ramp(f, OB, LIT + 22, easeOut);
  const blink = f >= dur - 4 ? [0.55, 1, 0.3, 0.85][Math.min(3, Math.floor(f - (dur - 4)))] : 1;
  const o = orb(u);
  return (
    <Stage n={n} c={c} dx={(1 - en) * 1300} opacity={blink} filter={en < 0.99 ? `blur(${(1 - en) * 9}px)` : undefined}>
      <Glow x={0.3 * N.w} y={0.5 * N.h} r={N.w * (0.3 + 0.32 * au)} a={0.2 * au * (0.9 + 0.1 * Math.sin(g * 0.3))} />
      <Fire n={n} f={g} power={1 - 0.1 * hit(f, OA, 10)} seed={5} />
      <Sparks x={0.3 * N.w} y={0.78 * N.h} f={g} amount={au * 0.9} spread={N.w * 0.5} rise={N.h * 0.62} size={N.h * 0.015} seed={21} n={12} />
      {[LIT, LIT + 12].map((at, i) => <Ring key={i} x={0.32 * N.w} y={0.5 * N.h} r={N.w * (0.12 + 0.42 * ramp(f, at, at + 24, easeOut))} a={hit(f, at, 24) * 0.6} width={10 - 3 * i} />)}
      <FreeFlame n={n} x={Hd[0] * N.w} y={(Hd[1] + 0.015) * N.h} size={N.h * 0.17} power={spring(f, OB, 0.45) * (1 + 0.25 * ramp(f, LIT, LIT + 14))} f={g} seed={8} shadow={0} />
      {u > 0 && u < 1 ? (
        <>
          {[0.05, 0.1, 0.15, 0.2].map((d, i) => { const q = orb(Math.max(0, u - d)); return <Glow key={i} x={q.x} y={q.y} r={N.w * (0.035 - 0.006 * i)} a={0.6 - 0.13 * i} />; })}
          <Glow x={o.x} y={o.y} r={N.w * 0.075} a={0.95} />
          <Glow x={o.x} y={o.y} r={N.w * 0.03} a={1} colour="255,255,235" />
        </>
      ) : null}
      <Burst x={Hd[0] * N.w} y={Hd[1] * N.h} f={f} at={OB} reach={N.w * 0.15} n={10} size={N.w * 0.015} len={16} up={0.5} />
    </Stage>
  );
};

/** S09 난연성 — has to be lit again and again: the flame catches and dies in an uneven rhythm, the smoke grows. */
export const Fire9: React.FC<{ g: number }> = ({ g }) => {
  const s = T(9), f = g - s.from, dur = s.to - s.from;
  if (f < 0 || f > dur + 4) return null;
  const n = 6, N = nat(n), base = part(n, "flame").base as number[], wr = part(n, "worry");
  const I = [s.cues.i1, s.cues.i2, s.cues.i3, s.cues.i4, s.cues.i5];
  const pw = Math.min(1.08, 0.13 + Math.max(...I.map((t) => (f >= t ? Math.exp(-(f - t) / 12) * ramp(f, t, t + 2) : 0))));
  const jolt = I.reduce((a, t) => a + hit(f, t, 8), 0);
  const c = cam(1.1 + 0.025 * jolt, mix(0.56, 0.6, ramp(f, 0, dur)), 0.53);
  const blink = f < 4 ? [0.6, 1, 0.75, 1][Math.floor(f)] : 1;
  const bx = base[0] * N.w, by = base[1] * N.h;
  const sm = 0.12 + 0.88 * ramp(f, 6, dur - 10);
  return (
    <Stage n={n} c={c} opacity={blink * (1 - ramp(f, dur - 2, dur + 4))}>
      <Layer n={n} name="smoke" opacity={sm} origin={[0.83, 0.6]} transform={`translateY(${-Math.sin(g * 0.06) * 10}px) scale(${1 + 0.03 * Math.sin(g * 0.045)}, ${0.9 + 0.1 * sm})`} />
      <Puffs x={bx} y={by - 0.2 * N.h} f={g} amount={Math.min(1, I.reduce((a, t) => a + hit(f, t + 7, 34), 0)) * 0.9} size={N.w * 0.07} rise={N.h * 0.3} drift={N.w * 0.04} seed={3} />
      <Fire n={n} f={g} power={pw} seed={7} sparks={pw * 0.7} />
      {I.map((t, i) => {
        const v = ramp(f, t - 6, t, easeIn);
        return (
          <React.Fragment key={i}>
            {v > 0 && v < 1 ? <Glow x={mix(1.06, base[0], v) * N.w} y={(mix(0.56 + 0.05 * rnd(i), base[1] - 0.06, v) - 0.05 * Math.sin(Math.PI * v)) * N.h} r={N.w * 0.05} a={0.95} /> : null}
            <Glow x={bx} y={by - 0.07 * N.h} r={N.w * (0.12 + 0.2 * ramp(f, t, t + 8, easeExpo))} a={hit(f, t, 9) * 0.85} colour="252,255,150" />
            <Burst x={bx} y={by - 0.06 * N.h} f={f} at={t} reach={N.w * 0.15} n={7} size={N.w * 0.014} len={12} seed={i * 3} up={0.5} />
          </React.Fragment>
        );
      })}
      <Layer n={n} name="worry" origin={[wr.x + wr.w / 2, wr.y + wr.h]} transform={`rotate(${Math.sin(g * 0.33) * 5}deg) translateY(${Math.sin(g * 0.21) * 9}px) scale(${1 + 0.06 * Math.sin(g * 0.4)})`} />
    </Stage>
  );
};

/** S10 불연성 — does not burn, whatever you do: light is thrown at him and dies on him; the flame sinks, the colour drains. */
export const Fire10: React.FC<{ g: number }> = ({ g }) => {
  const s = T(10), f = g - s.from, dur = s.to - s.from;
  if (f < -3 || f > dur + 5) return null;
  const n = 7, N = nat(n), base = part(n, "flame").base as number[];
  const TH = [s.cues.t1, s.cues.t2, s.cues.t3];
  const ex = ramp(f, dur - 3, dur + 5, easeIn), d = ramp(f, s.cues.a - 10, dur);
  const c = camMix(cam(1.26, 0.6, 0.58), cam(1, 0.5, 0.5), ramp(f, 0, dur, easeOut));
  const pw = mix(1.7, 0.6, ramp(f, 14, dur)) + TH.reduce((a, t) => a + 0.25 * hit(f, t - 3, 8), 0);
  const F = [base[0], base[1] - 0.09], B = [0.47, 0.56];
  return (
    <Stage n={n} c={c} dy={ex * 1500} opacity={ramp(f, -3, 4)} filter={`saturate(${mix(1, 0.4, d)}) brightness(${mix(1, 0.965, d)})`}>
      <Layer n={n} name="smoke" opacity={0.95} origin={[0.8, 0.7]} transform={`translateY(${-Math.sin(g * 0.05) * 9}px) scale(${1 + 0.025 * Math.sin(g * 0.04)}, ${1 + 0.03 * Math.sin(g * 0.031)})`} />
      <Puffs x={base[0] * N.w} y={(base[1] - 0.14) * N.h} f={g} amount={0.5} size={N.w * 0.05} rise={N.h * 0.34} drift={N.w * 0.02} seed={11} n={6} />
      <Fire n={n} f={g} power={pw} light={Math.min(1, pw * 0.6)} seed={9} sparks={pw * 0.35} />
      {TH.map((t, i) => {
        const v = ramp(f, t, t + 11, easeInOut), dead = ramp(f, t + 11, t + 25);
        if (f < t || dead >= 1) return null;
        const x = mix(F[0], B[0] + 0.04 * i, v) * N.w, y = (mix(F[1], B[1], v) - 0.14 * Math.sin(Math.PI * v) + 0.2 * dead * dead) * N.h;
        return (
          <React.Fragment key={i}>
            <Glow x={x} y={y} r={N.w * 0.06 * (1 - 0.4 * dead)} a={0.95 * (1 - dead)} colour={dead > 0 ? "170,166,170" : "240,250,40"} />
            {dead <= 0 ? <Glow x={x} y={y} r={N.w * 0.025} a={1} colour="255,255,235" /> : null}
            <Burst x={(B[0] + 0.04 * i) * N.w} y={B[1] * N.h} f={f} at={t + 11} reach={N.w * 0.09} n={6} size={N.w * 0.012} len={14} seed={i * 5} colour="#B5B1B4" up={-0.5} />
          </React.Fragment>
        );
      })}
    </Stage>
  );
};

/** S11 소화성 — puts out other people's fire: the camera follows the water, the flame dies, lime turns to grey smoke. */
export const Fire11: React.FC<{ g: number }> = ({ g }) => {
  const s = T(11), f = g - s.from, dur = s.to - s.from;
  if (f < -4 || f >= dur) return null;
  const n = 8, N = nat(n), base = part(n, "flame").base as number[];
  const HIT = s.cues.hit;
  const en = ramp(f, -4, 8, easeExpo);
  let c = camMix(cam(1.5, 0.66, 0.5), cam(1.34, 0.31, 0.7), ramp(f, s.cues.a - 8, HIT - 2, easeInOut));
  c = camMix(c, cam(1, 0.5, 0.5), ramp(f, HIT + 10, dur - 3, easeInOut));
  const kill = ramp(f, HIT, HIT + 7, easeOut), k2 = ramp(f, HIT, HIT + 20);
  const pw = (1.06 + 0.05 * Math.sin(g * 0.6)) * (1 - kill) * (f > HIT ? 0.8 + 0.2 * Math.sin(f * 3) : 1);
  const sh = hit(f, HIT, 11) * 22;
  const L = [0.435, 0.655], F = [0.275, 0.8];
  const bx = base[0] * N.w, by = base[1] * N.h;
  return (
    <Stage n={n} c={c} dx={(1 - en) * 800 + sh * Math.sin(f * 2.3)} dy={-(1 - en) * 1100 + sh * 0.7 * Math.cos(f * 3.1)} filter={`saturate(${mix(1, 0.32, k2)}) brightness(${mix(1, 0.97, k2)})`}>
      <Layer n={n} name="smoke" opacity={ramp(f, HIT + 1, HIT + 18)} origin={[0.18, 0.62]} transform={`translateY(${mix(40, 0, ramp(f, HIT, HIT + 24, easeOut)) - Math.sin(g * 0.05) * 8}px) scale(${mix(0.8, 1, ramp(f, HIT, HIT + 24, easeOut))})`} />
      <Fire n={n} f={g} power={pw} light={(1 - kill) * 1} seed={11} sparks={f > HIT ? (1 - k2) * 0.7 : 0.8} grey={ramp(f, HIT, HIT + 3)} />
      <Puffs x={bx} y={by - 0.1 * N.h} f={g} amount={hit(f, HIT, 46) * 0.7 + 0.3 * ramp(f, HIT + 20, HIT + 30)} size={N.w * 0.085} rise={N.h * 0.36} drift={-N.w * 0.03} seed={5} n={10} tone="168,163,168" />
      <Burst x={bx} y={by - 0.08 * N.h} f={f} at={HIT} reach={N.w * 0.24} n={16} size={N.w * 0.02} len={20} colour="#C4C0C3" up={0.5} />
      <Burst x={bx + 0.03 * N.w} y={by - 0.05 * N.h} f={f} at={HIT + 1} reach={N.w * 0.16} n={9} size={N.w * 0.013} len={14} seed={7} colour="#F3F8FB" up={0.8} />
      {Array.from({ length: 12 }, (_, i) => {
        const per = 13, u = (((f + i * (per / 12)) % per) + per) % per / per;
        const a = ramp(f, 2, 8) * (1 - ramp(f, HIT + 6, HIT + 16)) * Math.sin(Math.PI * u);
        return <Drop key={i} x={(mix(L[0], F[0], u) + (rnd(i) - 0.5) * 0.035) * N.w} y={(mix(L[1], F[1], u) + 0.05 * u * u + (rnd(i + 3) - 0.5) * 0.02) * N.h} size={N.w * (0.012 + 0.01 * rnd(i + 7))} a={a * 0.9} rot={48} colour="#FBFDFF" />;
      })}
    </Stage>
  );
};
