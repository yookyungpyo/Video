import React from "react";
import { Img, staticFile } from "remotion";
import { S, SCALE, nat, spoken } from "./data";
import { Backing, Cam, Glow, Patch, Stage, cam, camMix, onScreen, winMask } from "./components/Stage";
import { Latin, Pill, Words } from "./components/Type";
import { H, INK, LIME, LIME_RGB, TX, W, WHITE, WIN, easeExpo, easeInOut, easeOut, hit, mix, ramp, rnd, spring } from "./theme";

const MASK = winMask();
type G = { g: number };
/** graphics over the picture, in screen pixels; `inside` keeps them in the picture's window */
const Over: React.FC<{ children: React.ReactNode; inside?: boolean; opacity?: number }> = ({ children, inside = true, opacity = 1 }) =>
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, opacity, WebkitMaskImage: inside ? MASK : undefined, maskImage: inside ? MASK : undefined, overflow: "visible" }}>{children}</svg>;
/** a ring that opens from a point */
const Ring: React.FC<{ p: number[]; g: number; at: number; len?: number; r0?: number; r1?: number; w?: number; colour?: string; a?: number }> = ({ p, g, at, len = 24, r0 = 20, r1 = 260, w = 7, colour = LIME, a = 0.9 }) => {
  const t = ramp(g, at, at + len, easeOut);
  return t <= 0 || t >= 1 ? null : <circle cx={p[0]} cy={p[1]} r={mix(r0, r1, t)} fill="none" stroke={colour} strokeWidth={w * (1 - 0.6 * t)} opacity={a * (1 - t)} />;
};
/** a lime line with a light core that draws itself from a to b (t 0–1) */
const Link: React.FC<{ a: number[]; b: number[]; t: number; w?: number; opacity?: number }> = ({ a, b, t, w = 7, opacity = 1 }) => {
  if (t <= 0.001) return null;
  const x = mix(a[0], b[0], t), y = mix(a[1], b[1], t);
  return <g opacity={opacity}><line x1={a[0]} y1={a[1]} x2={x} y2={y} stroke={LIME} strokeWidth={w} strokeLinecap="round" /><line x1={a[0]} y1={a[1]} x2={x} y2={y} stroke={WHITE} strokeWidth={w * 0.3} strokeLinecap="round" opacity={0.85} /></g>;
};
/** a point where lines meet */
const Node: React.FC<{ p: number[]; v: number; r?: number }> = ({ p, v, r = 15 }) => v <= 0.01 ? null : <g opacity={Math.min(1, v * 1.6)}><circle cx={p[0]} cy={p[1]} r={r * 1.9 * Math.min(1.2, v)} fill={LIME} opacity={0.3} /><circle cx={p[0]} cy={p[1]} r={r * Math.min(1.2, v)} fill={LIME} stroke={WHITE} strokeWidth={r * 0.3} /></g>;
/** the lime cut between two pictures: a round-ended band crosses the window and the picture changes under it */
export const Wipe: React.FC<{ g: number; at: number; dir?: number }> = ({ g, at, dir = 1 }) => {
  const p = ramp(g, at - 7, at + 8);
  if (p <= 0 || p >= 1) return null;
  const x = mix(-2100, 1500, p);
  return (
    <div style={{ position: "absolute", left: 0, top: WIN[0], width: W, height: WIN[1] - WIN[0], overflow: "hidden", transform: dir < 0 ? "scaleX(-1)" : undefined }}>
      <div style={{ position: "absolute", left: x - 90, top: -200, width: 1700, height: WIN[1] - WIN[0] + 400, borderRadius: 500, background: "#E4F78A", transform: "skewX(-14deg)" }} />
      <div style={{ position: "absolute", left: x, top: -200, width: 1700, height: WIN[1] - WIN[0] + 400, borderRadius: 500, background: LIME, transform: "skewX(-14deg)" }} />
    </div>
  );
};
const HEART = "M0 22 C-26 2 -40 -14 -40 -30 C-40 -46 -28 -56 -16 -56 C-8 -56 -2 -51 0 -44 C2 -51 8 -56 16 -56 C28 -56 40 -46 40 -30 C40 -14 26 2 0 22 Z";

