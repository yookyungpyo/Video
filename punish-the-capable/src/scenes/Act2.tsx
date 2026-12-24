import React from "react";
import { Ink, Place } from "../components/Ink";
import { Box, Drop, Gift, Ground, Legs, Note, gait, groundPerPhase } from "../components/Props";
import { clamp, mix, outCubic, ring, seg, smooth, step, swell } from "../components/motion";
import { GREY, INK, LINE, T } from "../config/tokens";
import { Shot, zoom } from "./shot";

const rotP = (p: [number, number], deg: number, c: [number, number]): [number, number] => {
  const a = (deg * Math.PI) / 180, x = p[0] - c[0], y = p[1] - c[1];
  return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
};
const HIP: [number, number] = [138, 352];          // the carrier's hip (panel 5): his body turns about it, his legs start under it
const still = { y: 0, a: 0 };

/** drops of sweat that fly off the head when something lands */
const Sweat: React.FC<{ f: number; at: number; x: number; y: number; sw: number; color?: string }> = ({ f, at, x, y, sw, color }) => (
  <>
    {[0, 1].map((k) => {
      const u = seg(f, at + k * 2, at + 16 + k * 2);
      return u > 0 && u < 1 ? <Drop key={k} x={x + (16 + 9 * k) * outCubic(u)} y={y - (14 + 12 * k) * Math.sin(u * 2.6) + 16 * u * u} rot={50 + 20 * k} s={0.72} sw={sw} color={color} opacity={1 - smooth(seg(u, 0.6, 1))} /> : null;
    })}
  </>
);

/** 04 — other people's problems fly in and land on his back */
export const S04: React.FC<{ f: number }> = ({ f }) => {
  const c = T.s04, s = 2.2, sw = LINE / s;
  const slots: [number, number, number][] = [[97, 301, 0], [92, 243, 3], [99, 186, -3], [91, 129, 2]];
  const lean = c.boxes.reduce((n, at) => n + 2.5 * step(f, at, 3.4, 0.42), 0);
  const sink = c.boxes.reduce((n, at) => n + 3.3 * step(f, at, 3, 0.45), 0);
  const d = seg(f, c.draw[0], c.draw[1]);
  return (
    <Shot f={f} i={3} hits={c.boxes} power={6}>
      <g transform={zoom(500, 1200, 1 + 0.085 * smooth(seg(f, 278, 358)))}>
        <Place x={137} y={554} s={s}>
          <Ground y={449} x0={-20} x1={370} sw={sw} d={seg(f, 270, 280)} marks={false} />
          <Legs hip={[HIP[0], HIP[1] + sink]} ground={448} front={{ x: 37, ...still }} back={{ x: -40, ...still }} L={59} sw={sw} d={d} />
          <g transform={`translate(0 ${sink}) rotate(${lean} ${HIP[0]} ${HIP[1]})`}>
            {slots.map(([x, y, rot], i) => {
              const at = c.boxes[i], t = seg(f, at - 9, at);
              if (t <= 0) return null;
              const side = i % 2 ? 1 : -1, press = c.boxes.reduce((n, a2, k) => n + (k > i ? swell(f, a2, 1.5) : 0), 0);
              return <Box key={i} x={x + side * 360 * (1 - t)} y={y - 70 * (1 - t) - 46 * Math.sin(Math.PI * t) + press * 2} rot={rot + side * 46 * (1 - t) + ring(f, at, 9, 6) * 2} s={0.95} sw={sw} squash={0.16 * swell(f, at, 1.5) + press * 0.03} />;
            })}
            <Ink panel="p05" groups={["man"]} sw={sw} d={d} />
            {c.boxes.map((at, i) => <Sweat key={i} f={f} at={at} x={252} y={262} sw={sw} />)}
          </g>
        </Place>
      </g>
    </Shot>
  );
};

