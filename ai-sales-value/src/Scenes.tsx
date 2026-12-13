import React from "react";
import { BEAT, S, nat, points } from "./data";
import { Burst, Glow, Layer, Motes, Ring, Stage, Swell, cam, camMix, onScreen, windowMask, zoomAt } from "./components/Stage";
import { Slam } from "./components/Type";
import { CX, INK, KR, LIME, LIME_RGB, SAFE, WIN, easeExpo, easeIn, easeInOut, easeOut, hit, mix, pulse, ramp, rnd, spring, wobble } from "./theme";

/** a point u (0–1) along a path of points, by length */
const along = (pts: number[][], u: number) => {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = Math.min(0.9999, Math.max(0, u)) * seg.reduce((a, b) => a + b, 0);
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i]) return [mix(pts[i][0], pts[i + 1][0], d / seg[i]), mix(pts[i][1], pts[i + 1][1], d / seg[i])];
    d -= seg[i];
  }
  return pts[pts.length - 1];
};

/** S01 — connecting people. A light runs down each lime line; when both arrive, the connection lights up. */
export const Scene1: React.FC<{ g: number }> = ({ g }) => {
  const s = S(1);
  if (g > s.to + 3) return null;
  const N = nat(1), TR = s.cues.travel, DONE = s.cues.done, P = points(1);
  const ex = ramp(g, s.to - 7, s.to + 3, easeIn);
  let c = cam(mix(720, 800, ramp(g, 0, s.to, easeOut)) * (1 + 0.035 * hit(g, DONE, 12)), 0.5, mix(0.5, 0.52, ramp(g, 0, s.to)));
  c = zoomAt(c, 1 + 2.6 * ex, 0.517, 0.655);
  const u = ramp(g, TR, DONE, easeInOut);
  const beat = pulse(g, DONE + BEAT, s.to);
  const paths = [
    [[0.165, 0.505], [0.2, 0.455], [0.27, 0.44], [0.35, 0.465], [0.415, 0.52], [0.45, 0.59], P[0]],
    [[0.87, 0.505], [0.835, 0.455], [0.765, 0.44], [0.685, 0.465], [0.62, 0.52], [0.585, 0.59], P[1]],
  ];
  return (
    <Stage n={1} c={c}>
      <Layer n={1} name="light" opacity={g < DONE ? 0.08 + 0.14 * u : 0.86 + 0.14 * beat} />
      <Layer n={1} name="rays" opacity={g >= DONE ? 1 : 0} origin={[0.475, 0.27]} transform={`scale(${spring(g, DONE, 0.4) * (1 + 0.07 * beat)})`} />
      {P.map((p, i) => (
        <React.Fragment key={i}>
          <Glow x={p[0] * N.w} y={p[1] * N.h} r={N.w * (0.1 + 0.26 * ramp(g, DONE, DONE + 12, easeExpo))} a={hit(g, DONE, 18) * 0.95 + 0.25 * beat} colour="246,255,150" />
          <Ring x={p[0] * N.w} y={p[1] * N.h} r={N.w * (0.05 + 0.34 * ramp(g, DONE + i * 3, DONE + 20 + i * 3, easeOut))} a={hit(g, DONE + i * 3, 20) * 0.85} width={12} />
          <Burst x={p[0] * N.w} y={p[1] * N.h} g={g} at={DONE} reach={N.w * 0.3} n={10} size={N.w * 0.022} len={20} seed={i * 7} />
          {u > 0 && u < 1 ? (
            <>
              {[0.04, 0.08, 0.12, 0.16, 0.2].map((d, k) => { const q = along(paths[i], u - d); return <Glow key={k} x={q[0] * N.w} y={q[1] * N.h} r={N.w * (0.034 - 0.004 * k)} a={0.75 - 0.13 * k} />; })}
              <Glow x={along(paths[i], u)[0] * N.w} y={along(paths[i], u)[1] * N.h} r={N.w * 0.075} a={1} />
              <Glow x={along(paths[i], u)[0] * N.w} y={along(paths[i], u)[1] * N.h} r={N.w * 0.03} a={1} colour="255,255,240" />
            </>
          ) : null}
        </React.Fragment>
      ))}
    </Stage>
  );
};