/** S01 — the face, then up to the brain: the grey left half, the lime right half. */
export const Scene1: React.FC<G> = ({ g }) => {
  const s = S(1), v = spoken(1), N = nat(1);
  if (g >= s.to) return null;
  const L = v[1][0], R = v[1][1], up = ramp(g, 6, L - 4, easeInOut), wide = ramp(g, L + 6, R + 16, easeInOut);
  const c = camMix(camMix(cam(1800, 0.5, 0.67), cam(1560, 0.5, 0.36), up), cam(1200, 0.5, 0.47), wide);
  const l = hit(g, L, 30), r = hit(g, R, 34), pl = onScreen(1, c, 0.3, 0.2), pr = onScreen(1, c, 0.7, 0.2);
  return (
    <>
      <Backing n={1} c={c} />
      <Stage n={1} c={c} tilt={[mix(6, 0, up), 0, 0]}>
        <Patch n={1} mask="radial-gradient(ellipse 21% 33% at 31% 32%, #000 50%, transparent 100%)" filter={`brightness(${1 + 0.24 * l}) contrast(${1 + 0.1 * l})`} opacity={l > 0 ? 1 : 0} transform={`scale(${1 + 0.03 * l})`} origin={[0.33, 0.45]} />
        <Glow x={0.69 * N.w} y={0.32 * N.h} r={N.w * (0.2 + 0.05 * r)} a={0.34 * r} />
        <Patch n={1} mask="radial-gradient(ellipse 21% 33% at 69% 32%, #000 50%, transparent 100%)" filter={`brightness(${1 + 0.1 * r}) saturate(${1 + 0.3 * r})`} opacity={r > 0 ? 1 : 0} transform={`scale(${1 + 0.035 * r})`} origin={[0.67, 0.45]} />
      </Stage>
      <Over inside={false}>
        <Link a={[250, 462]} b={pl} t={ramp(g, L + 3, L + 12, easeExpo)} w={5} />
        <Link a={[776, 462]} b={pr} t={ramp(g, R + 3, R + 12, easeExpo)} w={5} />
        <Node p={pl} v={spring(g, L + 10)} r={9} /><Node p={pr} v={spring(g, R + 10)} r={9} />
      </Over>
      <Over><Ring p={pl} g={g} at={L} r1={210} colour="#FFFFFF" /><Ring p={pr} g={g} at={R} r1={230} /></Over>
      <Pill x={250} y={418} text="좌뇌" tone="white" v={spring(g, L)} size={58} />
      <Pill x={776} y={418} text="우뇌" tone="lime" v={spring(g, R)} size={58} />
    </>
  );
};

const CHIPS = ["논리", "분석", "계산", "언어"], chipX = (i: number) => TX + (i - 1.5) * 184, CHIP_Y = 1150;
/** S02 — what the left brain does: the bars rise, the line climbs, four words. */
export const Scene2: React.FC<G> = ({ g }) => {
  const s = S(2), v = spoken(2), N = nat(2);
  if (g < s.from || g >= s.to) return null;
  const t = ramp(g, s.from, s.to, easeInOut), c = camMix(cam(1150, 0.5, 0.5), cam(1340, 0.5, 0.47), t);
  const kw = [v[0][1], v[0][2], v[0][3], v[1][0]], at = [[0.2, 0.3], [0.78, 0.25], [0.79, 0.57], [0.47, 0.19]];
  const bars = [[0.105, 0.135, 0.34], [0.147, 0.175, 0.265], [0.182, 0.203, 0.33]], line = [[0.655, 0.405], [0.715, 0.29], [0.75, 0.33], [0.815, 0.245], [0.885, 0.135]];
  const draw = ramp(g, s.from + 14, s.from + 56, easeInOut), d = line.map((p, i) => `${i ? "L" : "M"}${p[0] * N.w} ${p[1] * N.h}`).join(" ");
  const head = (() => { const u = draw * (line.length - 1), i = Math.min(line.length - 2, Math.floor(u)), k = u - i; return [mix(line[i][0], line[i + 1][0], k) * N.w, mix(line[i][1], line[i + 1][1], k) * N.h]; })();
  return (
    <>
      <Backing n={2} c={c} />
      <Stage n={2} c={c} tilt={[0, mix(-3, 3, t), 0]}>
        {bars.map(([x0, x1, top], i) => { const k = ramp(g, s.from + 8 + i * 7, s.from + 34 + i * 7, easeExpo), h = (0.455 - top) * N.h * (0.2 + 1.05 * k); return <div key={i} style={{ position: "absolute", left: x0 * N.w, top: 0.455 * N.h - h, width: (x1 - x0) * N.w, height: h, borderRadius: 5, background: "linear-gradient(to top, rgba(255,255,210,0.2), rgba(255,255,225,0.92))", boxShadow: `0 0 18px rgba(${LIME_RGB},0.9)`, opacity: 0.95 * ramp(g, s.from + 6 + i * 7, s.from + 12 + i * 7) * (0.75 + 0.25 * Math.sin(g * 0.3 + i)) }} />; })}
        <svg width={N.w} height={N.h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          <path d={d} fill="none" stroke={LIME} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} opacity={0.5} />
          <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
          {draw > 0.01 ? <><circle cx={head[0]} cy={head[1]} r={26} fill={LIME} opacity={0.45} /><circle cx={head[0]} cy={head[1]} r={13} fill="#FFFFFF" /></> : null}
        </svg>
        {kw.map((f, i) => <Glow key={i} x={at[i][0] * N.w} y={at[i][1] * N.h} r={N.w * 0.2} a={0.5 * hit(g, f, 22)} colour="255,255,235" />)}
      </Stage>
      {CHIPS.map((t_, i) => <Pill key={i} x={chipX(i)} y={CHIP_Y} text={t_} v={spring(g, kw[i])} size={50} tone={i % 2 ? "white" : "lime"} />)}
    </>
  );
};

