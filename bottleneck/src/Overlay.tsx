import React from "react";
import { Img, staticFile } from "remotion";
import { S, TL, keyAt, spoken } from "./data";
import { Cap } from "./components/Type";
import { BN, GX, N, T, camera, chip, closing, gates, project, seek, shutter } from "./world/script";
import { BG_RGB, H, KR, LIME, LIME_RGB, RED, RED_RGB, SAFE, TX, W, WHITE, easeBack, easeExpo, easeIn, easeInOut, easeOut, hit, mix, ramp } from "./theme";

type G = { g: number };
const BAND = `linear-gradient(to bottom, transparent ${SAFE.top - 4}px, #000 ${SAFE.top + 40}px, #000 ${SAFE.bottom - 40}px, transparent ${SAFE.bottom + 4}px)`;
const full: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: W, height: H };
/** how many pixels one metre is at distance d through the film's camera */
const pxPerM = (g: number, d: number) => H / (2 * Math.tan((camera(g).fov * Math.PI) / 360) * d);

// ---- the storyboard pictures: monitors that hang over the line ----------------------------------------------------
const PL = { x: 216, y: 368, w: 648, h: 484 };
type Shot = { n: number; from: number; to: number; gate?: number; dive?: [number, number]; rise?: boolean };
const PLATES: Shot[] = [
  { n: 2, from: T.s2 + 8, to: T.s3 + 2, gate: 0 },
  { n: 3, from: T.s3 + 8, to: T.s4 + 2, gate: 1 },
  { n: 4, from: T.s4 + 6, to: T.s4 + 44, gate: 2, dive: [0.87, 0.48] },         // the camera goes through the tick …
  { n: 5, from: T.s4 + 38, to: T.s5 + 2, gate: 2, rise: true },                 // … and comes out at the planner's board
  { n: 6, from: T.s5 + 8, to: T.s6 + 2, gate: 3 },
  { n: 7, from: T.s6 + 8, to: T.s7 + 2, gate: 4 },
  { n: 8, from: T.s7 + 8, to: T.s8 + 2, gate: 5 },
  { n: 9, from: T.s8 + 2, to: T.s8 + 40 },
  { n: 11, from: T.s10 + 6, to: T.s11 + 2 },
  { n: 10, from: T.s11 + 6, to: T.dock + 16, gate: 0 },
  { n: 12, from: T.lock, to: T.fix + 10, gate: BN },
];

