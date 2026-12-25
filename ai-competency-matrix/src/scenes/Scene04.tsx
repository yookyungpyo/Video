import React from "react";
import { Ink } from "../components/Ink";
import { clamp, inCubic, mix, outExpo, rnd, seg, smooth, step, swell } from "../components/motion";
import { Ball, Bin, Burst, Card, Mood, Robot } from "../components/Props";
import { BASE, BLUE, INK, LINE, RED, T, W } from "../config/tokens";
import { Place, SceneProps } from "./common";

/** 04 · the junior and the agent: one instruction, and the agent is everywhere at once.
 *  05 · AI SLOP: results pour out and look great — until someone checks them. Glitch, dead stop, bin.
 *  Both scenes are one continuous take, so they share the agent's path and the table of result cards. */
const A = T.s04, B = T.s05;
const bell = (t: number) => Math.sin(Math.PI * clamp(t));
const STOPS = [800, 640, 930, 700, 880, 790];

const robotAt = (f: number) => {
  const still = Math.min(f, B.glitch[0]);                 // nothing idles after the stop
  let x = STOPS[0], dir = 0, stretch = 0;
  A.darts.forEach((at, j) => { const t = seg(f, at, at + 5); x = mix(x, STOPS[j + 1], outExpo(t)); if (t > 0 && t < 1) { dir = Math.sign(STOPS[j + 1] - STOPS[j]); stretch = 0.3 * bell(t); } });
  const awake = f >= A.wake, work = smooth(seg(f, 360, 366)), dead = smooth(seg(f, B.freeze[1], B.freeze[1] + 18));
  let y = 1010 + Math.sin(still * (awake ? 0.22 : 0.09)) * (awake ? 6 : 3) - 34 * swell(f, A.wake, 3) - 40 * work;
  let rot = dir * 9 * (stretch / 0.3) + work * 4 * Math.sin(still * 1.3);
  const flail = 42 + 34 * Math.sin(still * 1.9);
  let armL = awake ? mix(mix(24, 62, step(f, A.darts[4] + 6, 3, 0.6)), flail, work) : -12;
  let armR = awake ? mix(mix(24, 62, step(f, A.darts[4] + 8, 3, 0.6)), 42 + 34 * Math.sin(still * 1.9 + 2.1), work) : -12;
  x = mix(x, 968, dead); y = mix(y, 1100, dead); rot = mix(rot, 15, dead); armL = mix(armL, -14, dead); armR = mix(armR, -14, dead);
  const mood: Mood = f >= B.glitch[0] ? "error" : work > 0.5 ? "work" : awake ? "happy" : "sleep";
  return { x, y, rot, mood, on: awake ? 1 - 0.85 * dead : 0, armL, armR, stretch, dir };
};

type Slot = { x: number; y: number; k: number; rot: number; born: number };
const SLOTS: Slot[] = [
  [600, 770, 0, -6], [770, 705, 1, 4], [935, 775, 2, 8],
  [690, 870, 2, -9], [880, 885, 0, 6], [560, 912, 1, 7], [985, 915, 1, -5], [650, 1020, 0, 5], [930, 1030, 2, -8],
  [790, 1105, 1, 3], [612, 1100, 2, -4], [965, 1140, 0, 9], [845, 790, 0, -3],
].map(([x, y, k, rot], i) => ({ x, y, k, rot, born: i < 3 ? A.cards[i] : B.burst[0] + (i - 3) * 1.8 }));
const BINX = 800, RIM = BASE - 128;
const RANK = SLOTS.map((s, i) => ({ i, d: Math.hypot(s.x - BINX, s.y - RIM) })).sort((a, b) => a.d - b.d).map((o) => o.i);
const scanAt = (s: Slot) => B.scan[0] + ((s.y - 690) / 470) * (B.scan[1] - B.scan[0] - 2);
const GOOD = [1, 9];