/** S03 — the machine takes these jobs over: a fast push in on the robot, the four words go into it. */
export const Scene3: React.FC<G> = ({ g }) => {
  const s = S(3), v = spoken(3), N = nat(3);
  if (g < s.from || g >= s.to) return null;
  const push = ramp(g, s.from, s.from + 15, easeExpo), drift = ramp(g, s.from + 15, s.to), ai = v[0][2];
  const c = camMix(cam(1180, 0.5, 0.5), cam(1700 + 110 * drift, 0.36, 0.47), push), R = onScreen(3, c, 0.24, 0.45);
  const fly = (i: number) => s.from + 12 + 6 * i, got = CHIPS.reduce((a, _, i) => a + hit(g, fly(i) + 15, 14), 0) + hit(g, ai, 24);
  return (
    <>
      <Backing n={3} c={c} />
      <Stage n={3} c={c} tilt={[0, mix(4, 0, push), 0]}>
        <Glow x={0.24 * N.w} y={0.45 * N.h} r={N.w * (0.17 + 0.04 * got)} a={0.22 + 0.4 * Math.min(1, got)} />
        <Patch n={3} mask="radial-gradient(ellipse 15% 26% at 24% 45%, #000 60%, transparent 100%)" filter={`brightness(${1 + 0.12 * Math.min(1, got)})`} opacity={got > 0 ? 1 : 0} transform={`scale(${1 + 0.03 * Math.min(1, got)})`} origin={[0.24, 0.5]} />
        {g > ai ? <div style={{ position: "absolute", left: 0.165 * N.w, top: (0.3 + 0.3 * (((g - ai) % 34) / 34)) * N.h, width: 0.24 * N.w, height: 6, borderRadius: 3, background: LIME, boxShadow: `0 0 16px ${LIME}`, opacity: 0.8 * Math.sin(Math.PI * (((g - ai) % 34) / 34)) }} /> : null}
      </Stage>
      <Over>
        {Array.from({ length: 16 }, (_, i) => { const k = (((g - s.from) * (0.018 + 0.012 * rnd(i)) + rnd(i + 20)) % 1), x0 = 1150, y0 = 420 + rnd(i + 5) * 680, x = mix(x0, R[0], k * k), y = mix(y0, R[1], k * k) - Math.sin(Math.PI * k) * 60 * (rnd(i + 9) - 0.5); return <circle key={i} cx={x} cy={y} r={3 + 5 * rnd(i + 3)} fill={i % 3 ? LIME : WHITE} opacity={0.85 * Math.sin(Math.PI * k) * ramp(g, s.from + 10, s.from + 24)} />; })}
        {CHIPS.map((_, i) => <Ring key={i} p={R} g={g} at={fly(i) + 15} len={16} r0={60} r1={210} w={6} />)}
        <Ring p={R} g={g} at={ai} len={26} r0={90} r1={430} w={10} />
      </Over>
      {CHIPS.map((t_, i) => { const k = ramp(g, fly(i), fly(i) + 16, easeInOut); return k >= 1 ? null : <Pill key={i} x={mix(chipX(i), R[0], k)} y={mix(CHIP_Y, R[1], k) - Math.sin(Math.PI * k) * 130} text={t_} v={1} size={50} tone={i % 2 ? "white" : "lime"} scale={mix(1, 0.3, k)} opacity={1 - ramp(k, 0.8, 1)} rotate={k * (i % 2 ? 14 : -14)} />; })}
      <Pill x={R[0] + 4} y={Math.max(470, R[1] - 330)} text="AI" v={spring(g, ai, 0.3)} size={112} tone="lime" />
    </>
  );
};

