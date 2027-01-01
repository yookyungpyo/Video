import React, { useLayoutEffect, useRef } from "react";
import art from "../art.json";
import { DRED, H, INK, IVORY, RED, W } from "../config";
import { clamp, rnd } from "../motion";

export const inExpo = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, 10 * t - 10));
/** a hit: a damped shake, gone after `dur` frames */
export const shake = (f: number, at: number, amp: number, dur = 14): [number, number] => {
  const t = f - at; if (t < 0 || t > dur * 2) return [0, 0];
  const e = amp * Math.exp((-3.2 * t) / dur); return [e * Math.sin(t * 2.3 + 0.6), e * Math.cos(t * 2.9)];
};
/** hold the picture for n frames from `at` (an impact stop) */
export const hold = (f: number, at: number, n = 2) => (f >= at && f < at + n ? at : f >= at + n ? f - n + 0 : f);

/** The camera: what is at (ax, ay) goes to (px, py); zoom, turn, and a blur along its travel. */
export const Cam: React.FC<{ id: string; ax?: number; ay?: number; px?: number; py?: number; k?: number; rot?: number; blur?: [number, number]; children: React.ReactNode }> = ({ id, ax = 540, ay = 960, px = ax, py = ay, k = 1, rot = 0, blur, children }) => {
  const b = blur && (blur[0] > 0.6 || blur[1] > 0.6);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `translate(${px.toFixed(2)}px,${py.toFixed(2)}px) rotate(${rot.toFixed(3)}deg) scale(${k.toFixed(4)}) translate(${-ax}px,${-ay}px)`, filter: b ? `url(#${id})` : undefined }}>
      {b ? <svg width={0} height={0} style={{ position: "absolute" }}><filter id={id} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation={`${blur![0].toFixed(1)} ${blur![1].toFixed(1)}`} /></filter></svg> : null}
      {children}
    </div>
  );
};
export const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", ...style }}>{children}</svg>;

/** A figure cut out of the storyboard: four flat plates — paper, red, the dark red of the folds, black. Panel pixel (x, y) → (ox + x·s, oy + y·s). */
type Plate = { w: number; h: number; body: string; red: string; dred: string; black: string };
const ART = art as unknown as Record<string, Plate>;
export const Cut: React.FC<{ name: string; ox: number; oy: number; s: number; t?: string; boost?: number }> = ({ name, ox, oy, s, t = "", boost = 0 }) => {
  const a = ART[name];
  return (
    <g transform={`${t} translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${s})`} fillRule="evenodd">
      {a.body ? <path d={a.body} fill={IVORY} /> : null}
      <path d={a.red} fill={RED} />
      {boost > 0 ? <path d={a.red} fill="#FF6A4A" opacity={boost} /> : null}
      <path d={a.dred} fill={DRED} />
      <path d={a.black} fill={INK} />
    </g>
  );
};

/** ink that spatters from a point and is gone */
export const Ink: React.FC<{ f: number; at: number; x: number; y: number; n?: number; seed?: number; color?: string; speed?: number; grav?: number; life?: number; dir?: number; cone?: number }> = ({ f, at, x, y, n = 12, seed = 1, color = INK, speed = 14, grav = 0.5, life = 16, dir = -Math.PI / 2, cone = Math.PI }) => {
  const t = f - at; if (t < 0 || t > life) return null;
  return <g>{Array.from({ length: n }, (_, i) => { const a = dir + (rnd(i, seed) - 0.5) * cone, v = speed * (0.35 + rnd(i, seed + 1)), d = v * t * (1 - t / (life * 2.4)); return <circle key={i} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d + 0.5 * grav * t * t} r={(1.5 + 4.5 * rnd(i, seed + 2)) * (1 - t / life)} fill={color} />; })}</g>;
};

