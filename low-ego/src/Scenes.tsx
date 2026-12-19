import React from "react";
import { Img, staticFile } from "remotion";
import { RING, S, nat, spoken } from "./data";
import { Backing, Cam, Glow, Patch, Stage, cam, camMix, cover, onScreen, winMask } from "./components/Stage";
import { Words } from "./components/Type";
import { H, INK, KR, LIME, LIME_RGB, TX, W, WHITE, WIN, easeExpo, easeInOut, easeOut, hit, mix, ramp, rnd, spring } from "./theme";

const MASK = winMask();
type G = { g: number };
/** graphics over the picture, in screen pixels, kept in the picture's window */
const Over: React.FC<{ children: React.ReactNode; opacity?: number }> = ({ children, opacity = 1 }) =>
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, opacity, WebkitMaskImage: MASK, maskImage: MASK, overflow: "visible" }}>{children}</svg>;
const Ring: React.FC<{ p: number[]; g: number; at: number; len?: number; r0?: number; r1?: number; w?: number; colour?: string; a?: number }> = ({ p, g, at, len = 24, r0 = 20, r1 = 260, w = 7, colour = LIME, a = 0.9 }) => {
  const t = ramp(g, at, at + len, easeOut);
  return t <= 0 || t >= 1 ? null : <circle cx={p[0]} cy={p[1]} r={mix(r0, r1, t)} fill="none" stroke={colour} strokeWidth={w * (1 - 0.6 * t)} opacity={a * (1 - t)} />;
};
const zoomAt = (c: Cam, z: number, fx: number, fy: number): Cam => ({ w: c.w * z, cx: fx - (fx - c.cx) / z, cy: fy - (fy - c.cy) / z });
/** the lime cut: a round-ended band crosses the window and the picture changes under it */
export const Wipe: React.FC<{ g: number; at: number; dir?: number }> = ({ g, at, dir = 1 }) => {
  const p = ramp(g, at - 7, at + 8);
  if (p <= 0 || p >= 1) return null;
  const x = mix(-2100, 1500, p);
  return (
    <div style={{ position: "absolute", left: 0, top: WIN[0], width: W, height: WIN[1] - WIN[0], overflow: "hidden", transform: dir < 0 ? "scaleX(-1)" : undefined }}>
      <div style={{ position: "absolute", left: x - 90, top: -200, width: 1700, height: WIN[1] - WIN[0] + 400, borderRadius: 500, background: "#E9FF99", transform: "skewX(-14deg)" }} />
      <div style={{ position: "absolute", left: x, top: -200, width: 1700, height: WIN[1] - WIN[0] + 400, borderRadius: 500, background: LIME, transform: "skewX(-14deg)" }} />
    </div>
  );
};
/** a sweep of light over the cut: bright in the middle, so the change of picture happens inside it */
export const Sweep: React.FC<{ g: number; at: number }> = ({ g, at }) => {
  const p = ramp(g, at - 8, at + 9);
  return p <= 0 || p >= 1 ? null : <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, WebkitMaskImage: MASK, maskImage: MASK, background: `linear-gradient(105deg, rgba(255,255,255,0) ${p * 260 - 150}%, rgba(255,255,255,1) ${p * 260 - 80}%, rgba(255,255,255,1) ${p * 260 - 60}%, rgba(255,255,255,0) ${p * 260 + 10}%)` }} />;
};
/** a flash that opens from a point (match cut, light) */
export const Flash: React.FC<{ g: number; at: number; colour?: string; y?: number }> = ({ g, at, colour = "255,255,255", y = 520 }) => {
  const k = g < at ? ramp(g, at - 4, at) : hit(g, at, 12);
  return k <= 0.004 ? null : <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, WebkitMaskImage: MASK, maskImage: MASK, background: `radial-gradient(circle at 50% ${y}px, rgba(${colour},1) 0%, rgba(${colour},0.9) 40%, rgba(${colour},0.6) 100%)`, opacity: k }} />;
};
/** LOW EGO. (white) HIGH GROWTH. (lime) on a dark card: the two lines land at their frames */
const Card: React.FC<{ g: number; at: number; a1: number; a2: number; out?: number }> = ({ g, at, a1, a2, out = 1e9 }) => {
  const v = spring(g, at, 0.2), o = 1 - ramp(g, out - 6, out), line = (text: string, t0: number, y: number, col: string) => {
    // each line rises out of its own slot (mask reveal) and never leaves the card
    const k = ramp(g, t0, t0 + 8, easeExpo);
    return <div style={{ position: "absolute", left: 0, width: 834, top: y, height: 120, overflow: "hidden" }}><div style={{ textAlign: "center", fontFamily: KR, fontSize: 102, fontWeight: 800, letterSpacing: "0.01em", lineHeight: "120px", whiteSpace: "nowrap", color: col, opacity: Math.min(1, k * 2), transform: `translateY(${mix(118, 0, k)}px) scale(${1 + 0.025 * hit(g, t0 + 7, 10)})` }}>{text}</div></div>;
  };
  return v <= 0.01 || o <= 0.003 ? null : (
    <div style={{ position: "absolute", left: 96, top: 1268, width: 834, height: 296, borderRadius: 48, overflow: "hidden", background: INK, boxShadow: "0 24px 60px rgba(23,23,23,0.28)", opacity: Math.min(1, v * 1.8) * o, transform: `scale(${mix(0.86, 1, Math.min(1.04, v))})` }}>
      {line("LOW EGO.", a1, 30, WHITE)}
      {line("HIGH GROWTH.", a2, 150, LIME)}
    </div>
  );
};