/** 05 — the tower on one back; the other man's boxes are taken off him, one by one, and land on it */
export const S05: React.FC<{ f: number }> = ({ f }) => {
  const c = T.s05;
  const m = step(f, c.split, 3.4);                                                   // 0: the tower alone · 1: split screen
  const s = mix(1.75, 1.42, m), px = mix(248, 6, m), py = mix(756, 904, m), sw = LINE / s;
  const hits = [c.settle, ...c.land];
  const sink = 6 + 4 * step(f, c.settle, 3, 0.45) + c.land.reduce((n, at) => n + 1.6 * step(f, at, 3, 0.45), 0);
  const lean = 2.2 * step(f, c.settle, 3.4, 0.42) + c.land.reduce((n, at) => n + 0.9 * step(f, at, 3.4, 0.42), 0);
  const sway = 1.1 * Math.sin(f * 0.12) + c.land.reduce((n, at) => n + 1.8 * ring(f, at, 13, 11), 0) + 2.2 * ring(f, c.settle, 13, 10);
  const SWAY: [number, number] = [120, 300];
  // a point of the tower → the canvas
  const toCanvas = (p: [number, number]): [number, number] => { const q = rotP(rotP(p, sway, SWAY), lean, HIP); return [px + q[0] * s, py + (q[1] + sink) * s]; };
  const S2 = 1.42, SX = 400, SY = 904;                                               // the seated man's half
  const from = (k: number): [number, number] => [SX + 149 * S2, SY + (443 - 42 * (2 - k)) * S2];
  const slot = (k: number): [number, number, number] => [206 - 6 * k, 22 - 44 * k, 14 - 4 * k];
  const sd = seg(f, c.sitter[0], c.sitter[1]);
  const rock = Math.sin((f - 360) * 0.1) * (1.2 + 1.2 * step(f, c.leave[2], 6));
  return (
    <Shot f={f} i={4} hits={hits} power={5}>
      <line x1={540} y1={mix(1110, 660, smooth(seg(f, c.split, c.split + 9)))} x2={540} y2={mix(1110, 1560, smooth(seg(f, c.split, c.split + 9)))} stroke={INK} strokeWidth={LINE * 0.75} strokeLinecap="round" opacity={f >= c.split ? 1 : 0} />
      <Place x={px} y={py} s={s}>
        <Ground y={449} x0={mix(-60, 0, m)} x1={mix(400, 340, m)} sw={sw} marks={false} />
        <Legs hip={[HIP[0], HIP[1] + sink]} ground={448} front={{ x: 37, ...still }} back={{ x: -40, ...still }} L={59} sw={sw} />
        <g transform={`translate(0 ${sink}) rotate(${lean} ${HIP[0]} ${HIP[1]})`}>
          <g transform={`rotate(${sway} ${SWAY[0]} ${SWAY[1]})`}>
            {c.land.map((at, k) => (f >= at ? <Box key={k} x={slot(k)[0]} y={slot(k)[1]} rot={slot(k)[2]} s={0.8} sw={sw} squash={0.16 * swell(f, at, 1.5)} /> : null)).reverse()}
            <Ink panel="p05" groups={["pile"]} sw={sw} d={seg(f, c.pile[0], c.pile[1])} order="bottom" spread={0.3} />
          </g>
          <Ink panel="p05" groups={["man"]} sw={sw} />
          {hits.map((at, i) => <Sweat key={i} f={f} at={at} x={252} y={262} sw={sw} />)}
        </g>
      </Place>
      {f >= c.split ? (
        <Place x={SX} y={SY} s={S2}>
          <Ground y={449} x0={118} x1={445} sw={LINE / S2} d={seg(f, c.split, c.split + 8)} marks={false} />
          <g transform={`rotate(${rock} 270 440)`}><Ink panel="p02" groups={["sitter"]} sw={LINE / S2} d={sd} /></g>
          {[0, 1, 2].map((k) => (f < c.leave[2 - k] ? <Box key={k} x={149} y={443 - 42 * k} rot={k === 1 ? -3 : 2} s={0.7} sw={LINE / S2} d={seg(f, c.sitter[0] + 2 + k * 2, c.sitter[1] + k * 2)} /> : null))}
          {f >= c.leave[2] + 4 ? (() => { const u = seg(f, c.leave[2] + 4, 450); return <Note x={292 + 14 * u} y={196 - 40 * u} rot={-8 + 10 * Math.sin(u * 4)} s={0.95} sw={LINE / S2} two d={seg(f, c.leave[2] + 4, c.leave[2] + 10)} />; })() : null}
        </Place>
      ) : null}
      {c.leave.map((at, k) => {
        const t = smooth(seg(f, at, c.land[k]));
        if (f < at || f >= c.land[k]) return null;
        const a = from(k), sl = slot(k), b = toCanvas([sl[0], sl[1]]);
        return <Box key={k} x={mix(a[0], b[0], t)} y={mix(a[1], b[1], t) - 250 * Math.sin(Math.PI * t)} rot={mix(0, sl[2] + lean + sway - 360, t)} s={mix(0.7 * S2, 0.8 * s, t)} sw={LINE} />;
      })}
    </Shot>
  );
};

