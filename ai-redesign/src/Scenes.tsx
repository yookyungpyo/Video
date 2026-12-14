import React from "react";
import { BLANK, BUBBLES, CARDS, CHAR, ERASE, ICONS, MARK, S, nat, plate, spoken } from "./data";
import { Glow, Layer, Patch, Shade, Stage, cam, camMix, onScreen, winMask, zoomAt } from "./components/Stage";
import { Big, Cap } from "./components/Type";
import { H, KR, LIME, LIME_RGB, PY, W, WHITE, easeExpo, easeIn, easeInOut, easeOut, hit, mix, pulse, ramp, rnd, spring } from "./theme";

const MASK = winMask();
/** graphics laid over the picture in screen pixels: they stay inside the picture's window */
const Hud: React.FC<{ children: React.ReactNode; opacity?: number }> = ({ children, opacity = 1 }) => <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, opacity, WebkitMaskImage: MASK, maskImage: MASK }}>{children}</div>;
/** a small HUD label */
const Tag: React.FC<{ x: number; y: number; text: string; v: number; size?: number; solid?: boolean; align?: "left" | "center" | "right"; rotate?: number; colour?: string }> = ({ x, y, text, v, size = 28, solid, align = "left", rotate = 0, colour = LIME }) =>
  v <= 0.01 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(${align === "center" ? "-50%" : align === "right" ? "-100%" : "0"}, -50%) rotate(${rotate}deg) scale(${0.6 + 0.4 * Math.min(1, v)})`, transformOrigin: "50% 50%", opacity: Math.min(1, v * 1.5), padding: `${size * 0.16}px ${size * 0.4}px`, borderRadius: size * 0.3, background: solid ? colour : "rgba(16,16,16,0.72)", border: `2px solid ${colour}`, fontFamily: KR, fontSize: size, lineHeight: 1.15, fontWeight: 800, letterSpacing: "0.04em", color: solid ? "#101010" : colour, whiteSpace: "nowrap" }}>{text}</div>
  );
/** four corners around a box: something is being looked at */
const Bracket: React.FC<{ x: number; y: number; w: number; h: number; v: number }> = ({ x, y, w, h, v }) => {
  if (v <= 0.01) return null;
  const L = 34, grow = mix(1.5, 1, Math.min(1, v)), cw = w * grow, ch = h * grow, cx = x + w / 2, cy = y + h / 2;
  const corner = (sx: number, sy: number, k: number) => <div key={k} style={{ position: "absolute", left: cx + (sx * cw) / 2 - (sx > 0 ? L : 0), top: cy + (sy * ch) / 2 - (sy > 0 ? L : 0), width: L, height: L, boxSizing: "border-box", borderLeft: sx < 0 ? `5px solid ${LIME}` : undefined, borderRight: sx > 0 ? `5px solid ${LIME}` : undefined, borderTop: sy < 0 ? `5px solid ${LIME}` : undefined, borderBottom: sy > 0 ? `5px solid ${LIME}` : undefined }} />;
  return <div style={{ position: "absolute", inset: 0, opacity: Math.min(1, v * 1.5), filter: `drop-shadow(0 0 8px rgba(${LIME_RGB},0.8))` }}>{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], k) => corner(a, b, k))}</div>;
};
/** a band of light that travels across the window once */
const Sweep: React.FC<{ g: number; at: number; len?: number; a?: number }> = ({ g, at, len = 20, a = 0.5 }) => {
  const t = ramp(g, at, at + len);
  return t <= 0 || t >= 1 ? null : <div style={{ position: "absolute", inset: 0, background: `linear-gradient(105deg, rgba(255,255,255,0) ${t * 170 - 60}%, rgba(255,255,255,${a}) ${t * 170 - 30}%, rgba(255,255,255,0) ${t * 170}%)`, mixBlendMode: "screen" }} />;
};

/** S01 — putting AI into the old way is no longer enough. A fast push-in on the AI cube; it glows. */
export const Scene1: React.FC<{ g: number }> = ({ g }) => {
  const s = S(1), v = spoken(1);
  if (g > s.to + 3) return null;
  const N = nat(1), hard = v[2][4], ai = v[1][0];
  const push = ramp(g, 0, 22, easeExpo), drift = ramp(g, 22, s.to), out = ramp(g, s.to - 6, s.to + 3, easeIn);
  const k = hit(g, hard, 12), sx = 14 * k * Math.sin(g * 2.7), sy = 9 * k * Math.cos(g * 3.4);
  const c = zoomAt(cam(mix(1130, 1300, push) + 60 * drift, mix(0.5, 0.56, push), mix(0.5, 0.52, push)), 1 + 0.9 * out, 0.64, 0.5);
  const glow = 0.3 + 0.2 * Math.sin(g * 0.25) + 0.6 * hit(g, 2, 14) + 0.6 * hit(g, ai, 16) + 0.3 * pulse(g, 30, s.to);
  return (
    <>
      <Stage n={1} c={c} dx={sx} dy={sy} opacity={1 - ramp(g, s.to - 2, s.to + 3)} blur={18 * out} tilt={[mix(4, 0, push), mix(-3, 0, push), 0]} filter={`brightness(${1 + 0.12 * k})`}>
        <Glow x={0.645 * N.w} y={0.5 * N.h} r={N.w * (0.2 + 0.05 * glow)} a={0.28 * glow} />
        <Glow x={0.645 * N.w} y={0.5 * N.h} r={N.w * 0.55 * ramp(g, ai, ai + 14, easeOut)} a={0.3 * hit(g, ai, 16)} />
      </Stage>
      <Hud><Sweep g={g} at={3} len={18} a={0.2} /></Hud>
    </>
  );
};

/** S02 — a taxi company with AI: better routes, better dispatch, a more productive driver. The driver stays. */
export const Scene2: React.FC<{ g: number }> = ({ g }) => {
  const s = S(2), v = spoken(2);
  if (g < s.from - 3 || g >= s.to) return null;
  const N = nat(2), acts = [v[1][0], v[2][0], v[3][0]], LABEL = ["ROUTE", "DISPATCH", "OUTPUT"], SIGN = ["−", "+", "+"], MAX = [18, 32, 24];
  const en = ramp(g, s.from - 3, s.from + 8, easeExpo), t = ramp(g, s.from, s.to);
  const c = cam(mix(1130, 1260, t) * (1 + 0.25 * (1 - en)), mix(0.5, 0.52, t), mix(0.5, 0.55, t));
  const any = ramp(g, acts[0], acts[0] + 8), drv = ramp(g, acts[2] + 4, acts[2] + 14, easeExpo);
  const D = onScreen(2, c, 0.515, 0.575), D2 = onScreen(2, c, 0.735, 0.8);
  return (
    <>
      <Stage n={2} c={c} plate={plate(2)} opacity={ramp(g, s.from - 3, s.from + 2)} blur={14 * (1 - en)}>
        <svg width={N.w} height={N.h} style={{ position: "absolute", left: 0, top: 0 }}>
          {ICONS.map((p, i) => { const on = ramp(g, acts[i], acts[i] + 10); return on <= 0 ? null : <line key={i} x1={(p.x + p.w / 2) * N.w} y1={(p.y + p.h * 0.86) * N.h} x2={mix((p.x + p.w / 2) * N.w, 0.575 * N.w, on)} y2={mix((p.y + p.h * 0.86) * N.h, 0.47 * N.h, on)} stroke={LIME} strokeWidth={4} strokeDasharray="14 12" strokeDashoffset={-g * 2.4} opacity={0.55} />; })}
        </svg>
        {any > 0 ? <div style={{ position: "absolute", left: 0.33 * N.w, top: (0.57 + 0.2 * (0.5 + 0.5 * Math.sin(g * 0.11))) * N.h, width: 0.52 * N.w, height: 5, background: LIME, opacity: 0.5 * any, boxShadow: `0 0 18px rgba(${LIME_RGB},0.9)` }} /> : null}
        {ICONS.map((p, i) => {
          const on = ramp(g, acts[i], acts[i] + 6), pop = spring(g, acts[i], 0.45, 1.1), seen = ramp(g, s.from + 10 + i * 8, s.from + 22 + i * 8);
          return (
            <React.Fragment key={i}>
              <Glow x={(p.x + p.w / 2) * N.w} y={(p.y + p.h * 0.42) * N.h} r={N.w * 0.2} a={0.3 * hit(g, acts[i], 16) + 0.07 * on} />
              <Layer n={2} p={p} origin={[p.x + p.w / 2, p.y + p.h * 0.45]} opacity={seen * mix(0.34, 1, on)} filter={`grayscale(${1 - on}) brightness(${mix(0.6, 1 + 0.3 * hit(g, acts[i], 14) + 0.1 * pulse(g, acts[i] + 15, s.to), on)})`} transform={`translateY(${Math.sin(g * 0.07 + i * 2) * 5}px) scale(${g < acts[i] ? 1 : 0.82 + 0.18 * pop})`} />
            </React.Fragment>
          );
        })}
      </Stage>
      <Hud>
        {ICONS.map((p, i) => {                                 // the numbers the AI improves
          const on = ramp(g, acts[i], acts[i] + 8), n = Math.round(MAX[i] * ramp(g, acts[i], acts[i] + 40, easeOut));
          const P = i === 0 ? onScreen(2, c, p.x + 0.075, p.y + p.h + 0.04) : onScreen(2, c, i === 1 ? p.x + p.w / 2 : p.x + p.w * 0.72, p.y - 0.045);
          return <Tag key={i} x={P.x} y={P.y} v={on} text={`${LABEL[i]} ${SIGN[i]}${n}%`} size={26} align={i === 0 ? "left" : i === 1 ? "center" : "right"} />;
        })}
        <Bracket x={D.x} y={D.y} w={D2.x - D.x} h={D2.y - D.y} v={drv} />
        <Tag x={D.x} y={D.y - 30} v={drv} text="DRIVER" size={26} solid />
      </Hud>
    </>
  );
};

/** S03 — Waymo did not make the driver better: it made a taxi without one. Shot like a car film. */
export const Scene3: React.FC<{ g: number }> = ({ g }) => {
  const s = S(3), v = spoken(3);
  if (g < s.from || g > s.to + 4) return null;
  const N = nat(3), nd = v[3][0], b0 = v[1][0];
  const en = ramp(g, s.from, s.from + 14, easeExpo), out = ramp(g, s.to - 6, s.to + 4, easeIn);
  const go = ramp(g, s.from + 26, s.from + 50, easeInOut), pan = ramp(g, s.from + 40, nd - 8, easeInOut), z = ramp(g, nd - 8, nd + 22, easeInOut);
  let c = camMix(cam(1130, 0.5, 0.52), cam(1360, mix(0.41, 0.59, pan), 0.56), go);
  c = zoomAt(camMix(c, cam(1560, 0.6, 0.5), z), 1 + 0.4 * (1 - en), 0.5, 0.56);
  const k = hit(g, s.from, 10) + hit(g, nd, 10), sx = 12 * k * Math.sin(g * 2.8), line = ramp(g, b0, b0 + 70);
  const A = onScreen(3, c, 0.4, 0.435), B = onScreen(3, c, 0.61, 0.6), seat = ramp(g, nd + 2, nd + 12, easeExpo);
  return (
    <>
      <Stage n={3} c={c} dx={sx - out * 1300} blur={20 * (1 - en) + 22 * Math.sin(Math.PI * out)} filter={`contrast(1.06) brightness(${1 + 0.15 * hit(g, s.from, 8)})`}>
        {[0, 1, 2].map((i) => {                                // the sensor on the roof reads the street
          const r = ((g * 5 + i * 70) % 210) / 210, R = N.w * (0.03 + 0.2 * r);
          return <div key={i} style={{ position: "absolute", left: 0.595 * N.w - R, top: 0.325 * N.h - R * 0.32, width: 2 * R, height: R * 0.64, borderRadius: "50%", border: `4px solid rgba(${LIME_RGB},${0.75 * (1 - r)})`, boxSizing: "border-box", boxShadow: `0 0 14px rgba(${LIME_RGB},${0.5 * (1 - r)})` }} />;
        })}
        {line > 0 && line < 1 ? <div style={{ position: "absolute", left: mix(0.06, 0.98, line) * N.w, top: 0.26 * N.h, width: 0.09 * N.w, height: 0.62 * N.h, background: `linear-gradient(to left, rgba(${LIME_RGB},0.75) 0px, rgba(${LIME_RGB},0.16) 8px, rgba(${LIME_RGB},0) 100%)`, mixBlendMode: "screen" }} /> : null}
      </Stage>
      <Hud opacity={1 - out}>
        <Sweep g={g} at={s.from + 2} len={22} a={0.45} />
        <Sweep g={g} at={nd - 4} len={20} a={0.35} />
        <Bracket x={A.x} y={A.y} w={B.x - A.x} h={B.y - A.y} v={seat} />
        <Tag x={A.x} y={A.y - 32} v={seat} text="NO DRIVER" size={28} solid />
      </Hud>
    </>
  );
};

/** S04 — AI added to what exists, or everything designed anew around AI: not the same starting point. */
export const Scene4: React.FC<{ g: number }> = ({ g }) => {
  const s = S(4), v = spoken(4), b = s.caps[1];
  if (g < s.from - 4 || g > s.to + 4) return null;
  const N = nat(4), addAt = v[0][3], drawAt = v[1][0], st = v[2][0];
  const en = ramp(g, s.from - 4, s.from + 8, easeExpo), out = ramp(g, s.to - 5, s.to + 4, easeIn);
  const c = cam(1130 + 90 * ramp(g, s.from, s.to), 0.5, 0.5 + 0.004 * Math.sin(g * 0.09));
  const draw = ramp(g, drawAt, drawAt + 44, easeInOut), grey = ramp(g, drawAt + 30, st - 6), lime = ramp(g, drawAt + 34, drawAt + 62), k = hit(g, st, 12), dim = ramp(g, st - 4, st + 6);
  const LA = onScreen(4, c, 0.215, 0.82), LB = onScreen(4, c, 0.735, 0.86);
  return (
    <>
      <Stage n={4} c={c} dx={(1 - en) * 1300 + 14 * k * Math.sin(g * 2.6)} dy={out * 1150} blur={20 * Math.sin(Math.PI * en) + 14 * out} filter={`brightness(${1 - 0.55 * dim})`}>
        <Patch n={4} filter="hue-rotate(-115deg) saturate(1.5) brightness(1.1)" mask="linear-gradient(to right, transparent 50%, #000 54%)" opacity={lime} />
        <Patch n={4} filter="grayscale(1) brightness(0.48)" mask="linear-gradient(to right, #000 43%, transparent 49%)" opacity={0.92 * grey} />
        <Glow x={0.3 * N.w} y={0.55 * N.h} r={N.w * (0.17 + 0.02 * Math.sin(g * 0.2))} a={(0.5 * hit(g, addAt, 16) + 0.16 + 0.1 * Math.sin(g * 0.2)) * (1 - grey)} />
        <Glow x={0.78 * N.w} y={0.56 * N.h} r={N.w * 0.32} a={0.16 * lime + 0.1 * lime * Math.sin(g * 0.3)} />
        <Shade css={`linear-gradient(to right, rgba(15,16,17,0) ${44 + draw * 60}%, rgba(15,16,17,1) ${47 + draw * 60}%)`} opacity={draw < 1 ? 1 : 0} />
        {draw > 0 && draw < 1 ? <div style={{ position: "absolute", left: (0.455 + draw * 0.6) * N.w, top: 0.28 * N.h, width: 6, height: 0.56 * N.h, background: LIME, boxShadow: `0 0 22px rgba(${LIME_RGB},1)` }} /> : null}
      </Stage>
      <Hud opacity={(1 - dim) * (1 - out)}>
        <Tag x={LA.x} y={LA.y} v={ramp(g, addAt + 4, addAt + 12, easeExpo)} text="AI ADD-ON" size={36} align="center" colour={grey > 0.5 ? "#8C8F93" : WHITE} />
        <Tag x={LB.x} y={LB.y} v={ramp(g, drawAt + 30, drawAt + 40, easeExpo)} text="AI REDESIGN" size={36} align="center" solid={lime > 0.6} />
      </Hud>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - out, transform: `scale(${1 + 0.3 * (1 - ramp(g, st, st + 7, easeExpo))})`, transformOrigin: `50% ${PY + 10}px` }}>
        <Cap n={4} i={1} b={b} g={g} yc={PY + 10} cx={513} shadow />
      </div>
    </>
  );
};

/** S05 — and we: AI into the old organisation, the old process, the old business model. More crowded every time. */
export const Scene5: React.FC<{ g: number }> = ({ g }) => {
  const s = S(5), v = spoken(5);
  if (g < s.from - 5 || g > s.to + 4) return null;
  const N = nat(5), cardAt = [v[1][1], v[2][1], v[3][1]], aiAt = [v[1][2], v[2][2], v[3][3]], AT = [[0.6, 0.175], [0.475, 0.4], [0.615, 0.625]];
  const en = ramp(g, s.from - 5, s.from + 8, easeExpo), out = ramp(g, s.to - 5, s.to + 4);
  const t1 = ramp(g, cardAt[0] - 12, cardAt[0] + 10, easeInOut), t2 = ramp(g, aiAt[2] + 6, s.to, easeInOut);
  const c = zoomAt(camMix(camMix(cam(1380 + 70 * ramp(g, s.from, cardAt[0]), 0.42, 0.58 + 0.004 * Math.sin(g * 0.1)), cam(1130, 0.5, 0.5), t1), cam(1230, 0.47, 0.54), t2), 1 + 0.2 * (1 - en), 0.3, 0.6);
  const mess = aiAt.reduce((a, at) => a + ramp(g, at, at + 8), 0), jit = 1.2 * mess;
  const extra = Array.from({ length: 9 }, (_, j) => ({ at: aiAt[j < 3 ? 1 : 2] + 3 + (j % 6) * 3, x: 0.44 + 0.4 * rnd(j * 3 + 1), y: 0.1 + 0.78 * rnd(j * 5 + 2), r: -18 + 36 * rnd(j * 7 + 3), sz: 20 + 12 * rnd(j + 9) }));
  return (
    <>
      <Stage n={5} c={c} plate={plate(5)} dx={jit * Math.sin(g * 2.9)} dy={jit * 0.6 * Math.cos(g * 3.6)} opacity={ramp(g, s.from - 5, s.from + 2) * (1 - out)} blur={12 * (1 - en)}>
        <svg width={N.w} height={N.h} style={{ position: "absolute", left: 0, top: 0 }}>
          {CARDS.map((p, i) => { const on = ramp(g, cardAt[i] - 4, cardAt[i] + 8, easeOut); return on <= 0 ? null : <line key={i} x1={0.45 * N.w} y1={0.72 * N.h} x2={mix(0.45, p.x + p.w * 0.25, on) * N.w} y2={mix(0.72, p.y + p.h * 0.7, on) * N.h} stroke={LIME} strokeWidth={3} strokeDasharray="10 10" strokeDashoffset={-g * 2} opacity={0.5} />; })}
        </svg>
        {CARDS.map((p, i) => {
          const pv = spring(g, cardAt[i], 0.4, 1), kn = hit(g, aiAt[i], 9);
          return <Layer key={i} n={5} p={p} origin={[p.x + p.w / 2, p.y + p.h / 2]} opacity={Math.min(1, pv * 2)} transform={`translate(${(1 - Math.min(1, pv)) * 80 + 6 * kn}px, ${Math.sin(g * 0.08 + i * 2) * 4}px) scale(${0.7 + 0.3 * pv}) rotate(${(i - 1) * 1.5 * mess * Math.sin(g * 0.1 + i)}deg)`} filter={`brightness(${1 + 0.2 * kn})`} />;
        })}
        <Shade css="radial-gradient(ellipse 34% 40% at 24% 60%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.5) 100%)" opacity={t2 * 0.9} />
      </Stage>
      <Hud opacity={1 - out}>
        {extra.map((e, j) => { const P = onScreen(5, c, e.x, e.y); return P.x > 900 ? null : <Tag key={`e${j}`} x={P.x} y={P.y} v={spring(g, e.at, 0.4, 1) * 0.85} text="+AI" size={e.sz} align="center" rotate={e.r} />; })}
        {AT.map(([x, y], i) => { const P = onScreen(5, c, x, y), pv = spring(g, aiAt[i], 0.5, 1.1); return <Tag key={i} x={P.x} y={P.y} v={pv} text="+AI" size={42} solid align="center" rotate={-7 + 3 * i} />; })}
      </Hud>
    </>
  );
};

/** S06 — if AI had been there from the start: this organisation? this way of working? this way of earning? One question at a time. */
export const Scene6: React.FC<{ g: number }> = ({ g }) => {
  const s = S(6), v = spoken(6);
  if (g < s.from - 6 || g > s.to + 5) return null;
  const N = nat(6), q = [v[1][0], v[2][0], v[3][0]];
  const en = ramp(g, s.from - 6, s.from + 6), out = ramp(g, s.to - 5, s.to + 5, easeIn), t = ramp(g, s.from, s.to);
  const c = cam(mix(1130, 1250, t), mix(0.5, 0.48, t), 0.5);
  const ask = q.reduce((a, at) => a + hit(g, at, 14), 0), small = ramp(g, q[0] - 8, q[0] + 4, easeInOut);
  return (
    <>
      <Stage n={6} c={c} plate={plate(6)} opacity={en} dy={-out * 1150} blur={16 * out}>
        <Glow x={(MARK.x + MARK.w / 2) * N.w} y={(MARK.y + MARK.h / 2) * N.h} r={N.w * (0.2 + 0.03 * Math.sin(g * 0.16))} a={0.16 + 0.07 * Math.sin(g * 0.16) + 0.25 * ask} />
        <Layer n={6} p={MARK} origin={[MARK.x + MARK.w / 2, MARK.y + MARK.h * 0.6]} transform={`translateY(${Math.sin(g * 0.09) * 8}px) rotate(${Math.sin(g * 0.06) * 3}deg) scale(${1 + 0.04 * Math.sin(g * 0.16) + 0.12 * ask})`} filter={`brightness(${1.05 + 0.25 * ask})`} />
        {BUBBLES.map((p, i) => {
          const on = ramp(g, q[i], q[i] + 6) * (i < 2 ? 1 - 0.6 * ramp(g, q[i + 1], q[i + 1] + 8) : 1), pop = spring(g, q[i], 0.45, 1.1);
          return (
            <React.Fragment key={i}>
              <Glow x={(p.x + p.w / 2) * N.w} y={(p.y + p.h / 2) * N.h} r={N.w * 0.3} a={0.2 * on + 0.2 * hit(g, q[i], 16)} />
              <Layer n={6} p={p} origin={[p.x + p.w / 2, p.y + p.h / 2]} opacity={mix(0.3, 1, on)} filter={`brightness(${mix(0.55, 1.04, on)})`} transform={`translateY(${Math.sin(g * 0.07 + i * 2.1) * 5}px) scale(${g < q[i] ? 0.96 : 0.86 + 0.16 * pop})`} />
            </React.Fragment>
          );
        })}
      </Stage>
      <div style={{ position: "absolute", inset: 0, opacity: 1 - out }}>
        <Cap n={6} i={0} b={s.caps[0]} g={g} size={mix(72, 44, small)} yc={mix(1425, 1345, small)} opacity={mix(1, 0.55, small)} />
        {[1, 2, 3].map((i) => <Cap key={i} n={6} i={i} b={s.caps[i]} g={g} yc={1455} />)}
      </div>
    </>
  );
};

/** S07 — the old formula no longer holds; companies are rewriting theirs. The old chart is rubbed out, the highlighter brings the new one. */
export const Scene7: React.FC<{ g: number }> = ({ g }) => {
  const s = S(7), v = spoken(7);
  if (g < s.from - 5 || g > s.to + 6) return null;
  const N = nat(7), eraseAt = v[0][1], penAt = v[3][0];
  const en = ramp(g, s.from - 5, s.from + 7, easeExpo), mv = ramp(g, v[2][0] - 8, penAt + 24, easeInOut), up = ramp(g, s.to - 40, s.to + 4, easeIn);
  const c = zoomAt(camMix(cam(1330 + 40 * ramp(g, s.from, v[2][0]), 0.43, 0.42), cam(1290 + 70 * ramp(g, penAt, s.to), 0.52, 0.58 + 0.004 * Math.sin(g * 0.1)), mv), 1 + 0.3 * up, 0.52, 0.7);
  const er = ramp(g, eraseAt, eraseAt + 28, easeInOut), pen = ramp(g, penAt, penAt + 48, easeInOut);
  return (
    <Stage n={7} c={c} dy={(1 - en) * 1150} blur={16 * Math.sin(Math.PI * en)} opacity={1 - ramp(g, s.to, s.to + 6)} filter={`brightness(${1 + 0.6 * up})`}>
      <Layer n={7} p={BLANK} mask={`linear-gradient(to right, transparent ${pen * 124 - 22}%, #000 ${pen * 124}%)`} />
      <Layer n={7} p={ERASE} mask={`linear-gradient(to right, #000 ${er * 124 - 22}%, transparent ${er * 124}%)`} />
      {er > 0 && er < 1 ? <Glow x={(ERASE.x + ERASE.w * er) * N.w} y={(ERASE.y + ERASE.h / 2) * N.h} r={N.w * 0.12} a={0.5} colour="255,255,250" blend="normal" /> : null}
      {pen > 0 ? <Glow x={(BLANK.x + BLANK.w * Math.min(1, pen * 1.02)) * N.w} y={(BLANK.y + BLANK.h * 0.55) * N.h} r={N.w * 0.2} a={0.45 * Math.sin(Math.PI * pen) + 0.12 * pulse(g, penAt + 48, s.to)} /> : null}
    </Stage>
  );
};