/** S04 — and the right brain? The music steps back; the question mark answers with a pulse. */
export const Scene4: React.FC<G> = ({ g }) => {
  const s = S(4), v = spoken(4), N = nat(4);
  if (g < s.from || g >= s.to) return null;
  const q = v[0][1], turn = ramp(g, q - 7, q + 5, easeInOut), k = hit(g, q, 20), in_ = ramp(g, s.from, s.to);
  const c = camMix(cam(1560 + 60 * in_, 0.4, 0.44), cam(1330 + 40 * in_, 0.53, 0.43), turn), Q = onScreen(4, c, 0.745, 0.3);
  return (
    <>
      <Backing n={4} c={c} />
      <Stage n={4} c={c}>
        <Glow x={0.745 * N.w} y={0.3 * N.h} r={N.w * (0.17 + 0.07 * k)} a={0.5 * k + 0.12 * turn} />
        <Patch n={4} mask="radial-gradient(ellipse 14% 30% at 74.5% 31%, #000 62%, transparent 100%)" filter={`brightness(${1 + 0.1 * k})`} opacity={turn > 0 ? 1 : 0} transform={`scale(${1 + 0.2 * k + 0.02 * Math.sin(g * 0.35) * turn}) rotate(${6 * k}deg)`} origin={[0.745, 0.33]} />
      </Stage>
      <Over><Ring p={Q} g={g} at={q} len={22} r0={70} r1={420} w={12} /><Ring p={Q} g={g} at={q + 5} len={22} r0={50} r1={300} w={6} colour="#FFFFFF" /></Over>
      <Words text="그렇다면" at={v[0]} g={g} y={1222} size={76} colour="#5A5A55" />
      <Words text="{우뇌}는?" at={[q]} g={g} y={1378} size={150} scale={mix(1.5, 1, Math.min(1, spring(g, q, 0.3)))} />
    </>
  );
};

const OBJ = [[0.18, 0.2], [0.535, 0.22], [0.815, 0.28], [0.8, 0.77]], GRID = [[292, 1238, -3], [734, 1238, 2], [292, 1404, 2], [734, 1404, -2]];
/** S05 — imagination, intuition, feeling, insight: lime energy spreads; one word for every object. */
export const Scene5: React.FC<G> = ({ g }) => {
  const s = S(5), v = spoken(5), N = nat(5);
  if (g < s.from || g >= s.to) return null;
  const t = ramp(g, s.from, s.to), c = camMix(cam(1190, 0.5, 0.5), cam(1310, 0.5, 0.48), easeInOut(t)), C0 = onScreen(5, c, 0.34, 0.6), words = ["상상력", "직관", "감성", "통찰"];
  return (
    <>
      <Backing n={5} c={c} />
      <Stage n={5} c={c} tilt={[0, mix(2.5, -2.5, t), 0]}>
        {OBJ.map(([x, y], i) => { const k = hit(g, v[0][i], 26); return <React.Fragment key={i}><Glow x={x * N.w} y={y * N.h} r={N.w * (0.13 + 0.05 * k)} a={0.55 * k} colour="255,255,215" /><Patch n={5} mask={`radial-gradient(ellipse 13% 22% at ${x * 100}% ${y * 100}%, #000 55%, transparent 100%)`} opacity={k > 0 ? 1 : 0} filter={`brightness(${1 + 0.12 * k})`} transform={`scale(${1 + 0.16 * k}) rotate(${(i % 2 ? -5 : 5) * k}deg)`} origin={[x, y]} /></React.Fragment>; })}
      </Stage>
      <Over>
        {[0, 1, 2, 3, 4].map((i) => <Ring key={i} p={C0} g={g} at={s.from + 2 + i * 24} len={46} r0={120} r1={760} w={9} a={0.55} />)}
        {Array.from({ length: 22 }, (_, i) => { const k = (((g - s.from) * (0.012 + 0.01 * rnd(i)) + rnd(i + 30)) % 1), a = rnd(i + 7) * Math.PI * 2, r = 260 + 460 * k; return <circle key={i} cx={C0[0] + Math.cos(a + k * 1.4) * r} cy={C0[1] + Math.sin(a + k * 1.4) * r * 0.7} r={2.5 + 4.5 * rnd(i + 2)} fill={i % 4 ? LIME : WHITE} opacity={0.8 * Math.sin(Math.PI * k)} />; })}
      </Over>
      {words.map((w_, i) => <Pill key={i} x={GRID[i][0]} y={GRID[i][1]} text={w_} v={spring(g, v[0][i], 0.3)} size={88} tone={i === 0 || i === 3 ? "lime" : "ink"} rotate={GRID[i][2]} />)}
    </>
  );
};