/** S01 — I could be wrong: a fast push in; the question mark pulses. Picture and words from the first frames. */
export const Scene1: React.FC<G> = ({ g }) => {
  const s = S(1), v = spoken(1), N = nat(1);
  if (g >= s.to) return null;
  const push = ramp(g, 0, 16, easeExpo), c = camMix(cam(1080, 0.5, 0.44), cam(1290 + 50 * ramp(g, 16, s.to), 0.53, 0.39), push), k = hit(g, v[1][0], 20), p = 0.5 + 0.5 * Math.sin(g * 0.42);
  return (
    <>
      <Backing n={1} c={c} />
      <Stage n={1} c={c}>
        <Glow x={0.77 * N.w} y={0.25 * N.h} r={N.w * (0.24 + 0.05 * p + 0.08 * k)} a={0.22 + 0.16 * p + 0.4 * k} />
        <Patch n={1} mask="radial-gradient(ellipse 19% 22% at 77% 26%, #000 60%, transparent 100%)" transform={`scale(${1 + 0.05 * p + 0.16 * k}) rotate(${5 * k}deg)`} origin={[0.77, 0.28]} />
      </Stage>
      <Over><Ring p={onScreen(1, c, 0.77, 0.25)} g={g} at={v[1][0]} r0={80} r1={420} w={11} /></Over>
      <Words text="내가" at={v[0]} g={g} y={1338} size={112} />
      <Words text="{틀릴 수도} 있어." at={v[1]} g={g} y={1482} size={112} />
    </>
  );
};

/** S02 — the crown: seen from below, and the camera slowly backs away from all that confidence. */
export const Scene2: React.FC<G> = ({ g }) => {
  const s = S(2), N = nat(2);
  if (g < s.from || g >= s.to) return null;
  const t = ramp(g, s.from, s.to), c = cover(camMix(cam(1440, 0.52, 0.3), cam(1170, 0.5, 0.45), easeInOut(t)), 34), fl = Math.sin(g * 0.085);
  return (
    <>
      <Backing n={2} c={c} />
      <Stage n={2} c={c} tilt={[mix(15, 6, t), 0, 0]}>
        <Glow x={0.52 * N.w} y={0.14 * N.h} r={N.w * (0.26 + 0.03 * fl)} a={0.26 + 0.1 * fl} />
        <Patch n={2} mask="radial-gradient(ellipse 25% 13% at 52% 14.5%, #000 62%, transparent 100%)" transform={`translateY(${fl * 7 - 4}px) rotate(${Math.sin(g * 0.061) * 1.6}deg) scale(1.035)`} origin={[0.52, 0.16]} />
      </Stage>
    </>
  );
};