const Plate: React.FC<{ g: number; s: Shot }> = ({ g, s }) => {
  if (g < s.from - 1 || g >= s.to) return null;
  const e = s.rise ? 1 : ramp(g, s.from, s.from + 11, easeExpo), x = s.dive ? 0 : ramp(g, s.to - 7, s.to, easeIn), t = g - s.from;
  const G = s.gate === undefined ? null : gates(g)[s.gate], red = G ? G.red : 0, sway = 6.5 * Math.sin(t * 0.05), col = red > 0.3 ? RED_RGB : LIME_RGB;
  const dive = s.dive ? ramp(g, s.to - 12, s.to, easeIn) : 0, rise = s.rise ? 1 - ramp(g, s.from, s.from + 12, easeOut) : 0;
  const tip = s.gate === undefined ? null : project(g, [GX(s.gate), 5.6, 0]), show = Math.min(1, e * 2) * (1 - x), py = PL.y + 5 * Math.sin(t * 0.06);
  return (
    <>
      {tip && show > 0.05 ? (
        <svg width={W} height={H} style={{ ...full, opacity: 0.75 * show * (1 - dive) }}>
          <line x1={W / 2} y1={py + PL.h + 6} x2={tip[0]} y2={tip[1]} stroke={`rgb(${col})`} strokeWidth={2.5} strokeDasharray="4 9" />
          <circle cx={tip[0]} cy={tip[1]} r={7} fill={`rgb(${col})`} />
        </svg>
      ) : null}
      <div style={{ position: "absolute", left: PL.x, top: py, width: PL.w, height: PL.h, opacity: show, transform: `perspective(1500px) translateX(${(1 - e) * 560 - x * 560}px) rotateY(${(1 - e) * -64 + x * 64 + sway}deg) rotateX(${2.6 * Math.sin(t * 0.034)}deg)`, borderRadius: 22, overflow: "hidden", border: `2.5px solid rgba(${col},0.9)`, boxShadow: `0 0 0 1px rgba(255,255,255,0.05), 0 0 52px rgba(${col},${0.26 + 0.3 * red}), 0 34px 70px rgba(0,0,0,0.7)`, background: "#0a0a0c" }}>
        <Img src={staticFile(`scenes/scene_${String(s.n).padStart(2, "0")}.png`)} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", objectFit: "cover", transformOrigin: s.dive ? `${s.dive[0] * 100}% ${s.dive[1] * 100}%` : "50% 50%", transform: `translateX(${-sway * 1.5}px) scale(${1.09 - 0.05 * ramp(t, 0, 90) + 9 * dive * dive + 1.6 * rise})`, filter: dive > 0.02 || rise > 0.02 ? `blur(${10 * Math.max(dive, rise)}px) brightness(${1 + 1.4 * Math.max(dive, rise)})` : undefined }} />
        <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(to bottom, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, rgba(0,0,0,0) 1px, rgba(0,0,0,0) 4px)" }} />
        <div style={{ position: "absolute", inset: 0, background: `rgba(${RED_RGB},${0.22 * red})` }} />
        <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 60px rgba(0,0,0,0.6)" }} />
        {[[14, 14, 1, 1], [PL.w - 44, 14, -1, 1], [14, PL.h - 44, 1, -1], [PL.w - 44, PL.h - 44, -1, -1]].map(([l, tp, sx, sy], k) => <div key={k} style={{ position: "absolute", left: l, top: tp, width: 26, height: 26, borderLeft: sx > 0 ? `3px solid rgb(${col})` : undefined, borderRight: sx < 0 ? `3px solid rgb(${col})` : undefined, borderTop: sy > 0 ? `3px solid rgb(${col})` : undefined, borderBottom: sy < 0 ? `3px solid rgb(${col})` : undefined }} />)}
      </div>
    </>
  );
};

// ---- light and effects --------------------------------------------------------------------------------------------
/** a ring that goes out from a point */
const Ring: React.FC<{ g: number; at: number; len: number; p: number[] | null; r1: number; rgb: string; w?: number }> = ({ g, at, len, p, r1, rgb, w = 16 }) => {
  const u = (g - at) / len;
  if (!p || u <= 0 || u >= 1) return null;
  const r = 30 + r1 * easeOut(u);
  return <div style={{ position: "absolute", left: p[0] - r, top: p[1] - r, width: 2 * r, height: 2 * r, borderRadius: "50%", border: `${w * (1 - u) + 2}px solid rgba(${rgb},${0.85 * (1 - u)})`, boxShadow: `0 0 40px rgba(${rgb},${0.5 * (1 - u)}), inset 0 0 40px rgba(${rgb},${0.3 * (1 - u)})`, boxSizing: "border-box" }} />;
};