/** S08 — not an improvement of the old way: a redesign. The arrow glows; a slow pull-out; then black. */
export const Scene8: React.FC<{ g: number }> = ({ g }) => {
  const s = S(8);
  if (g < s.from - 2 || g > s.to + 2) return null;
  const N = nat(8), t = ramp(g, s.from, s.to - 24, easeInOut), fade = 1 - ramp(g, s.to - 30, s.to - 4), beat = pulse(g, s.from, s.to);
  const c = cam(mix(1420, 1130, t), mix(0.46, 0.5, t), mix(0.46, 0.5, t));
  return (
    <Stage n={8} c={c} plate={plate(8)} opacity={ramp(g, s.from - 2, s.from + 3) * fade} filter={`brightness(${1 + 0.1 * beat + 0.5 * hit(g, s.from, 14)}) saturate(1.1)`}>
      {[[0.6, 0.63], [0.76, 0.42], [0.9, 0.22]].map(([x, y], i) => <Glow key={i} x={x * N.w} y={y * N.h} r={N.w * 0.2} a={0.28 * Math.max(0, Math.sin(g * 0.22 - i * 1.15))} />)}
      <Layer n={8} p={CHAR} origin={[0.43, 0.96]} transform={`translate(${mix(-30, 0, t)}px, ${mix(14, 0, t)}px) scale(${mix(1.09, 1, t) + 0.006 * beat})`} />
    </Stage>
  );
};