/** S06 — the same picture, seen differently: what is not there yet (imagination), then lines between things that were apart (connection). */
export const Scene6: React.FC<G> = ({ g }) => {
  const s = S(6), v = spoken(6), N = nat(6 - 1), b2 = s.caps[1].from;
  if (g < s.from || g >= s.to) return null;
  const a = ramp(g, s.from, b2), out = ramp(g, b2 - 8, b2 + 30, easeInOut), im = v[1][0], c0 = v[2][0];
  const c: Cam = camMix(camMix(cam(1640, 0.58, 0.37), cam(1540, 0.45, 0.39), easeInOut(a)), cam(1400, 0.5, 0.47), out);
  const nodes = [[0.18, 0.2], [0.535, 0.22], [0.815, 0.28], [0.8, 0.77], [0.33, 0.55]].map(([x, y]) => onScreen(5, c, x, y)), order = [0, 1, 2, 3, 4, 0], bulb = nodes[1];
  const seg = (i: number) => ramp(g, c0 + i * 12, c0 + i * 12 + 11, easeInOut), link = v[3][1];
  return (
    <>
      <Backing n={5} c={c} />
      <Stage n={5} c={c} tilt={[0, mix(-3, 2, ramp(g, s.from, s.to)), 0]}>
        <Glow x={0.535 * N.w} y={0.22 * N.h} r={N.w * (0.12 + 0.05 * hit(g, im, 30))} a={0.5 * hit(g, im, 30)} colour="255,255,215" />
      </Stage>
      <Over>
        {/* imagination: shapes that are not there yet, drawn in dashes around the light */}
        {g < b2 + 12 ? [0, 1, 2].map((i) => { const k = ramp(g, im - 4 + i * 9, im + 40 + i * 9, easeOut); return k <= 0 || k >= 1 ? null : <circle key={i} cx={bulb[0]} cy={bulb[1]} r={mix(90, 420, k)} fill="none" stroke={i % 2 ? WHITE : LIME} strokeWidth={6} strokeDasharray="4 22" strokeLinecap="round" opacity={0.95 * (1 - k)} transform={`rotate(${g * (i % 2 ? -1.2 : 1.2)} ${bulb[0]} ${bulb[1]})`} />; }) : null}
        {g < b2 + 12 ? Array.from({ length: 12 }, (_, i) => { const tw = 0.5 + 0.5 * Math.sin(g * 0.32 + i * 2.1), x = bulb[0] + (rnd(i) - 0.5) * 900, y = bulb[1] + (rnd(i + 4) - 0.35) * 520, r = 8 + 14 * rnd(i + 8); return <path key={i} d={`M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r}Z`} fill={i % 3 ? WHITE : LIME} opacity={tw * ramp(g, s.from + 6 + i * 3, s.from + 16 + i * 3) * (1 - ramp(g, b2, b2 + 12))} />; }) : null}
        {/* connection */}
        {order.slice(0, -1).map((n0, i) => <Link key={i} a={nodes[n0]} b={nodes[order[i + 1]]} t={seg(i)} w={9} />)}
        {order.slice(0, -1).map((n0, i) => <React.Fragment key={i}><Node p={nodes[n0]} v={spring(g, c0 + i * 12 - 2)} r={17} /><Ring p={nodes[order[i + 1]]} g={g} at={c0 + i * 12 + 10} len={18} r0={20} r1={150} w={6} colour="#FFFFFF" /></React.Fragment>)}
        {nodes.map((p, i) => <Ring key={i} p={p} g={g} at={link + i * 2} len={26} r0={30} r1={230} w={8} />)}
      </Over>
      {g < b2 ? <Latin text="IMAGINATION" g={g} at={s.from + 6} y={1196} size={90} mode="rise" opacity={1 - ramp(g, b2 - 5, b2 - 1)} /> : <Latin text="CONNECTION" g={g} at={b2 + 2} y={1196} size={92} mode="track" />}
      <div style={{ position: "absolute", left: TX - 150, top: 1262, width: 300 * (g < b2 ? ramp(g, s.from + 18, s.from + 34, easeExpo) * (1 - ramp(g, b2 - 5, b2 - 1)) : ramp(g, b2 + 10, b2 + 26, easeExpo)), height: 12, borderRadius: 6, background: LIME }} />
    </>
  );
};