/** S03 — the crown breaks: cut on the crown itself, a snap zoom to the pieces, a shake, lime splinters. */
export const Scene3: React.FC<G> = ({ g }) => {
  const s = S(3), v = spoken(3), N = nat(3);
  if (g < s.from || g >= s.to) return null;
  const snap = ramp(g, s.from + 2, s.from + 12, easeExpo), back = ramp(g, s.from + 40, s.to, easeInOut), k = hit(g, s.from + 3, 14), idea = v[2][1];
  const c = cover(camMix(camMix(cam(1190, 0.42, 0.48), cam(1400, 0.6, 0.36), snap), cam(1190, 0.52, 0.44), back), 24), P = onScreen(3, c, 0.5, 0.2);
  return (
    <>
      <Backing n={3} c={c} />
      <Stage n={3} c={c} dx={18 * k * Math.sin(g * 2.8)} dy={13 * k * Math.cos(g * 3.5)}>
        <Glow x={0.66 * N.w} y={0.3 * N.h} r={N.w * 0.34} a={0.3 * hit(g, s.from + 2, 26) + 0.3 * hit(g, idea, 26)} />
      </Stage>
      <Over>
        {Array.from({ length: 30 }, (_, i) => { const a = -0.9 + rnd(i) * 2.6, sp = 240 + 620 * rnd(i + 3), tt = Math.max(0, g - s.from - 2 - rnd(i + 9) * 5), d = sp * (1 - Math.exp(-tt / 14)), x = P[0] + Math.cos(a) * d, y = P[1] + Math.sin(a) * d + 0.16 * tt * tt, sz = 9 + 20 * rnd(i + 5); return tt <= 0 ? null : <rect key={i} x={x - sz / 2} y={y - sz / 2} width={sz} height={sz * (0.6 + 0.6 * rnd(i + 7))} rx={3} fill={i % 4 ? LIME : WHITE} opacity={Math.max(0, 1 - tt / 46)} transform={`rotate(${tt * (8 + 12 * rnd(i + 2)) * (i % 2 ? 1 : -1)} ${x} ${y})`} />; })}
        <Ring p={P} g={g} at={s.from + 2} len={22} r0={60} r1={520} w={12} /><Ring p={onScreen(3, c, 0.4, 0.5)} g={g} at={idea} len={26} r0={120} r1={560} w={10} />
      </Over>
    </>
  );
};

/** S04 — two people talking: the camera travels from the one who speaks to the one who listens; the idea glows. */
export const Scene4: React.FC<G> = ({ g }) => {
  const s = S(4), N = nat(4);
  if (g < s.from || g >= s.to) return null;
  const t = easeInOut(ramp(g, s.from + 8, s.to - 10)), c = cover(cam(1460, mix(0.33, 0.69, t), mix(0.42, 0.46, t)), 22), p = 0.5 + 0.5 * Math.sin((g - s.from) * 0.2);
  return (
    <>
      <Backing n={4} c={c} />
      <Stage n={4} c={c} tilt={[0, mix(-3, 3, t), 0]}>
        <Glow x={0.3 * N.w} y={0.2 * N.h} r={N.w * (0.2 + 0.05 * p)} a={0.25 + 0.3 * p} colour="255,255,225" />
        <Patch n={4} mask="radial-gradient(ellipse 10% 9% at 30% 19%, #000 55%, transparent 100%)" filter={`brightness(${1.05 + 0.2 * p})`} transform={`scale(${1 + 0.05 * p})`} origin={[0.3, 0.2]} />
      </Stage>
    </>
  );
};