export const Effects: React.FC<G> = ({ g }) => {
  const G_ = gates(g), ch = chip(g), [target, since] = seek(g), sh = shutter(g), cl = closing(g);
  const scan = ramp(g, 1, 12, easeInOut), radar = ramp(g, T.s12 + 4, T.s12 + 12) * (1 - ramp(g, T.lock + 2, T.lock + 12));
  const warn = 0.55 * hit(g, T.shock, 34) + 0.5 * ramp(g, T.s12 - 34, T.s12 - 12) * (1 - ramp(g, T.s12 + 4, T.s12 + 18)) + (g >= T.settle && g < T.fix ? 0.13 + 0.05 * Math.sin(g * 0.35) : 0);
  const C = project(g, [20, 1, 0]), tp = target >= 0 ? project(g, [GX(target), 2.8, 0]) : null, cp = ch.s > 0.05 ? project(g, ch.p) : null;
  const hour = g >= T.shut - 4 && g < T.s8 ? ramp(g, T.shut - 4, T.shut + 6, easeBack) * (1 - ramp(g, T.s8 - 6, T.s8)) : 0;
  return (
    <div style={full}>
      {/* the neon of the gates blooms */}
      {G_.map((s, i) => {
        const p = project(g, [GX(i), 2.7, 0]);
        if (!p || p[2] > 160) return null;
        const power = s.on * (0.5 + 0.5 * Math.max(s.red, s.boost)) + 0.6 * s.boost, r = Math.min(700, pxPerM(g, p[2]) * (3.6 + 2.4 * Math.max(s.red, s.boost))), rgb = s.red > 0.3 ? RED_RGB : LIME_RGB;
        return power < 0.03 ? null : <div key={i} style={{ position: "absolute", left: p[0] - r, top: p[1] - r, width: 2 * r, height: 2 * r, borderRadius: "50%", mixBlendMode: "screen", background: `radial-gradient(circle, rgba(${rgb},${Math.min(0.5, 0.2 * power)}) 0%, rgba(${rgb},${Math.min(0.2, 0.07 * power)}) 40%, rgba(${rgb},0) 70%)` }} />;
      })}
      {/* S1: out of the dark, a scan */}
      <div style={{ ...full, background: "#000", opacity: 1 - ramp(g, 1.5, 9) }} />
      {g < 14 ? <div style={{ ...full, WebkitMaskImage: BAND, maskImage: BAND }}><div style={{ position: "absolute", left: mix(-240, W + 40, scan), top: 0, width: 240, height: H, background: `linear-gradient(to right, rgba(${LIME_RGB},0) 0%, rgba(${LIME_RGB},0.22) 80%, rgba(${LIME_RGB},1) 97%, #fff 100%)` }} /></div> : null}
      {/* S7: the hourglass */}
      {hour > 0.01 ? (
        <svg width={140} height={170} viewBox="-70 -85 140 170" style={{ position: "absolute", left: 838, top: 900, transform: `scale(${hour}) rotate(${(g - T.shut) * (g - T.shut) * 0.55}deg)` }}>
          <path d="M-42 -70 H42 M-42 70 H42 M-34 -70 C-34 -20 -6 -12 -6 0 C-6 12 -34 20 -34 70 M34 -70 C34 -20 6 -12 6 0 C6 12 34 20 34 70" fill="none" stroke={sh !== null && sh < 0.4 ? RED : LIME} strokeWidth={9} strokeLinecap="round" />
          <path d="M-18 -44 H18 L0 -8 Z M-24 62 H24 L0 34 Z" fill={sh !== null && sh < 0.4 ? RED : LIME} />
        </svg>
      ) : null}
      {/* S6: code streams across */}
      {g >= T.s6 + 4 && g < T.s6 + 70 ? <div style={{ ...full, opacity: ramp(g, T.s6 + 4, T.s6 + 12) * (1 - ramp(g, T.s6 + 54, T.s6 + 70)) }}>{Array.from({ length: 16 }, (_, k) => { const sp = 30 + 22 * ((k * 7) % 5), x = W + 200 - (((g - T.s6) * sp + k * 331) % (W + 520)); return <div key={k} style={{ position: "absolute", left: x, top: 900 + ((k * 53) % 300), fontFamily: "ui-monospace, Menlo, monospace", fontWeight: 700, fontSize: 24 + ((k * 5) % 3) * 6, color: LIME, opacity: 0.3 + 0.1 * (k % 4), whiteSpace: "nowrap", textShadow: `0 0 12px rgba(${LIME_RGB},0.6)` }}>{["</>", "{ }", "0101", "fn()", "=>", "[ ]", "if ( )", "0x1F"][k % 8]}</div>; })}</div> : null}
      {/* S10: the chip sends out waves */}
      {g >= T.s10 + 12 && g < T.s11 + 30 ? [0, 1, 2].map((q) => { const per = 26, at = T.s10 + 12 + Math.floor((g - T.s10 - 12 - q * 9) / per) * per + q * 9; return <Ring key={q} g={g} at={at} len={per} p={cp} r1={330} rgb={LIME_RGB} w={7} />; }) : null}
      <Ring g={g} at={T.dock} len={22} p={project(g, [GX(0), 4.6, 0])} r1={420} rgb={LIME_RGB} />
      {/* S12: the radar, and the target that looks for the gate */}
      {radar > 0.01 && C ? <div style={{ ...full, opacity: radar, WebkitMaskImage: BAND, maskImage: BAND }}><div style={{ position: "absolute", left: C[0] - 900, top: C[1] - 900, width: 1800, height: 1800, borderRadius: "50%", background: `conic-gradient(from ${(g - T.s12) * 13}deg, rgba(${LIME_RGB},0.34) 0deg, rgba(${LIME_RGB},0.1) 26deg, rgba(${LIME_RGB},0) 60deg, rgba(${LIME_RGB},0) 360deg)`, WebkitMaskImage: "radial-gradient(circle, #000 30%, transparent 70%)", maskImage: "radial-gradient(circle, #000 30%, transparent 70%)" }} />{[260, 480, 700].map((r) => <div key={r} style={{ position: "absolute", left: C[0] - r, top: C[1] - r, width: 2 * r, height: 2 * r, borderRadius: "50%", border: `1.5px solid rgba(${LIME_RGB},0.2)`, boxSizing: "border-box" }} />)}</div> : null}
      {tp ? (() => {
        const locked = g >= T.lock, r = (locked ? mix(120, 84, ramp(g, T.lock, T.lock + 8, easeOut)) : 96) * (1 + 0.5 * (1 - ramp(since, 0, 4, easeOut))), o = (locked ? 0.6 + 0.4 * (Math.sin((g - T.lock) * 1.1) > 0 ? 1 : 0.4) : 1) * (1 - ramp(g, T.fix - 4, T.fix + 6));
        return (
          <svg width={W} height={H} style={{ ...full, opacity: o }}>
            <g transform={`translate(${tp[0]} ${tp[1]})`} stroke={RED} fill="none" strokeLinecap="round">
              <circle r={r} strokeWidth={5} /><circle r={r * 0.56} strokeWidth={3} opacity={0.8} />
              {[0, 90, 180, 270].map((a) => <line key={a} x1={r * 0.72} y1={0} x2={r * 1.3} y2={0} strokeWidth={5} transform={`rotate(${a + (locked ? 0 : g * 6)})`} />)}
            </g>
          </svg>
        );
      })() : null}
      {/* the hits */}
      <Ring g={g} at={T.stop} len={18} p={[W / 2, 1180]} r1={760} rgb={LIME_RGB} />
      <Ring g={g} at={T.shock} len={24} p={project(g, [GX(5), 2.6, 0])} r1={1250} rgb={RED_RGB} w={26} />
      <Ring g={g} at={T.shock + 5} len={24} p={project(g, [GX(5), 2.6, 0])} r1={1000} rgb={RED_RGB} w={10} />
      <Ring g={g} at={T.fix} len={26} p={project(g, [GX(BN), 2.6, 0])} r1={1300} rgb={LIME_RGB} w={24} />
      <Ring g={g} at={T.fix + 7} len={26} p={project(g, [GX(BN), 2.6, 0])} r1={1000} rgb={LIME_RGB} w={10} />
      <div style={{ ...full, background: "#fff", opacity: 0.42 * hit(g, T.stop, 5) }} />
      <div style={{ ...full, background: RED, opacity: 0.3 * hit(g, T.shock, 9) }} />
      <div style={{ ...full, background: LIME, opacity: 0.3 * hit(g, T.fix, 9) }} />
      <div style={{ ...full, opacity: Math.min(1, warn), background: `radial-gradient(ellipse 75% 62% at 50% 50%, rgba(${RED_RGB},0) 48%, rgba(${RED_RGB},0.55) 100%)` }} />
      {/* the pictures */}
      {PLATES.map((s) => <Plate key={s.n} g={g} s={s} />)}
      {/* the edges of the frame fall off; under the type the picture is held down */}
      <div style={{ ...full, background: `radial-gradient(ellipse 82% 66% at 50% 48%, rgba(${BG_RGB},0) 62%, rgba(${BG_RGB},0.4) 100%)` }} />
      <div style={{ ...full, background: `linear-gradient(to bottom, rgba(${BG_RGB},0) 63%, rgba(${BG_RGB},0.5) 70%, rgba(${BG_RGB},0.72) 84%, rgba(${BG_RGB},0.35) 100%)`, opacity: 1 - cl.black }} />
      <div style={{ ...full, background: "#000", opacity: cl.black }} />
    </div>
  );
};