/** S07 — empathy, communication, dignity: three pictures, three ways the word arrives. */
export const Scene7: React.FC<G> = ({ g }) => {
  const s = S(7), v = spoken(7);
  if (g < s.from || g >= s.to) return null;
  const [A, B, C_] = s.caps.map((b) => b.from), k1 = v[1][0], k2 = v[3][0], k3 = v[5][1];
  const part = g < B ? 0 : g < C_ ? 1 : 2, from = [A, B, C_][part], kw = [k1, k2, k3][part];
  const label = <>
    <Latin text={["EMPATHY", "COMMUNICATION", "DIGNITY"][part]} g={g} at={from + 6} y={1186} size={[104, 80, 112][part]} mode={(["rise", "track", "slam"] as const)[part]} />
    <Pill x={TX} y={1300} text={["공감", "소통", "위엄"][part]} v={spring(g, kw, 0.3)} size={66} tone={part === 2 ? "ink" : "lime"} />
  </>;
  if (part === 0) {
    const N = nat(6), t = ramp(g, A, B, easeOut), c = camMix(cam(1180, 0.5, 0.5), cam(1340, 0.5, 0.44), t), hp = onScreen(6, c, 0.497, 0.2), beat = 0.5 + 0.5 * Math.sin((g - A) * 0.28);
    return (
      <>
        <Backing n={6} c={c} />
        <Stage n={6} c={c}>
          <Glow x={0.497 * N.w} y={0.2 * N.h} r={N.w * (0.13 + 0.03 * beat + 0.06 * hit(g, k1, 26))} a={0.3 + 0.2 * beat + 0.4 * hit(g, k1, 26)} />
          <Patch n={6} mask="radial-gradient(ellipse 12% 20% at 49.7% 20%, #000 60%, transparent 100%)" opacity={1} transform={`scale(${1 + 0.05 * beat + 0.16 * hit(g, k1, 22)})`} origin={[0.497, 0.21]} />
        </Stage>
        <Over>
          {[0, 1, 2, 3].map((i) => { const k = ramp(g, A + 8 + i * 22, A + 58 + i * 22, easeOut); return k <= 0 || k >= 1 ? null : <path key={i} d={HEART} transform={`translate(${hp[0]} ${hp[1] + 14}) scale(${mix(1.6, 7.5, k)})`} fill="none" stroke={LIME} strokeWidth={5 / mix(1.6, 7.5, k) * 2.2} opacity={0.85 * (1 - k)} />; })}
          {[0, 1].map((i) => { const k = ramp(g, k1 + i * 6, k1 + 30 + i * 6, easeOut); return k <= 0 || k >= 1 ? null : <path key={i} d={HEART} transform={`translate(${hp[0]} ${hp[1] + 14}) scale(${mix(2, 10, k)})`} fill={LIME} opacity={0.28 * (1 - k)} />; })}
        </Over>
        {label}
      </>
    );
  }
  if (part === 1) {
    const t = ramp(g, B, C_, easeInOut), c = camMix(cam(1380, 0.49, 0.46), cam(1170, 0.5, 0.5), t);
    const heads = [[0.26, 0.33], [0.13, 0.5], [0.3, 0.68], [0.71, 0.31], [0.87, 0.48], [0.7, 0.68]].map(([x, y]) => onScreen(7, c, x, y)), mid = onScreen(7, c, 0.49, 0.4), ringOrder = [0, 3, 4, 5, 2, 1, 0];
    return (
      <>
        <Backing n={7} c={c} />
        <Stage n={7} c={c} />
        <Over>
          {heads.map((p, i) => <Link key={i} a={mid} b={p} t={ramp(g, B + 8 + i * 4, B + 22 + i * 4, easeInOut)} w={8} />)}
          {ringOrder.slice(0, -1).map((n0, i) => <Link key={`r${i}`} a={heads[n0]} b={heads[ringOrder[i + 1]]} t={ramp(g, k2 - 4 + i * 3, k2 + 8 + i * 3, easeInOut)} w={5} opacity={0.85} />)}
          {heads.map((p, i) => <Node key={i} p={p} v={spring(g, B + 20 + i * 4)} r={15} />)}
          <Node p={mid} v={spring(g, B + 6)} r={20} />
          {heads.map((p, i) => <Ring key={i} p={p} g={g} at={k2 + i * 2} len={22} r0={20} r1={150} w={6} colour="#FFFFFF" />)}
          <Ring p={mid} g={g} at={k2} len={26} r0={40} r1={520} w={10} />
        </Over>
        {label}
      </>
    );
  }
  const N = nat(8), up = ramp(g, C_, C_ + 62, easeInOut), slow = ramp(g, C_ + 62, s.to), c = camMix(cam(2050, 0.47, 0.84), cam(1520 + 60 * slow, 0.47, 0.33), up), hero = onScreen(8, c, 0.5, 0.3);
  return (
    <>
      <Backing n={8} c={c} />
      <Stage n={8} c={c} tilt={[mix(13, 0, up), 0, 0]}>
        <Glow x={0.76 * N.w} y={0.62 * N.h} r={N.w * (0.3 + 0.1 * hit(g, k3, 30))} a={0.25 + 0.4 * hit(g, k3, 30)} colour="255,250,215" />
      </Stage>
      <Over>
        {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.2, k = ramp(g, k3, k3 + 20, easeExpo), o = hit(g, k3, 34); return o <= 0 ? null : <line key={i} x1={hero[0] + Math.cos(a) * 190} y1={hero[1] + Math.sin(a) * 190} x2={hero[0] + Math.cos(a) * (190 + 330 * k)} y2={hero[1] + Math.sin(a) * (190 + 330 * k)} stroke={i % 2 ? LIME : WHITE} strokeWidth={9} strokeLinecap="round" opacity={0.85 * o} />; })}
        <Ring p={hero} g={g} at={k3} len={30} r0={120} r1={640} w={12} />
      </Over>
      {label}
    </>
  );
};