/** S05 — holding on to being wrong: the arrows go round slower and slower, the colour drains, and it all stops. */
export const Scene5: React.FC<G> = ({ g }) => {
  const s = S(5), v = spoken(5), N = nat(5);
  if (g < s.from || g >= s.to) return null;
  const stop = v[2][1], t = ramp(g, s.from, s.to), c = cover(camMix(cam(1110, 0.52, 0.47), cam(1200, 0.56, 0.44), easeInOut(t)), 6);
  const turn = 1080 * easeOut(ramp(g, s.from - 30, stop + 4)), grey = ramp(g, stop - 26, stop + 4), k = hit(g, stop + 2, 10);
  const img: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: N.w, height: N.h }, front = `url(${staticFile(RING.front)})`;
  return (
    <>
      <Backing n={5} c={c} opacity={1 - 0.5 * grey} />
      <Stage n={5} c={c} plate={RING.plate} filter={`saturate(${1 - 0.72 * grey}) brightness(${1 - 0.07 * grey})`} dx={5 * k * Math.sin(g * 3)}>
        <div style={{ ...img, WebkitMaskImage: front, maskImage: front, WebkitMaskSize: "100% 100%", maskSize: "100% 100%" }}>
          <Img src={staticFile(RING.ring)} style={{ ...img, transformOrigin: `${RING.pivot[0] * 100}% ${RING.pivot[1] * 100}%`, transform: `rotate(${turn}deg)` }} />
        </div>
      </Stage>
      {g >= s.caps[1].from - 1 ? <Words text="성장은 {멈추기} 시작해." at={v[2]} g={g} y={1410} size={88} colour={grey >= 1 && g > stop + 8 ? "#5E5E59" : INK} markColour={g > stop + 8 ? "#CFCFCB" : LIME} scale={1 + 0.03 * k} /> : null}
    </>
  );
};

/** S06 — the piece that fits: colour and light come back; a push in on the lime piece, and light spreads where it joins. */
export const Scene6: React.FC<G> = ({ g }) => {
  const s = S(6), v = spoken(6), N = nat(6);
  if (g < s.from || g >= s.to) return null;
  const back = ramp(g, s.from, s.from + 30), join = v[3][1], k = hit(g, join, 30), c = cover(camMix(cam(1100, 0.5, 0.46), cam(1480, 0.6, 0.5), easeInOut(ramp(g, s.from, s.to - 20))), 6), P = onScreen(6, c, 0.67, 0.5);
  return (
    <>
      <Backing n={6} c={c} opacity={mix(0.5, 1, back)} />
      <Stage n={6} c={c} filter={`saturate(${mix(0.28, 1, back) + 0.15 * k}) brightness(${mix(0.93, 1, back) + 0.08 * k})`}>
        <Glow x={0.67 * N.w} y={0.5 * N.h} r={N.w * (0.2 + 0.2 * k)} a={0.18 + 0.5 * k} />
        <Patch n={6} mask="radial-gradient(ellipse 15% 12% at 67% 49%, #000 58%, transparent 100%)" filter={`brightness(${1 + 0.15 * k})`} transform={`scale(${1 + 0.06 * k})`} origin={[0.67, 0.5]} opacity={k > 0 ? 1 : 0} />
      </Stage>
      <Over>
        {[0, 6, 12].map((d, i) => <Ring key={i} p={P} g={g} at={join + d} len={30} r0={60} r1={520 + i * 120} w={11 - i * 2} colour={i === 1 ? WHITE : LIME} />)}
        {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, e = ramp(g, join, join + 22, easeExpo), o = hit(g, join, 30); return o <= 0 ? null : <line key={i} x1={P[0] + Math.cos(a) * 120} y1={P[1] + Math.sin(a) * 120} x2={P[0] + Math.cos(a) * (120 + 360 * e)} y2={P[1] + Math.sin(a) * (120 + 360 * e)} stroke={i % 2 ? LIME : WHITE} strokeWidth={8} strokeLinecap="round" opacity={0.85 * o} />; })}
      </Over>
    </>
  );
};

