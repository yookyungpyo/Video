import React from "react";
import { Img, staticFile } from "remotion";
import { DIVIDER, T, nat, part } from "../data";
import { Burst, Glow, Layer, Ring, Stage, cam, camMix, onScreen } from "../components/Stage";
import { BACK, HI, KR, LIME, TEXT, TX, easeExpo, easeIn, easeInOut, hit, mix, ramp, spring, wobble } from "../theme";

/** S01 — the question. Character, words and question marks are there on the first frame; the camera pushes in at once. */
export const Hook: React.FC<{ g: number }> = ({ g }) => {
  const s = T(1), f = g - s.from, dur = s.to - s.from;
  if (f > dur + 6) return null;
  const { w, h } = nat(1);
  const mk = s.words.b[0];
  const push = ramp(f, 0, 12, easeExpo), out = ramp(f, dur - 3, dur + 5, easeIn);
  const c = cam(1 + 0.3 * push + 0.07 * ramp(f, 12, dur) + 0.06 * ramp(f, mk - 1, mk + 6, easeExpo), 0.5, mix(0.5, 0.45, push));
  const q1 = part(1, "q1"), q2 = part(1, "q2");
  const mid = (p: { x: number; y: number; w: number; h: number }): [number, number] => [p.x + p.w / 2, p.y + p.h / 2];
  const pop = (at: number) => `translateY(${Math.sin((f + at * 7) * 0.13) * 7}px) rotate(${wobble(f, at) * -9}deg) scale(${1 + 0.32 * wobble(f, at)})`;
  // more question marks, one after the other: copies of the two drawn ones, smaller and turned
  const more = [
    { p: q2, x: 0.5, y: 0.125, k: 0.56, rot: -10, at: 14 },
    { p: q1, x: 0.115, y: 0.43, k: 0.5, rot: -16, at: 21 },
    { p: q2, x: 0.875, y: 0.455, k: 0.46, rot: 18, at: 28 },
  ];
  return (
    <Stage n={1} c={c} dx={-out * 1300} filter={out > 0.01 ? `blur(${out * 9}px)` : undefined}>
      <Layer n={1} name="q1" origin={mid(q1)} transform={pop(2)} />
      <Layer n={1} name="q2" origin={mid(q2)} transform={pop(8)} />
      {more.map((m, i) => {
        const v = spring(f, m.at, 0.3);
        return v <= 0 ? null : <Img key={i} src={staticFile(m.p.file)} style={{ position: "absolute", left: (m.x - m.p.w / 2) * w, top: (m.y - m.p.h / 2) * h, width: m.p.w * w, height: m.p.h * h, transform: `translateY(${Math.sin((f + i * 20) * 0.12) * 6}px) rotate(${m.rot + wobble(f, m.at) * 12}deg) scale(${m.k * v})`, opacity: Math.min(1, v * 2) }} />;
      })}
      <Ring x={w * 0.5} y={h * 0.47} r={w * (0.2 + 0.5 * ramp(f, mk, mk + 14, easeExpo))} a={hit(f, mk, 14) * 0.5} width={14} />
    </Stage>
  );
};

/** a word of the role typography on the screen */
const Role: React.FC<{ text: string; x: number; y: number; size: number; right?: boolean; opacity?: number; mark?: number; dx?: number }> = ({ text, x, y, size, right, opacity = 1, mark = 0, dx = 0 }) =>
  opacity <= 0.002 ? null : (
    <div style={{ position: "absolute", top: y, ...(right ? { right: 1080 - x } : { left: x }), height: size * 1.14, lineHeight: `${size * 1.14}px`, fontFamily: KR, fontSize: size, fontWeight: 800, letterSpacing: "-0.03em", color: TEXT, whiteSpace: "nowrap", opacity, transform: `translateX(${dx}px)`, padding: "0 0.14em", marginLeft: "-0.02em" }}>
      <span style={{ position: "absolute", inset: "0.06em 0 0.02em 0", borderRadius: "0.12em", background: LIME, transformOrigin: "0 50%", transform: `scaleX(${mark})` }} />
      <span style={{ position: "relative" }}>{text}</span>
    </div>
  );

/** a brick with two studs: what the Player builds */
const Brick: React.FC<{ text: string; x: number; y: number; colour: string; g: number; at: number; dx: number }> = ({ text, x, y, colour, g, at, dx }) => {
  if (g < at - 6) return null;
  const fall = ramp(g, at - 6, at, easeIn), wb = wobble(g, at, 1.3);
  const W_ = 262, H_ = 84;
  return (
    <div style={{ position: "absolute", left: x - W_ / 2 + dx, top: y - H_ - (1 - fall) * 300, width: W_, height: H_, opacity: ramp(g, at - 6, at - 3), transformOrigin: "50% 100%", transform: `scale(${1 + 0.07 * wb}, ${1 - 0.15 * wb})` }}>
      {[0.27, 0.73].map((u) => <div key={u} style={{ position: "absolute", left: W_ * u - 30, top: -15, width: 60, height: 22, borderRadius: "9px 9px 0 0", background: colour, boxShadow: "inset 0 5px 0 rgba(255,255,255,0.35)" }} />)}
      <div style={{ position: "absolute", inset: 0, borderRadius: 16, background: colour, boxShadow: "inset 0 -9px 0 rgba(0,0,0,0.09), inset 0 6px 0 rgba(255,255,255,0.35), 0 14px 22px rgba(90,80,84,0.22)", fontFamily: KR, fontWeight: 800, fontSize: 44, letterSpacing: "-0.02em", color: TEXT, textAlign: "center", lineHeight: `${H_ - 4}px` }}>{text}</div>
    </div>
  );
};