/** S02 — the network. The camera pulls out; the light spreads from the middle and the connection points come on
 *  one after the other; a lime band carries HUMAN NETWORK. */
export const Scene2: React.FC<{ g: number }> = ({ g }) => {
  const s = S(2);
  if (g < s.from - 3 || g > s.to + 7) return null;
  const N = nat(2), P = points(2), LIGHTS = s.cues.lights, TYPE = s.cues.type, STEP = 7;
  const out = ramp(g, s.to - 6, s.to + 6, easeIn);
  const c0 = camMix(cam(1800, 0.51, 0.56), cam(1130, 0.5, 0.53), ramp(g, s.from - 3, s.from + 84, easeOut));
  const c = { ...c0, w: c0.w - 50 * ramp(g, s.from + 84, s.to) + 16 * hit(g, TYPE, 10) };
  const O = [0.51, 0.6];
  const dist = (p: number[]) => Math.hypot((p[0] - O[0]) * N.w, (p[1] - O[1]) * N.h);
  // the light reaches every connection point exactly when it comes on
  const keys: [number, number][] = [[LIGHTS - 8, N.w * 0.1], ...P.map((p, i): [number, number] => [LIGHTS + i * STEP, dist(p) + N.w * 0.09])];
  let R = keys[keys.length - 1][1] + ramp(g, keys[keys.length - 1][0], keys[keys.length - 1][0] + 20) * N.h;
  for (let i = 1; i < keys.length; i++) if (g <= keys[i][0]) { R = mix(Math.max(keys[i - 1][1], i > 1 ? keys[i - 2][1] : 0), keys[i][1], ramp(g, keys[i - 1][0], keys[i][0])); break; }
  if (g <= keys[0][0]) R = keys[0][1];
  const lp = { x: 0, y: 0 };                                   // the light layer covers the whole picture
  const band = ramp(g, TYPE - 1, TYPE + 8, easeExpo);
  const text = "HUMAN NETWORK";
  return (
    <>
      <Stage n={2} c={c} dx={out * 1300} filter={out > 0.01 ? `blur(${out * 9}px)` : undefined}>
        <Layer n={2} name="light" mask={`radial-gradient(circle at ${(O[0] - lp.x) * N.w}px ${(O[1] - lp.y) * N.h}px, #000 ${R * 0.72}px, transparent ${R}px)`} />
        {P.map((p, i) => {
          const t = LIGHTS + i * STEP;
          return (
            <React.Fragment key={i}>
              <Glow x={p[0] * N.w} y={p[1] * N.h} r={N.w * (0.035 + 0.075 * ramp(g, t, t + 10, easeExpo))} a={hit(g, t, 16) * 0.95} colour="250,255,170" />
              <Ring x={p[0] * N.w} y={p[1] * N.h} r={N.w * (0.02 + 0.1 * ramp(g, t, t + 16, easeOut))} a={hit(g, t, 16) * 0.8} width={7} />
            </React.Fragment>
          );
        })}
        <Ring x={O[0] * N.w} y={O[1] * N.h} r={N.w * (0.1 + 0.9 * ramp(g, TYPE, TYPE + 24, easeOut))} a={hit(g, TYPE, 24) * 0.6} width={14} />
      </Stage>
      {g >= TYPE - 1 ? (
        <div style={{ position: "absolute", left: -60, top: 1272, width: 1200, height: 116, background: LIME, transform: `translateX(${-(1 - band) * 1300 + out * 1400}px) rotate(-2deg) scale(${1 + 0.02 * pulse(g, TYPE + BEAT, s.to)}, ${1 + 0.07 * pulse(g, TYPE + BEAT, s.to)})`, boxShadow: "0 14px 34px rgba(120,130,0,0.22)" }}>
          <div style={{ position: "absolute", left: 60, width: 2 * CX, top: 0, height: 116, lineHeight: "116px", textAlign: "center", fontFamily: KR, fontWeight: 800, fontSize: 88, letterSpacing: "-0.02em", color: INK, whiteSpace: "pre" }}>
            {[...text].map((ch, i) => { const v = spring(g, TYPE + 3 + i * 0.9, 0.3, 1.3); return <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - Math.min(1, v)) * 40}px) scale(${0.6 + 0.4 * v})`, opacity: Math.min(1, v * 3) }}>{ch}</span>; })}
          </div>
        </div>
      ) : null}
    </>
  );
};

/** S03 — the question. A slow push towards the face; the two bubbles are picked out one after the other; then
 *  everything holds still for half a beat. */
export const Scene3: React.FC<{ g: number }> = ({ g }) => {
  const s = S(3);
  if (g < s.from - 5 || g >= s.to) return null;
  const N = nat(3), A = s.cues.first, B = s.cues.second, MARK = s.cues.mark, STOP = s.cues.stop;
  const gg = Math.min(g, STOP);                                // the hold: nothing moves after STOP
  const en = ramp(g, s.from - 5, s.from + 8, easeExpo);
  const c = camMix(cam(700, 0.5, 0.56), cam(880, 0.5, 0.5), ramp(gg, s.from, STOP, easeInOut));
  const items = [
    { at: A, x: 0.175, y: 0.335, r: 0.172, label: "연결하는 능력", lx: 0.2, ly: 0.452 },
    { at: B, x: 0.72, y: 0.3, r: 0.245, label: "휴먼 네트워크", lx: 0.715, ly: 0.452 },
  ];
  const q = onScreen(3, c, 0.86, 0.535);
  const qv = spring(gg, MARK, 0.45, 1.2);
  return (
    <>
      <Stage n={3} c={c} dx={-(1 - en) * 1300} filter={en < 0.99 ? `blur(${(1 - en) * 9}px)` : undefined}>
        {items.map((it, i) => (
          <React.Fragment key={i}>
            <Glow x={it.x * N.w} y={it.y * N.h} r={it.r * N.w * (1.3 + 0.6 * ramp(gg, it.at, it.at + 12, easeExpo))} a={hit(gg, it.at, 22) * 0.8 + (gg >= it.at ? 0.16 : 0)} />
            <Swell n={3} x={it.x} y={it.y} r={it.r} k={1 + 0.11 * hit(gg, it.at, 16) + (gg >= it.at ? 0.035 : 0)} />
            <Ring x={it.x * N.w} y={it.y * N.h} r={it.r * N.w * (1 + 0.55 * ramp(gg, it.at, it.at + 18, easeOut))} a={hit(gg, it.at, 18) * 0.9} width={12} />
            <Ring x={it.x * N.w} y={it.y * N.h} r={it.r * N.w * 1.06} a={gg >= it.at ? 0.85 * ramp(gg, it.at, it.at + 5) : 0} width={9} />
          </React.Fragment>
        ))}
        <Ring x={0.5 * N.w} y={0.58 * N.h} r={N.w * (0.3 + 0.5 * ramp(gg, MARK, MARK + 14, easeOut))} a={hit(gg, MARK, 14) * 0.6} width={12} />
      </Stage>
      {items.map((it, i) => {
        const p = onScreen(3, c, it.lx, it.ly), v = spring(gg, it.at + 2, 0.32, 1.2);
        return v <= 0 ? null : (
          <div key={i} style={{ position: "absolute", left: p.x, top: p.y, transform: `translate(-50%, -50%) rotate(${i ? 2 : -2}deg) scale(${v})`, background: LIME, borderRadius: 16, padding: "8px 20px 10px", fontFamily: KR, fontWeight: 800, fontSize: 40, letterSpacing: "-0.02em", color: INK, whiteSpace: "nowrap", boxShadow: "0 10px 22px rgba(110,120,0,0.25)" }}>{it.label}</div>
        );
      })}
      {qv > 0 ? (
        <div style={{ position: "absolute", left: q.x - 72, top: q.y - 72, width: 144, height: 144, borderRadius: "50%", background: LIME, transform: `rotate(${10 + wobble(gg, MARK) * 16}deg) scale(${qv})`, boxShadow: "0 12px 26px rgba(110,120,0,0.3)", fontFamily: KR, fontWeight: 800, fontSize: 112, lineHeight: "140px", textAlign: "center", color: INK }}>?</div>
      ) : null}
    </>
  );
};

/** the picture window of S04: the whole safe area, the words stand over the heads */
const WIN4 = { top: SAFE.top, bottom: SAFE.bottom };

/** S04 — SALES. The beat drops, the camera punches in, lime rays burst out behind the words, 영업!!! lands on the
 *  drop and SALES!!! half a beat later, 85 % of the screen wide, with a shock wave. The loudest moment of the film. */
export const Scene4: React.FC<{ g: number }> = ({ g }) => {
  const s = S(4);
  if (g < s.from || g > s.to + 5) return null;
  const DROP = s.cues.drop, SALES = s.cues.sales, HS: [number, number] = [0.53, 0.715];
  const ex = ramp(g, s.to - 8, s.to + 5, easeIn);
  const z = 1 + 0.24 * (1 - ramp(g, DROP, DROP + 9, easeExpo)) + 0.09 * hit(g, SALES, 10) + 0.028 * pulse(g, SALES + BEAT, s.to);
  const c = zoomAt(cam(1080, 0.5, 0.55), z, HS[0], HS[1]);
  const sh = hit(g, SALES, 10) * 16 + hit(g, DROP, 6) * 9;
  const sx = sh * Math.sin(g * 2.7), sy = sh * 0.7 * Math.cos(g * 3.3) + ex * 1700;
  const hp = onScreen(4, c, HS[0], HS[1], WIN4);
  const fan = spring(g, DROP, 0.3) * (1 + 0.1 * hit(g, SALES, 12) + 0.03 * pulse(g, SALES + BEAT, s.to));
  const m = `linear-gradient(to bottom, transparent 0px, transparent ${SAFE.top}px, #000 ${SAFE.top + 46}px, #000 640px, transparent 742px)`;
  const wm = windowMask(WIN4);
  const rays = 18;
  return (
    <>
      <Stage n={4} c={c} win={WIN4} dx={sx} dy={sy} />
      <div style={{ position: "absolute", inset: 0, transform: `translate(${sx}px, ${sy}px)`, opacity: 1 - ramp(g, s.to - 9, s.to - 3) }}>
        {/* lime rays behind the words: they only show above the heads */}
        <div style={{ position: "absolute", inset: 0, WebkitMaskImage: m, maskImage: m }}>
          <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            <g transform={`translate(${hp.x} ${hp.y}) rotate(${(g - DROP) * 0.45}) scale(${fan})`}>
              {Array.from({ length: rays }, (_, i) => {
                const a0 = (i / rays) * Math.PI * 2, wd = (Math.PI / rays) * (0.55 + 0.3 * rnd(i)), R_ = 1700;
                return <polygon key={i} points={`0,0 ${Math.cos(a0 - wd) * R_},${Math.sin(a0 - wd) * R_} ${Math.cos(a0 + wd) * R_},${Math.sin(a0 + wd) * R_}`} fill={`rgba(${LIME_RGB},${0.78 + 0.2 * rnd(i + 5)})`} />;
              })}
            </g>
          </svg>
        </div>
        {/* shock waves and sparks from the handshake */}
        <div style={{ position: "absolute", inset: 0, WebkitMaskImage: wm, maskImage: wm }}>
          <Ring x={hp.x} y={hp.y} r={60 + 760 * ramp(g, DROP, DROP + 14, easeOut)} a={hit(g, DROP, 14) * 0.8} width={22} />
          {[0, 4].map((d) => { const u = ramp(g, SALES + d, SALES + d + 18, easeOut); return <Ring key={d} x={hp.x} y={hp.y} r={40 + 1000 * u} a={hit(g, SALES + d, 18)} width={mix(38, 6, u)} />; })}
          <Glow x={hp.x} y={hp.y} r={260 + 500 * ramp(g, SALES, SALES + 10, easeExpo)} a={hit(g, SALES, 14) * 0.9 + hit(g, DROP, 10) * 0.7} colour="246,255,150" />
          <Burst x={hp.x} y={hp.y} g={g} at={SALES} reach={640} n={26} size={24} len={24} up={0.25} />
          <Burst x={hp.x} y={hp.y} g={g} at={DROP} reach={420} n={14} size={18} len={18} seed={9} up={0.25} />
        </div>
        <Slam text={s.words![0]} g={g} at={DROP} y={388} size={170} over={0.12} kick={0.03 * pulse(g, SALES + BEAT, s.to)} opacity={1 - ramp(g, s.to - 9, s.to - 3)} />
        <Slam text={s.words![1]} g={g} at={SALES} y={540} size={231} over={0.16} kick={0.04 * pulse(g, SALES + BEAT, s.to)} opacity={1 - ramp(g, s.to - 9, s.to - 3)} />
      </div>
    </>
  );
};

/** S05 — the value of sales. The camera cranes up from the steps to the ring of people; they light up one after
 *  the other; lime light spreads over the whole screen. */
export const Scene5: React.FC<{ g: number }> = ({ g }) => {
  const s = S(5);
  if (g < s.from - 7) return null;
  const N = nat(5), Bb = points(5, "bubbles"), RING = s.cues.ring, SPREAD = s.cues.spread, FINAL = s.cues.final;
  const en = ramp(g, s.from - 7, s.from + 10, easeExpo);
  const c0 = camMix(cam(900, 0.5, 0.64), cam(700, 0.5, 0.47), ramp(g, s.from, s.from + 82, easeInOut));
  const c = { ...c0, w: c0.w * (1 + 0.02 * hit(g, FINAL, 14)) - 14 * ramp(g, FINAL, s.to) };
  const sp = ramp(g, SPREAD, SPREAD + 50, easeInOut);
  const beat = pulse(g, RING, FINAL + 1);
  return (
    <Stage n={5} c={c} dy={-(1 - en) * 1500}>
      <Glow x={0.5 * N.w} y={0.45 * N.h} r={N.w * (0.5 + 0.6 * sp)} a={0.22 * sp + 0.3 * hit(g, FINAL, 26)} colour="250,255,190" />
      {Bb.map((b, i) => {
        const t = RING + i * 7.5, on = g >= t ? 1 : 0;
        return (
          <React.Fragment key={i}>
            <Glow x={b[0] * N.w} y={b[1] * N.h} r={b[2] * N.w * (1.5 + 0.8 * ramp(g, t, t + 12, easeExpo))} a={hit(g, t, 20) * 0.9 + on * (0.2 + 0.12 * beat)} />
            <Swell n={5} x={b[0]} y={b[1]} r={b[2]} k={1 + 0.14 * hit(g, t, 14) + on * 0.03 * beat + 0.06 * hit(g, FINAL, 16)} />
            <Ring x={b[0] * N.w} y={b[1] * N.h} r={b[2] * N.w * (1 + 0.6 * ramp(g, t, t + 16, easeOut))} a={hit(g, t, 16) * 0.9} width={9} />
          </React.Fragment>
        );
      })}
      <Layer n={5} name="rays" opacity={g >= RING ? 1 : 0} origin={[0.5, 0.345]} transform={`scale(${spring(g, RING, 0.4) * (1 + 0.06 * beat + 0.1 * hit(g, FINAL, 14))})`} />
      {[0, 6].map((d) => <Ring key={d} x={0.5 * N.w} y={0.47 * N.h} r={N.w * (0.2 + 0.85 * ramp(g, FINAL + d, FINAL + d + 26, easeOut))} a={hit(g, FINAL + d, 26) * 0.8} width={16 - d} />)}
      <Motes g={g} amount={0.25 * ramp(g, RING, SPREAD) + 0.75 * sp} x0={0} x1={N.w} y0={0.02 * N.h} y1={0.8 * N.h} size={N.w * 0.012} />
    </Stage>
  );
};