/** S07 — uphill: the camera rises with him. LOW EGO. HIGH GROWTH. — on the top of the music. */
export const Scene7: React.FC<G> = ({ g }) => {
  const s = S(7), v = spoken(7), N = nat(7);
  if (g < s.from || g >= s.to) return null;
  const up = easeInOut(ramp(g, s.from - 6, s.from + 66)), t = ramp(g, s.from, s.to), c = cover(camMix(cam(1270, 0.46, 0.55), cam(1200, 0.47, 0.42), up), 26), k = hit(g, v[1][0], 26);
  return (
    <>
      <Backing n={7} c={c} />
      <Stage n={7} c={c} tilt={[mix(10, 0, up), mix(-4, 3, t), 0]}>
        <Glow x={0.72 * N.w} y={0.42 * N.h} r={N.w * (0.4 + 0.2 * k)} a={0.25 + 0.45 * k} colour="255,250,210" />
      </Stage>
      <Over>{Array.from({ length: 16 }, (_, i) => { const u = (((g - s.from) * (0.008 + 0.008 * rnd(i)) + rnd(i + 4)) % 1); return <circle key={i} cx={80 + rnd(i + 1) * 920} cy={1180 - u * 760} r={4 + 9 * rnd(i + 2)} fill={i % 3 ? "#FFFFFF" : LIME} opacity={0.7 * Math.sin(Math.PI * u)} />; })}</Over>
      <Card g={g} at={v[0][0] - 5} a1={v[0][0]} a2={v[1][0]} out={s.to} />
    </>
  );
};

/** S08 — growth: arms wide under the rising arrow, lime light fills the screen; then the card once more, and it stays. */
export const Scene8: React.FC<G> = ({ g }) => {
  const s = S(8), N = nat(8), card = s.card ?? s.to;
  if (g < s.from) return null;
  const t = ramp(g, s.from, s.to), c = cover(camMix(cam(1100, 0.5, 0.5), cam(1220, 0.52, 0.45), easeInOut(t)), 6), light = ramp(g, s.from + 10, card, easeInOut), k = hit(g, card, 26), A = onScreen(8, c, 0.8, 0.14);
  return (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: `radial-gradient(circle at 70% 620px, rgba(${LIME_RGB},0.5) 0%, rgba(${LIME_RGB},0.22) 45%, rgba(${LIME_RGB},0.06) 100%)`, opacity: light }} />
      <Backing n={8} c={c} opacity={1 - 0.6 * light} />
      <Stage n={8} c={c} tilt={[mix(5, 0, t), 0, 0]} filter={`brightness(${1 + 0.03 * light + 0.08 * k})`}>
        <Glow x={0.72 * N.w} y={0.3 * N.h} r={N.w * (0.26 + 0.08 * light + 0.06 * k)} a={0.1 + 0.06 * light + 0.14 * k} />
      </Stage>
      <Over>
        {Array.from({ length: 18 }, (_, i) => { const a = Math.PI * (0.25 + (i / 18) * 1.5), e = ramp(g, s.from + 16 + i, s.from + 60 + i, easeExpo); return e <= 0 ? null : <line key={i} x1={A[0] + Math.cos(a) * 90} y1={A[1] + Math.sin(a) * 90} x2={A[0] + Math.cos(a) * (90 + 1100 * e * light)} y2={A[1] + Math.sin(a) * (90 + 1100 * e * light)} stroke={i % 3 ? LIME : WHITE} strokeWidth={5} strokeLinecap="round" opacity={0.35 * (0.6 + 0.4 * Math.sin(g * 0.2 + i))} />; })}
        <Ring p={A} g={g} at={s.from + 12} len={36} r0={60} r1={700} w={12} /><Ring p={onScreen(8, c, 0.45, 0.5)} g={g} at={card} len={34} r0={120} r1={900} w={14} />
      </Over>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, WebkitMaskImage: MASK, maskImage: MASK, background: `radial-gradient(circle at 86% 420px, rgba(${LIME_RGB},0.3) 0%, rgba(${LIME_RGB},0.08) 34%, rgba(${LIME_RGB},0) 60%)`, opacity: 0.3 * light }} />
      <Card g={g} at={card - 3} a1={card} a2={card + 9} />
    </>
  );
};
export { TX };