/** The last three lines on black: white, neon lime, white. */
export const Ending: React.FC<{ g: number }> = ({ g }) => {
  const s = S(9), e = s.end!;
  if (g < e.at1 - 1) return null;
  const end = 1 - ramp(g, e.out, s.to - 1), k = hit(g, e.at2, 14), drift = 0.02 * ramp(g, e.at2, s.to), lim = (at: number) => mix(0.78, 1, ramp(g, at, at + 6, easeExpo)) + drift;
  const bar = ramp(g, e.at3 - 8, e.at3 + 6, easeExpo);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: end, transform: `translateY(${10 * k * Math.cos((g - e.at2) * 1.8)}px)` }}>
      <div style={{ position: "absolute", left: 513 - 420, top: 700, width: 840, height: 520, background: `radial-gradient(ellipse at 50% 50%, rgba(${LIME_RGB},${0.1 + 0.12 * k}) 0%, rgba(${LIME_RGB},0) 68%)` }} />
      <Big text={e.line1} y={694} size={78} v={ramp(g, e.at1, e.at1 + 9, easeExpo)} spacing={0} scale={0.96 + 0.04 * ramp(g, e.at1, e.at2 + 6, easeOut) + drift} />
      <Big text={e.line2[0]} y={804} size={124} colour={LIME} v={ramp(g, e.at2, e.at2 + 6, easeExpo)} scale={lim(e.at2)} glow={0.45 + 0.55 * k} spacing={-0.01} />
      <Big text={e.line2[1]} y={934} size={124} colour={LIME} v={ramp(g, e.at2 + 4, e.at2 + 10, easeExpo)} scale={lim(e.at2 + 4)} glow={0.45 + 0.55 * k} spacing={-0.01} />
      <div style={{ position: "absolute", left: 513 - 70 * bar, top: 1104, width: 140 * bar, height: 5, borderRadius: 3, background: LIME }} />
      <Big text={e.line3} y={1136} size={50} v={ramp(g, e.at3, e.at3 + 10, easeExpo)} weight={700} />
    </div>
  );
};