const NET = Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2 + rnd(i) * 0.3, r = 0.5 + 0.5 * rnd(i + 3); return [540 + Math.cos(a) * (250 + 290 * r), 742 + Math.sin(a) * (170 + 200 * r)]; });
/** S08 — not how much you know: how deeply, how widely, how many hearts. People gather; the lines reach across the screen. */
export const Scene8: React.FC<G> = ({ g }) => {
  const s = S(8), v = spoken(8);
  if (g < s.from || g >= s.to) return null;
  const B = s.caps[1].from, deep = v[2][1], wide = v[3][1], move = v[5][0];
  const stack = <>
    <Words text="공감의 {깊이}" at={[deep, deep]} g={g} y={1190} size={72} />
    <Words text="상상의 {넓이}" at={[wide, wide]} g={g} y={1282} size={72} />
    <Words text="사람을 움직이는 {힘}" at={[move, move, move]} g={g} y={1374} size={72} />
  </>;
  if (g < B) {
    const t = ramp(g, s.from, B, easeInOut), c = camMix(cam(1580, 0.47, 0.33), cam(1160, 0.5, 0.5), t);
    return <><Backing n={8} c={c} /><Stage n={8} c={c} /></>;
  }
  const t = ramp(g, B, s.to - 20, easeInOut), c = camMix(cam(1760, 0.49, 0.44), cam(1150, 0.5, 0.5), t), N = nat(7), mid = onScreen(7, c, 0.5, 0.62), grow = ramp(g, deep, s.to - 10);
  return (
    <>
      <Backing n={7} c={c} />
      <Stage n={7} c={c}>
        <Glow x={0.52 * N.w} y={0.8 * N.h} r={N.w * (0.13 + 0.05 * hit(g, move, 30))} a={0.3 + 0.4 * hit(g, move, 30) + 0.2 * hit(g, deep, 24)} />
      </Stage>
      <Over inside={false}>
        <g opacity={0.9}>
          {NET.map((p, i) => { const k = ramp(grow, i / 22, i / 22 + 0.22, easeInOut), q = NET[(i + 5) % 16]; return <React.Fragment key={i}><Link a={mid} b={p} t={k} w={3.5} opacity={0.6} /><Link a={p} b={q} t={ramp(grow, 0.45 + i / 40, 0.75 + i / 40, easeInOut)} w={3} opacity={0.5} /><Node p={[mix(mid[0], p[0], k), mix(mid[1], p[1], k)]} v={k > 0.02 ? 1 : 0} r={8 + 5 * rnd(i)} /></React.Fragment>; })}
        </g>
      </Over>
      <Over><Ring p={mid} g={g} at={deep} len={26} r0={60} r1={420} w={9} /><Ring p={mid} g={g} at={wide} len={30} r0={80} r1={640} w={9} /><Ring p={mid} g={g} at={move} len={34} r0={100} r1={820} w={12} /></Over>
      {stack}
    </>
  );
};