// ---- type -------------------------------------------------------------------------------------------------------
/** a key word: it lands larger than it is, its letters closing in, and it glows for a moment */
const Key: React.FC<{ g: number; text: string; at: number; to: number; y: number; size: number; colour?: string; lines?: string[] }> = ({ g, text, at, to, y, size, colour = LIME, lines }) => {
  if (g < at - 1 || g >= to) return null;
  const v = ramp(g, at - 1, at + 9, easeExpo), pop = hit(g, at, 12), out = ramp(g, to - 5, to), rows = lines ?? [text], LH = Math.round(size * 1.12);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 2 * TX, height: H, clipPath: `inset(${SAFE.top}px ${2 * TX - SAFE.right}px ${H - SAFE.bottom}px ${SAFE.left}px)` }}>
      <div style={{ position: "absolute", left: 0, width: 2 * TX, top: y - (rows.length * LH) / 2, textAlign: "center", fontFamily: KR, fontWeight: 900, fontSize: size, lineHeight: `${LH}px`, color: colour, whiteSpace: "nowrap", opacity: Math.min(1, v * 2.5) * (1 - out), letterSpacing: `${mix(0.3, -0.01, v)}em`, paddingLeft: `${mix(0.3, 0, v)}em`, boxSizing: "border-box", transform: `scale(${mix(1.4, 1, v) + 0.04 * pop})`, transformOrigin: `50% 50%`, filter: v < 0.9 ? `blur(${7 * (1 - v)}px)` : undefined, textShadow: `0 0 ${Math.round(size * 0.45)}px rgba(${colour === RED ? RED_RGB : LIME_RGB},${0.3 + 0.5 * pop}), 0 4px 22px rgba(0,0,0,0.8)` }}>
        {rows.map((r, i) => <div key={i} style={{ color: i === rows.length - 1 || rows.length === 1 ? colour : WHITE }}>{r}</div>)}
      </div>
    </div>
  );
};