const Cards: React.FC<{ f: number }> = ({ f }) => (
  <>
    {SLOTS.map((s, i) => {
      if (f < s.born) return null;
      const still = Math.min(f, B.glitch[0]);
      const r = robotAt(s.born), t = outExpo(seg(f, s.born, s.born + 8)), pop = step(f, s.born, 2.2, 0.5);
      const cr = B.fall[0] + RANK.indexOf(i) * 2.25, c = seg(f, cr, cr + 5), fl = seg(f, cr + 4, cr + 17);
      if (fl >= 1) return null;
      const bad = GOOD.includes(i) ? 0 : smooth(seg(f, scanAt(s), scanAt(s) + 3)), badge = GOOD.includes(i) ? 0 : step(f, scanAt(s), 2.2, 0.5);
      let x = mix(r.x, s.x, t) + Math.sin(still * 0.13 + i * 2.1) * 3, y = mix(r.y, s.y, t) + Math.sin(still * 0.17 + i * 1.3) * 5;
      const tx = BINX + (rnd(i, 5) - 0.5) * 60;
      x = mix(x, tx, fl); y = mix(y, RIM + 12, fl * fl) - 70 * Math.sin(Math.PI * fl) * (1 - fl);
      const rot = s.rot + Math.sin(still * 0.11 + i) * 2 + c * 30 + fl * 260 * (i % 2 ? 1 : -1);
      return c < 0.55
        ? <Card key={i} x={x} y={y} s={1.22 * pop * (1 - 0.55 * c)} rot={rot} kind={s.k} sw={LINE} bad={bad} badge={badge * (1 - c * 1.8 > 0 ? 1 - c * 1.8 : 0)} />
        : <Ball key={i} x={x} y={y} s={1.15 * (1 + 0.25 * (1 - seg(c, 0.55, 1)))} rot={rot} sw={LINE} />;
    })}
  </>
);

const Junior: React.FC<{ f: number; sad: boolean }> = ({ f, sad }) => {
  if (sad) {
    const s = 2.2, sw = LINE / s, shake = f >= B.freeze[1] ? Math.sin((f - B.freeze[1]) * 0.42) * 1.3 * (1 - 0.6 * seg(f, 420, 450)) : 0;
    return (
      <Place x={40} y={BASE - 226 * s} s={s}>
        <g transform={`rotate(${shake} 100 226)`}><Ink panel="p05" groups={["man"]} sw={sw} /></g>
        <Ink panel="p05" groups={["rays"]} sw={sw} d={seg(f, B.freeze[0], B.freeze[0] + 4)} fill={false} spread={0.7} />
      </Place>
    );
  }
  const s = 2.05, sw = LINE / s, still = Math.min(f, B.glitch[0]);
  return (
    <Place x={30} y={BASE - 251 * s} s={s}>
      <g transform={`rotate(${0.9 * Math.sin(still * 0.21)} 120 251)`}><Ink panel="p04" groups={["man"]} sw={sw} d={seg(f, 268, 280)} /></g>
      <Ink panel="p04" groups={["laptop"]} sw={sw} d={seg(f, 270, 282)} />
    </Place>
  );
};

const Agent: React.FC<{ f: number }> = ({ f }) => {
  const r = robotAt(f);
  return (
    <>
      {r.stretch > 0.04 ? [0, 1, 2].map((k) => <line key={k} x1={r.x - r.dir * (104 + k * 18)} y1={r.y - 40 + k * 44} x2={r.x - r.dir * (104 + k * 18 + 150 * r.stretch + 30)} y2={r.y - 40 + k * 44} stroke={BLUE} strokeWidth={LINE} strokeLinecap="round" opacity={r.stretch * 3} />) : null}
      <Robot x={r.x} y={r.y} s={1.5} rot={r.rot} sw={LINE} mood={r.mood} on={r.on} armL={r.armL} armR={r.armR} stretch={r.stretch} />
      <Burst x={r.x} y={r.y - 110} t={seg(f, A.wake, A.wake + 11)} n={7} r0={26} r1={64} len={26} sw={LINE} color={BLUE} arc={[180, 360]} />
    </>
  );
};