/** S09 — the scale. It comes level as AI evens out the left brain; then the right side goes down: that is where the weight is. */
export const Scene9: React.FC<G> = ({ g }) => {
  const s = S(9), v = spoken(9), N = nat(9);
  if (g < s.from) return null;
  const lv = v[1][0], dp = v[2][0], kw = v[3][1], fin = v[3][2] + 5;
  const level = ramp(g, lv - 2, lv + 18, easeInOut) + 0.06 * Math.sin((g - lv) * 0.5) * hit(g, lv + 16, 26), down = spring(g, dp, 0.35, 0.55);
  const angle = SCALE.tilt * level + 8.2 * Math.min(1.25, down), push = ramp(g, dp + 8, s.to, easeInOut), white = ramp(g, dp, dp + 40);
  const c = camMix(cam(1190, 0.5, 0.5), cam(1420, 0.6, 0.52), push), px = SCALE.pivot[0] * N.w, py = SCALE.pivot[1] * N.h, end = hit(g, fin, 26);
  const img: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: N.w, height: N.h };
  return (
    <>
      <Backing n={9} c={c} opacity={1 - white} />
      <Stage n={9} c={c} plate={SCALE.plate} filter={`brightness(${1 + 0.07 * white})`}>
        <Glow x={0.76 * N.w} y={(0.3 + 0.1 * Math.min(1, down)) * N.h} r={N.w * (0.2 + 0.08 * Math.min(1, down) + 0.05 * end)} a={0.22 * Math.min(1, down) + 0.3 * end} />
        <Img src={staticFile(SCALE.seesaw)} style={{ ...img, transformOrigin: `${px}px ${py}px`, transform: `rotate(${angle}deg)` }} />
        <Img src={staticFile(SCALE.fulcrum)} style={img} />
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 62% 70% at 58% 50%, rgba(255,255,255,0) 55%, rgba(255,255,255,1) 100%)", opacity: white }} />
      </Stage>
      <Over><Ring p={onScreen(9, c, 0.74, 0.42)} g={g} at={dp + 6} len={30} r0={120} r1={560} w={11} /><Ring p={onScreen(9, c, 0.74, 0.42)} g={g} at={fin} len={34} r0={140} r1={700} w={13} /></Over>
      <Words text="AI가 좌뇌의 능력을" at={v[0]} g={g} y={1186} size={58} colour="#4A4A46" />
      <Words text="평준화할수록," at={v[1]} g={g} y={1262} size={58} colour="#4A4A46" />
      <Words text="{우뇌의 깊이}가" at={v[2]} g={g} y={1378} size={74} scale={1 + 0.05 * end} />
      <Words text="인간의 {경쟁력}을 결정한다." at={v[3]} g={g} y={1472} size={62} mark={kw} scale={1 + 0.05 * end} />
    </>
  );
};
export { INK };