const KEY_SIZE: Record<string, number> = { "영업": 176, "제안": 176, "기획": 176, "디자인": 164, "개발": 176, "경영진?": 160, "쉬운 곳?": 156, "해결해야 할 곳?": 116 };

export const Type: React.FC<G & { only?: boolean }> = ({ g, only = false }) => {
  const v8 = spoken(8), cl = closing(g);
  return (
    <div style={full}>
      {/* the narration, word by word */}
      {TL.scenes.flatMap((s) => s.caps.map((b, i) => (b.own ? null : <Cap key={`${s.n}-${i}`} n={s.n} i={i} b={b} g={g} yc={b.lines.length > 1 ? 1496 : 1510} />)))}
      {/* S1: the question */}
      <Cap n={1} i={0} b={S(1).caps[0]} g={g} yc={1420} weight={900} glow={0.3 + 0.5 * hit(g, T.stop, 20)} />
      {/* the key word of each scene, when it is said */}
      {TL.scenes.filter((s) => KEY_SIZE[s.key]).map((s) => <Key key={s.n} g={g} text={s.key} at={keyAt(s.n)} to={s.n === 12 ? T.fix + 4 : s.n === 11 ? S(12).from : s.to} y={1338} size={KEY_SIZE[s.key]} colour={s.n === 7 && g >= T.shock ? RED : LIME} />)}
      {/* S8: a part is not the whole */}
      <Key g={g} text="" lines={["부분의 생산성 ≠", "전체의 생산성"]} at={v8[1][0]} to={S(9).from} y={1326} size={88} />
      {/* S9 */}
      <Key g={g} text="BOTTLENECK" at={S(9).from + 8} to={S(10).from} y={1332} size={122} />
      <Cap n={9} i={0} b={S(9).caps[0]} g={g} yc={1490} />
      {/* S10 */}
      <Key g={g} text="" lines={["WHERE TO", "APPLY AI?"]} at={S(10).from + 12} to={S(11).from} y={1330} size={98} />
      {/* the ending: on black, in the middle */}
      {cl.black > 0.2 || only ? <Cap n={13} i={0} b={S(13).caps[0]} g={g} yc={960} weight={900} glow={0.5} /> : null}
    </div>
  );
};

