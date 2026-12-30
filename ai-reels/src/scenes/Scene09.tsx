import React from "react";
import { AICharacter } from "../components/AICharacter";
import { Cut, boxOf, tf } from "../components/Cut";
import { Document } from "../components/Document";
import { KineticText } from "../components/KineticText";
import { clamp, mix, outCubic, seg, smooth, step, swell } from "../components/motion";
import { BLUE } from "../config/colors";
import { K } from "../config/timeline";

/** SCENE 09 · 00:22.8–00:27.2 · the point of the film. He sits at his desk and the star does what it always does: it
 *  hands him plans. They pile up to his left and right, behind him, in front of him — until the last gap closes and he
 *  sits inside a wall he made himself. The camera goes back; he stops typing and looks up. The last half second stands still. */
export const C9: [number, number] = [540, 1250];
const RX = 400, RY = 330, N = 15, SP = 0.72 * K, SD = 0.62 * K, FREEZE = 800;
const PB = boxOf("09", "pile"), DB = boxOf("09", "desk");
/** the piles: where on the ring, and when each one lands (left and right first, the gap in front closes last) */
const PILES = Array.from({ length: N }, (_, i) => {
  const a = ((i + 0.5) / N) * Math.PI * 2 - Math.PI / 2;    // angle; +90° is in front (below)
  const side = Math.min(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))));
  return { a, x: Math.cos(a) * RX, y: Math.sin(a) * RY, key: side + (Math.sin(a) > 0 ? 0.05 : 0) };
}).sort((p, q) => p.key - q.key).map((p, rank) => ({ ...p, at: 704 + rank * 6 }));
export const CLOSED = 704 + (N - 1) * 6;                    // the frame the wall is closed

export const Scene09: React.FC<{ f: number }> = ({ f }) => {
  if (f < 684 || f >= 816) return null;
  const t = Math.min(f, FREEZE);
  const z = t < 742 ? mix(2.0, 1.22, outCubic(seg(t, 684, 742))) : mix(1.22, 0.9, smooth(seg(t, 742, FREEZE)));
  const up = step(t, CLOSED + 4, 2.4, 0.6);                 // he looks up
  const typing = t < CLOSED ? 1 : 0;
  const star: [number, number] = [(200 - DB.cx) * SD, (196 - DB.cy) * SD - 80 + 7 * Math.sin(t / 6)];
  const pile = (p: (typeof PILES)[number], i: number) => {
    const k = step(t, p.at, 2.2, 0.5);
    if (k <= 0) return null;
    const depth = 0.82 + 0.18 * (p.y / RY + 1) / 2, s = SP * depth, tall = 1 + (p.y < 0 ? 0.16 : 0) * smooth(seg(t, CLOSED + 2, FREEZE));   // the wall behind him keeps growing
    return <g key={i} transform={`translate(${p.x.toFixed(1)} ${(p.y + 60).toFixed(1)}) scale(${s.toFixed(4)} ${(s * k * tall).toFixed(4)}) translate(${-PB.cx} ${-PB.y1})`}><Cut panel="09" name="pile" /></g>;
  };
  const back = PILES.filter((p) => p.y < 0).sort((p, q) => p.y - q.y), front = PILES.filter((p) => p.y >= 0).sort((p, q) => p.y - q.y);
  return (
    <g>
      <g transform={`translate(${C9[0]} ${C9[1]}) scale(${z.toFixed(4)})`}>
        {back.map(pile)}
        <g transform={`translate(0 -50) scale(${SD}) translate(${-DB.cx} ${-DB.cy})`}>
          <Cut panel="09" name="desk" transform={`translate(0 ${(typing * 0.5 * Math.sin(t * 1.4)).toFixed(2)})`} />
          <Cut panel="09" name="head" transform={tf(116, 230, -9 * up + typing * 1.5 * Math.sin(t / 3), 1, 1, 0, -1.5 * up)} />
        </g>
        {PILES.map((p, i) => { const u = clamp((t - (p.at - 6)) / 6); return u > 0 && u < 1 ? <Document key={i} x={mix(star[0], p.x, u)} y={mix(star[1], p.y - 150, u) - 110 * Math.sin(Math.PI * u)} size={mix(70, 150, u)} rot={-30 + 30 * u} /> : null; })}
        <AICharacter x={star[0]} y={star[1]} size={150} f={t} k={1 + 0.14 * PILES.reduce((m, p) => Math.max(m, swell(t, p.at - 6, 2)), 0)} />
        {front.map(pile)}
      </g>
      {f >= 804 ? <line x1={540} x2={540} y1={mix(1250, 960, outCubic(seg(f, 804, 815)))} y2={mix(1250, 1540, outCubic(seg(f, 804, 815)))} stroke={BLUE} strokeWidth={16} strokeLinecap="round" /> : null}
      <KineticText f={f} out={729} outDur={3} lines={[{ at: 686, words: [{ t: "나는", size: 86 }, { t: "AI한테도", size: 86 }] }]} />
      <KineticText f={f} out={900} lines={[
        { at: 732, words: [{ t: "내가", size: 94, blue: true }, { t: "할", size: 94, blue: true }, { t: "줄", size: 94, blue: true }, { t: "아는", size: 94, blue: true }, { t: "일만", size: 94, blue: true }] },
        { at: 750, words: [{ t: "시키고", size: 86, fx: "calm" }, { t: "있었다.", size: 86, fx: "calm", d: 4 }] },
      ]} />
    </g>
  );
};
