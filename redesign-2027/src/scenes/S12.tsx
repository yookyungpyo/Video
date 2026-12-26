import React from "react";
import { ART, layerOf } from "../art/rig";
import { Art } from "../components/Art";
import { outlines, widthOf } from "../components/Glyphs";
import { Place } from "../components/Stage";
import { clamp, inOut, mix, outCubic, rnd, seg, smooth, swell } from "../components/motion";
import { H, INK, LINE, W } from "../config/tokens";

/** SCENE 12 · 00:58–01:05 · the road's lines come apart, find a new order and become the word.
 *  Line morphing in three states: (1) the lines of the last picture, cut into pieces — (2) every piece straight, all the
 *  same length, in ranks: the new order — (3) every piece a stretch of the outline of 2027 / REDESIGN. */
const T0 = 3480;
export const S = 3.0, OX = (W - 358 * S) / 2, OY = 3;
const SIZE = 268, BASE = 668, YEAR = 92, YEAR_BASE = 398, TRACK = 0.012;
export const IMPACT = T0 + 240;                       // 62 s: the word is there; the last three seconds only hold it

type P = number[][];
const lengthOf = (p: P) => { let n = 0; for (let i = 1; i < p.length; i++) n += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return n; };
/** K points evenly along a polyline, between the shares a and b of its length */
const cut = (p: P, a: number, b: number, K: number): P => {
  const acc = [0]; for (let i = 1; i < p.length; i++) acc.push(acc[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const L = acc[acc.length - 1], out: P = [];
  let j = 0;
  for (let k = 0; k < K; k++) {
    const d = (a + ((b - a) * k) / (K - 1)) * L;
    while (j < p.length - 2 && acc[j + 1] < d) j++;
    const u = acc[j + 1] > acc[j] ? (d - acc[j]) / (acc[j + 1] - acc[j]) : 0;
    out.push([mix(p[j][0], p[j + 1][0], u), mix(p[j][1], p[j + 1][1], u)]);
  }
  return out;
};
const K = 14, PIECE = 104;
const build = () => {
  // (3) the outlines, cut into pieces of about PIECE px
  const word = outlines("REDESIGN", (W - widthOf("REDESIGN", SIZE, TRACK)) / 2, BASE, SIZE, TRACK);
  const year = outlines("2027", (W - widthOf("2027", YEAR, 0.16)) / 2, YEAR_BASE, YEAR, 0.16);
  const target: { p: P; year: boolean }[] = [];
  for (const [list, isYear] of [[word, false], [year, true]] as const)
    for (const o of list) {
      const closed = [...o.pts, o.pts[0]], L = lengthOf(closed), n = Math.max(2, Math.round(L / (isYear ? PIECE * 0.55 : PIECE)));
      for (let i = 0; i < n; i++) target.push({ p: cut(closed, i / n, (i + 1) / n, K), year: isYear });
    }
  // (1) the lines of the picture (road, horizon, sun), cut into as many pieces — the sun's lines go to the year
  const A = ART.p12;
  const lines = (layer: string): P[] => layerOf("p12", layer).strokes.filter((s) => s.len > 3).map((s) => { const q: P = []; for (let i = 0; i < s.p.length; i += 2) q.push([OX + s.p[i] * S, OY + s.p[i + 1] * S]); return q; });
  const share = (src: P[], n: number): P[] => {
    const tot = src.reduce((m, p) => m + lengthOf(p), 0), out: P[] = [];
    const counts = src.map((p) => Math.max(1, Math.round((lengthOf(p) / tot) * n)));
    let extra = n - counts.reduce((a, b) => a + b, 0);
    for (let i = 0; extra !== 0; i = (i + 1) % counts.length) { if (extra > 0) { counts[i]++; extra--; } else if (counts[i] > 1) { counts[i]--; extra++; } }
    src.forEach((p, i) => { for (let k = 0; k < counts[i]; k++) out.push(cut(p, k / counts[i], (k + 1) / counts[i], K)); });
    return out;
  };
  void A;
  const nYear = target.filter((t) => t.year).length, nWord = target.length - nYear;
  const cx = (p: P) => p.reduce((m, q) => m + q[0], 0) / p.length;
  const pair = (src: P[], dst: { p: P; year: boolean }[]) => {
    const s = [...src].sort((a, b) => cx(a) - cx(b)), d = [...dst].sort((a, b) => cx(a.p) - cx(b.p));
    return d.map((t, i) => ({ from: s[i], to: t.p, year: t.year }));
  };
  const pieces = [...pair(share(lines("bg"), nWord), target.filter((t) => !t.year)), ...pair(share(lines("sun"), nYear), target.filter((t) => t.year))];
  // (2) the order in between: ranks of equal, level strokes, centred on the frame
  const cols = 14, rows = Math.ceil(pieces.length / cols), len = 78, gx = 104, gy = 30;
  const order = pieces.map((_, i) => i).sort((a, b) => cx(pieces[a].to) - cx(pieces[b].to));
  const rank: P[] = new Array(pieces.length);
  order.forEach((idx, n) => {
    const c = Math.floor(n / rows), r = n % rows;
    const x0 = W / 2 + (c - (cols - 1) / 2) * gx - len / 2, y0 = H / 2 + 40 + (r - (rows - 1) / 2) * gy;
    rank[idx] = Array.from({ length: K }, (_, k) => [x0 + (len * k) / (K - 1), y0]);
  });
  return pieces.map((q, i) => ({ ...q, mid: rank[i], i, n: order.indexOf(i) / pieces.length }));
};
let cache: ReturnType<typeof build> | null = null;
const dWord = (text: string, x: number, y: number, size: number, track: number) => outlines(text, x, y, size, track).map((o) => o.pts.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("") + "Z").join("");

export const S12: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  if (t < -16) return null;
  const arrive = seg(t, -14, 44);                        // the last picture is drawn as the camera falls back from the walkers
  const pieces = (cache ??= build());
  const walkOff = seg(t, 46, 96);                        // the people and the land go into the white
  const apart = seg(t, 96, 168);                         // the lines come apart and fall into rank
  const form = seg(t, 160, 240);                         // … and become the outline of the word
  const hit = t - 240;
  const fill = clamp(hit / 5);
  const cam = 1 + 0.06 * smooth(seg(t, 0, 110));         // the camera goes ahead, towards the horizon
  const px = OX + 285 * S, py = OY + 176 * S;
  const bob = 0.5 * Math.sin((f / 33) * Math.PI);
  const punch = 1 + 0.035 * swell(t, 240, 2.2) * Math.exp(-Math.max(0, hit) / 9) + 0.022 * smooth(seg(t, 244, 420));   // the hit, then a very slow move closer while it stands
  return (
    <g>
      {t < 100 ? (
        <g transform={`translate(${px} ${py}) scale(${cam}) translate(${-px} ${-py})`}>
          <Place x={OX} y={OY} s={S}>
            <Art panel="p12" layers={["bush"]} d={arrive} erase={walkOff} order="left" fill={false} />
            <g transform={`translate(${(-walkOff * 3).toFixed(2)} ${(bob + walkOff * 2).toFixed(2)})`}><Art panel="p12" layers={["figs"]} d={seg(t, 6, 44)} erase={seg(t, 46, 96)} /></g>
          </Place>
        </g>
      ) : null}
      {fill < 1 ? (
        <g fill="none" stroke={INK} strokeLinecap="round" strokeLinejoin="round" opacity={1 - fill * fill}>
          {pieces.map((q) => {
            const a = inOut(clamp((apart - q.n * 0.45) / 0.55)), b = inOut(clamp((form - (1 - q.n) * 0.3 - rnd(q.i, 3) * 0.12) / 0.58));
            // before it starts, the piece rides with the camera
            const k = t < 96 ? cam : mix(cam, 1, outCubic(seg(t, 96, 130)));
            let d = "";
            for (let i = 0; i < K; i++) {
              let x = mix(mix(px + (q.from[i][0] - px) * k, q.mid[i][0], a), q.to[i][0], b);
              let y = mix(mix(py + (q.from[i][1] - py) * k, q.mid[i][1], a), q.to[i][1], b);
              const arc = Math.sin(Math.PI * b) * (q.year ? 26 : 60) * (rnd(q.i, 7) - 0.5);      // not a straight flight
              x += arc; y -= Math.sin(Math.PI * b) * 40 * rnd(q.i, 9);
              d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
            }
            const on = arrive >= 1 ? 1 : clamp((arrive - clamp(q.from[0][0] / W) * 0.9) / 0.1);
            if (on <= 0) return null;
            return <path key={q.i} d={d} strokeWidth={mix(LINE * S, q.year ? 3 : 4.5, b)} pathLength={on < 1 ? 1 : undefined} strokeDasharray={on < 1 ? `${on} 2` : undefined} />;
          })}
        </g>
      ) : null}
      {hit >= 0 ? (
        <g transform={`translate(${W / 2} ${BASE - 100}) scale(${punch}) translate(${-W / 2} ${-(BASE - 100)})`} opacity={fill}>
          <path d={dWord("REDESIGN", (W - widthOf("REDESIGN", SIZE, TRACK)) / 2, BASE, SIZE, TRACK)} fill={INK} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d={dWord("2027", (W - widthOf("2027", YEAR, 0.16)) / 2, YEAR_BASE, YEAR, 0.16)} fill={INK} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
        </g>
      ) : null}
    </g>
  );
};