/** S02–S04 — one shot on the picture of the two types: the halves meet, the camera goes to the Maker and his bulb,
 *  the ideas fly over to the Player and are built up as bricks. Neither side is shown larger or longer than the other. */
export const Types: React.FC<{ g: number }> = ({ g }) => {
  const a = T(2), b = T(3), p = T(4);
  if (g < a.from - 7 || g > p.to + 9) return null;
  const f = g - a.from;
  const N = nat(2), D = DIVIDER;
  const t3 = ramp(g, b.from - 3, b.from + 13, easeInOut), t4 = ramp(g, p.from - 3, p.from + 11, easeInOut);
  const base = camMix(camMix(cam(1), cam(1.22, 0.46, 0.36), t3), cam(1.22, 0.58, 0.6), t4);
  const c = { ...base, s: base.s + 0.04 * ramp(g, a.from, b.from) * (1 - t3) + 0.04 * ramp(g, b.from + 13, p.from) * (1 - t4) + 0.04 * ramp(g, p.from + 11, p.to) };
  const inn = ramp(f, -6, 9, easeExpo), out = ramp(g, p.to - 3, p.to + 8, easeIn);
  const dxL = -(1 - inn) * 900 - out * 1150, dxR = (1 - inn) * 900 + out * 1150;
  const polyL = `polygon(0px 0px, ${D.top * N.w}px 0px, ${D.bottom * N.w}px ${N.h}px, 0px ${N.h}px)`;
  const polyR = `polygon(${D.top * N.w}px 0px, ${N.w}px 0px, ${N.w}px ${N.h}px, ${D.bottom * N.w}px ${N.h}px)`;
  const veilR = 0.74 * t3 * (1 - t4), veilL = 0.74 * t4 * (1 - out);
  const line = ramp(f, 7, 17, easeInOut) * (1 - ramp(g, p.to - 4, p.to));
  // the bulb: unlit until the Maker imagines
  const LIT = b.from + b.words.a[1];
  const bx = 0.3255 * N.w, by = 0.2 * N.h, bp = part(2, "bulb");
  const on = ramp(g, LIT, LIT + 3);
  const glass = `ellipse(${0.1 * N.w}px ${0.16 * N.h}px at ${(0.3255 - bp.x) * N.w}px ${(0.232 - bp.y) * N.h}px)`;
  // kinetic words: ideas leave the bulb …
  const chips = [
    { t: "상상", at: LIT, y: 815, rot: -3 },
    { t: "아이디어", at: b.from + b.words.b[0], y: 915, rot: 2 },
    { t: "새로운 일", at: b.from + b.words.c[0], y: 1015, rot: -2 },
  ];
  const bulb = onScreen(2, c, 0.3255, 0.2), held = onScreen(2, c, 0.66, 0.76);
  // … and the Player builds them: three bricks, one by one
  const bricks = [
    { t: "아이디어", at: p.from + p.words.a[1], y: 1064, col: HI },
    { t: "구현", at: p.from + p.words.a[3], y: 974, col: LIME },
    { t: "수행", at: p.from + p.words.b[2], y: 884, col: LIME },
  ];
  // role typography: enters from both sides, then each becomes the headline of its own scene
  const LA = a.from + a.words.b[1];
  const mIn = ramp(g, LA, LA + 10, easeExpo), pIn = ramp(g, LA + 5, LA + 15, easeExpo);
  const up = ramp(g, b.from - 2, b.from + 9, easeInOut);
  const makerOut = ramp(g, p.from - 3, p.from + 5, easeIn), playerHead = ramp(g, p.from - 1, p.from + 9, easeExpo);
  const fadeEnd = 1 - ramp(g, p.to - 3, p.to);
  const shake = hit(g, bricks[0].at, 5) + hit(g, bricks[1].at, 5) + hit(g, bricks[2].at, 5);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, transform: `translateY(${shake * 5 * Math.sin(g * 2.6)}px)` }}>
        <Stage n={2} c={c} dx={dxL} clip={polyL}>
          <Layer n={2} name="bulb" opacity={0.92 * (1 - on)} clip={glass} filter="grayscale(1) brightness(1.03) contrast(0.92)" />
          <Layer n={2} name="bulb" opacity={on} origin={[0.3255, 0.2]} transform={`scale(${1 + 0.16 * wobble(g, LIT) + 0.012 * Math.sin(g * 0.25)})`} />
          <Glow x={bx} y={by} r={N.w * (0.16 + 0.2 * ramp(g, LIT, LIT + 10, easeExpo))} a={hit(g, LIT, 16) * 0.75} colour="250,255,120" />
          <Ring x={bx} y={by} r={N.w * (0.08 + 0.3 * ramp(g, LIT, LIT + 16, easeExpo))} a={hit(g, LIT, 16) * 0.8} width={12} />
          <Burst x={bx} y={by} f={g} at={LIT} reach={N.w * 0.3} n={16} size={N.w * 0.02} len={20} up={0.1} />
          {chips.slice(1).map((ch, i) => <Burst key={i} x={bx} y={by} f={g} at={ch.at} reach={N.w * 0.2} n={8} size={N.w * 0.014} len={14} seed={i + 4} up={0.05} />)}
          <div style={{ position: "absolute", inset: 0, background: `rgba(${BACK},${veilL})` }} />
        </Stage>
        <Stage n={2} c={c} dx={dxR} clip={polyR}>
          {bricks.map((br, i) => <Ring key={i} x={0.66 * N.w} y={0.77 * N.h} r={N.w * (0.05 + 0.16 * ramp(g, br.at, br.at + 13, easeExpo))} a={hit(g, br.at, 13) * 0.85} width={9} />)}
          <Glow x={0.66 * N.w} y={0.77 * N.h} r={N.w * 0.2} a={hit(g, p.from + 9, 14) * 0.8} colour="250,255,120" />
          <div style={{ position: "absolute", inset: 0, background: `rgba(${BACK},${veilR})` }} />
        </Stage>
        <Stage n={2} c={c} plate="layers/blank.png" soft={false}>
          <svg width={N.w} height={N.h} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: line > 0 ? 1 : 0 }}>
            <line x1={D.top * N.w} y1={0} x2={mix(D.top, D.bottom, line) * N.w} y2={line * N.h} stroke={LIME} strokeWidth={34} opacity={0.22 + 0.5 * hit(f, 16, 12)} strokeLinecap="round" />
            <line x1={D.top * N.w} y1={0} x2={mix(D.top, D.bottom, line) * N.w} y2={line * N.h} stroke="#FFFFFF" strokeWidth={13} strokeLinecap="round" />
          </svg>
        </Stage>
        {/* the ideas */}
        {chips.map((ch, i) => {
          if (g < ch.at) return null;
          const v = spring(g, ch.at, 0.28), go = ramp(g, ch.at, ch.at + 9, easeExpo);
          const fly = ramp(g, p.from - 2 + i * 2, p.from + 8 + i * 2, easeInOut);
          if (fly >= 1) return null;
          const x0 = mix(bulb.x, 930, go), y0 = mix(bulb.y, ch.y, go) + Math.sin((g + i * 9) * 0.11) * 4;
          const x = mix(x0, held.x, fly), y = mix(y0, held.y, fly) - Math.sin(fly * Math.PI) * 120;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: y, transform: `translate(${mix(-100, -50, fly)}%, -50%) rotate(${ch.rot * (1 - fly)}deg) scale(${v * (1 - 0.75 * fly)})`, transformOrigin: "100% 50%", opacity: 1 - ramp(fly, 0.8, 1), background: LIME, borderRadius: 18, padding: "10px 24px 12px", fontFamily: KR, fontWeight: 800, fontSize: 46, letterSpacing: "-0.02em", color: TEXT, whiteSpace: "nowrap", boxShadow: "0 12px 24px rgba(90,80,84,0.2)" }}>{ch.t}</div>
          );
        })}
        {bricks.map((br, i) => <Brick key={i} text={br.t} x={292} y={br.y} colour={br.col} g={g} at={br.at} dx={-out * 1150} />)}
      </div>
      {/* MAKER / PLAYER */}
      <Role text="MAKER" x={TX} y={mix(574, 372, up)} size={mix(84, 120, up)} dx={-(1 - mIn) * 560 - makerOut * 760} opacity={(g >= LA ? 1 : 0) * (1 - makerOut)} mark={ramp(g, b.from + b.cues.name - 1, b.from + b.cues.name + 8, easeExpo)} />
      <Role text="PLAYER" x={930} y={574} size={84} right dx={(1 - pIn) * 560 + up * 420} opacity={(g >= LA + 5 ? 1 : 0) * (1 - up)} />
      <Role text="PLAYER" x={TX} y={372} size={120} dx={(1 - playerHead) * 1000} opacity={(g >= p.from - 1 ? 1 : 0) * fadeEnd} mark={ramp(g, p.from + p.cues.name - 1, p.from + p.cues.name + 8, easeExpo)} />
    </>
  );
};