/** People, drawn on a canvas: each one its own place, size, heading and step. Small ones are drawn simply. */
export type P = { x: number; y: number; h: number; a?: number; ph?: number; mv?: number; red?: boolean; sq?: number; sx?: number; sy?: number; puff?: number; tone?: string; lift?: number };
export const Crowd: React.FC<{ people: P[]; shadow?: [number, number] | null; alpha?: number; line?: string }> = ({ people, shadow = [-0.78, 0.42], alpha = 0.3, line = IVORY }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!.getContext("2d")!; c.clearRect(0, 0, W, H); c.lineCap = "round"; c.lineJoin = "round";
    const list = people.filter((p) => p.h > 1.5 && p.x > -p.h * 2 && p.x < W + p.h * 2 && p.y > -p.h && p.y < H + p.h * 2.2).sort((a, b) => a.y - b.y);
    if (shadow) { c.fillStyle = `rgba(17,17,15,${alpha})`; for (const p of list) { const dx = (p.sx ?? shadow[0]) * p.h * 1.25, dy = (p.sy ?? shadow[1]) * p.h * 1.25, w = p.h * 0.11; c.beginPath(); c.moveTo(p.x - w, p.y); c.lineTo(p.x + w, p.y); c.lineTo(p.x + dx + w * 0.5, p.y + dy); c.lineTo(p.x + dx - w * 0.5, p.y + dy); c.closePath(); c.fill(); } }
    for (const p of list) {
      const h = p.h, a = p.a ?? -Math.PI / 2, mv = p.mv ?? 0, sq = p.sq ?? 1, y = p.y - (p.lift ?? 0), ca = Math.cos(a), sa = Math.sin(a);
      const col = p.red ? RED : p.tone ?? INK;
      if (p.puff && p.puff > 0 && p.puff < 1) { c.strokeStyle = RED; c.lineWidth = Math.max(1, h * 0.03 * (1 - p.puff)); c.beginPath(); c.ellipse(p.x, p.y, h * 0.5 * p.puff, h * 0.25 * p.puff, 0, 0, 7); c.stroke(); }
      if (h < 15) { c.fillStyle = col; c.fillRect(p.x - h * 0.15 * sq, y - h * 0.84, h * 0.3 * sq, h * 0.8); c.beginPath(); c.arc(p.x + ca * h * 0.03, y - h * 0.92, h * 0.1, 0, 7); c.fillStyle = p.red ? INK : col; c.fill(); continue; }
      const sw = Math.sin(p.ph ?? 0) * 0.17 * h * mv, lean = ca * 0.06 * h * mv, X = (v: number) => p.x + v * sq;
      const key = h >= 22 ? Math.min(3.2, 1 + h * 0.012) : 0;                                       // a paper-coloured keyline keeps overlapping figures apart
      for (const s of [1, -1]) { c.strokeStyle = INK; c.lineWidth = h * 0.105; c.beginPath(); c.moveTo(X(s * h * 0.06 + lean * 0.3), y - h * 0.44); c.lineTo(X(s * h * 0.07 + ca * sw * s), y - h * 0.04 + sa * sw * s * 0.35 - Math.max(0, s * Math.cos(p.ph ?? 0)) * h * 0.04 * mv); if (key) { c.strokeStyle = line; c.lineWidth = h * 0.105 + key * 2; c.stroke(); c.strokeStyle = INK; c.lineWidth = h * 0.105; } c.stroke(); }
      c.fillStyle = col; c.beginPath();                                                           // the coat
      c.moveTo(X(-h * 0.15 + lean), y - h * 0.82); c.quadraticCurveTo(X(lean), y - h * 0.88, X(h * 0.15 + lean), y - h * 0.82);
      c.lineTo(X(h * 0.185 + lean * 0.3 - ca * sw * 0.25), y - h * 0.33); c.quadraticCurveTo(X(lean * 0.3), y - h * 0.29, X(-h * 0.185 + lean * 0.3 - ca * sw * 0.25), y - h * 0.33); c.closePath(); if (key) { c.strokeStyle = line; c.lineWidth = key * 2; c.stroke(); } c.fill();
      c.strokeStyle = col; c.lineWidth = h * 0.075;                                                 // the arms
      for (const s of [1, -1]) { c.beginPath(); c.moveTo(X(s * h * 0.16 + lean), y - h * 0.79); c.lineTo(X(s * h * 0.2 + lean * 0.6 - ca * sw * s * 0.55), y - h * 0.5); c.stroke(); }
      c.fillStyle = p.red ? INK : col; c.beginPath(); c.ellipse(X(lean * 1.2 + ca * h * 0.02), y - h * 0.925, h * 0.078, h * 0.088, 0, 0, 7); if (key) { c.strokeStyle = line; c.lineWidth = key * 2; c.stroke(); } c.fill();   // the head
    }
  });
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />;
};
export const cl = clamp;