export const Scene04: React.FC<SceneProps> = ({ f }) => {
  const e = 1 - outExpo(seg(f, 270, 282));
  return (
    <g transform={`translate(${e * 1150} ${e * 520})`}>
      <Junior f={f} sad={false} />
      {/* the instruction: three blue marks from the junior to the agent */}
      {[0, 1, 2].map((k) => {
        const t = seg(f, A.order[0] + k * 2, A.order[1] + k * 2 - 2);
        if (t <= 0 || t >= 1) return null;
        const x = mix(480, 700, t), y = 1040 - 46 * Math.sin(Math.PI * t);
        return <path key={k} d={`M ${x - 12} ${y - 16} L ${x + 6} ${y} L ${x - 12} ${y + 16}`} fill="none" stroke={BLUE} strokeWidth={LINE + 1} strokeLinecap="round" strokeLinejoin="round" opacity={Math.sin(Math.PI * t)} />;
      })}
      <Cards f={f} />
      <Agent f={f} />
      {SLOTS.slice(0, 3).map((s, i) => <Burst key={i} x={s.x} y={s.y} t={seg(f, s.born + 5, s.born + 15)} n={8} r0={84} r1={112} len={18} sw={LINE - 1} color={BLUE} spin={i * 20} />)}
    </g>
  );
};

const Take: React.FC<{ f: number }> = ({ f }) => {
  const sad = f >= B.glitch[0] + 2, scan = seg(f, B.scan[0], B.scan[1]), sy = mix(650, 1180, scan);
  const up = step(f, B.bin, 3, 0.7);
  const landed = RANK.filter((_, n) => f >= B.fall[0] + n * 2.25 + 17).length;
  return (
    <>
      <Junior f={f} sad={sad} />
      {/* the bin, and what has already landed in it */}
      {f >= B.bin ? (
        <g transform={`translate(0 ${(1 - up) * 190})`}>
          {[[772, 6, 4, -12], [806, -4, 8, 8], [838, 8, 11, 20]].map(([x, dy, need, rot], k) => (landed >= need ? <Ball key={k} x={x} y={RIM - 30 + dy + (1 - step(f, B.fall[0] + need * 2.25 + 17, 2)) * 16} s={1.15} rot={rot} sw={LINE} /> : null))}
        </g>
      ) : null}
      <Cards f={f} />
      {f >= B.bin ? <g transform={`translate(0 ${(1 - up) * 190})`}><Bin x={BINX} y={RIM} sw={LINE} /></g> : null}
      <Agent f={f} />
      {scan > 0 && scan < 1 ? (
        <g opacity={Math.min(1, scan * 8, (1 - scan) * 8)}>
          <rect x={520} y={sy - 46} width={W - 520} height={46} fill={RED} opacity={0.1} />
          <line x1={520} y1={sy} x2={W} y2={sy} stroke={RED} strokeWidth={LINE} strokeLinecap="round" strokeDasharray="26 16" strokeDashoffset={-f * 6} />
        </g>
      ) : null}
    </>
  );
};

export const Scene05: React.FC<SceneProps> = ({ f }) => {
  const exit = inCubic(seg(f, T.s06.pan[0], 450));
  const g = f >= B.glitch[0] && f < B.glitch[1] ? f - B.glitch[0] : -1;
  const push = 1 + 0.03 * smooth(seg(f, 360, B.glitch[0]));
  if (g < 0) return <g transform={`translate(${exit * 1200} 0) translate(540 1000) scale(${f < B.glitch[0] ? push : 1}) translate(-540 -1000)`}><Take f={f} /></g>;
  // the glitch: the picture tears into bands that jump sideways, with bars of the three colours
  const N = 7, hh = (BASE - 352) / N;
  return (
    <g>
      {Array.from({ length: N }, (_, j) => (
        <g key={j} clipPath={`url(#tear${j})`}>
          <clipPath id={`tear${j}`}><rect x={0} y={352 + j * hh} width={W} height={hh + 0.5} /></clipPath>
          <g transform={`translate(${(rnd(j, g + 1) - 0.5) * (g === 3 ? 40 : 150)} 0)`}><Take f={f} /></g>
        </g>
      ))}
      {Array.from({ length: 9 }, (_, j) => <rect key={j} x={rnd(j, g + 9) * 700} y={420 + rnd(j, g + 3) * 860} width={160 + rnd(j, g + 5) * 420} height={6 + rnd(j, g + 7) * 22} fill={[RED, BLUE, INK][j % 3]} opacity={0.85} />)}
    </g>
  );
};