/** 06 — the one who steps around responsibility: whatever lies ahead of him is taken away */
export const S06: React.FC<{ f: number }> = ({ f }) => {
  const c = T.s06, s = 2.3, sw = LINE / s, period = 26, stride = 62;
  const ph = (f - 450) / period + 0.12, v = groundPerPhase(stride) / period;
  const bob = 2.3 * Math.cos(ph * Math.PI * 4), d = seg(f, c.draw[0], c.draw[1]);
  return (
    <Shot f={f} i={5}>
      <Place x={102} y={393} s={s}>
        <Ground y={490.5} x0={-30} x1={420} sw={sw} shift={-(f - 450) * v} d={seg(f, 450, 458)} />
        {c.lift.map((at, k) => {
          const u = seg(f, at, at + 22), x = 286 + (at - Math.min(f, at)) * v + 8 * smooth(u);
          if (x > 470 || u >= 1) return null;
          return <Box key={k} x={x} y={484 - 112 * outCubic(u)} rot={-14 * smooth(u)} s={0.7 * (1 + 0.1 * swell(f, at, 2))} sw={sw} color={f >= at ? GREY : INK} dashed={f >= at} opacity={1 - smooth(seg(u, 0.5, 1))} />;
        })}
        <Legs hip={[160, 361 + bob]} ground={490} front={gait(ph, stride, 14)} back={gait(ph + 0.5, stride, 14)} L={66} w={28} sw={sw} d={d} />
        <g transform={`translate(0 ${bob}) rotate(${0.9 * Math.sin(ph * Math.PI * 2)} 160 361)`}>
          <Ink panel="p06" groups={["man"]} sw={sw} d={d} />
          {c.notes.map((at, k) => {
            const u = seg(f, at, at + 34);
            return u > 0 && u < 1 ? <Note key={k} x={190 + 46 * u + 5 * Math.sin(u * 7)} y={188 - 62 * u} rot={-10 + 16 * Math.sin(u * 5)} s={1} sw={sw} two={k === 1} d={seg(f, at, at + 6)} opacity={1 - smooth(seg(u, 0.72, 1))} /> : null;
          })}
        </g>
      </Place>
    </Shot>
  );
};

/** 07 — the burdened one and the empty-handed one … and the same gift for both (the film holds its breath) */
export const S07: React.FC<{ f: number }> = ({ f }) => {
  const c = T.s07, s = 1.5, sw = LINE / s, fz = Math.min(f, c.freeze), col = f > c.freeze ? GREY : INK;
  const ph1 = (fz - 540) / 26 + 0.2, ph2 = (fz - 540) / 42 + 0.62;
  const bob1 = 2.3 * Math.cos(ph1 * Math.PI * 4), bob2 = 1.6 * Math.cos(ph2 * Math.PI * 4);
  const wx = 205 + (fz - 540) * 4;
  const sway = 1.3 * Math.sin(fz * 0.2);
  return (
    <Shot f={f} i={6} noOut>
      <Ground y={1500.5} x0={50} x1={1030} sw={LINE} shift={-(fz - 540) * 1.9} color={col} />
      <Place x={wx - 160 * s} y={765} s={s}>
        <Legs hip={[160, 361 + bob1]} ground={490} front={gait(ph1, 62, 14)} back={gait(ph1 + 0.5, 62, 14)} L={66} w={28} sw={sw} color={col} />
        <g transform={`translate(0 ${bob1})`}><Ink panel="p06" groups={["man"]} sw={sw} color={col} /></g>
      </Place>
      <Place x={443} y={828} s={s}>
        <Legs hip={[HIP[0], HIP[1] + 8 + bob2]} ground={448} front={gait(ph2, 30, 6)} back={gait(ph2 + 0.5, 30, 6)} L={59} sw={sw} color={col} />
        <g transform={`translate(0 ${8 + bob2}) rotate(${2 + 0.8 * Math.sin(ph2 * Math.PI * 4)} ${HIP[0]} ${HIP[1]})`}>
          <g transform={`rotate(${sway} 120 300)`}><Ink panel="p05" groups={["pile"]} sw={sw} color={col} /></g>
          <Ink panel="p05" groups={["man"]} sw={sw} color={col} />
          {[548, 562].map((at) => <Sweat key={at} f={fz} at={at} x={252} y={262} sw={sw} color={col} />)}
        </g>
      </Place>
      {c.gifts.map((at, k) => (f >= at ? <Gift key={k} x={k ? 661 : 409} y={1300} s={2.35 * step(f, at, 2.4, 0.5)} sw={LINE} /> : null))}
    </Shot>
  );
};
