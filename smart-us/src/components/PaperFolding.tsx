import React from "react";
import { BLACK, BLUE, WHITE } from "../config/colors";

/** A sheet of paper folded into a dart, seen from above — the real sequence: corner, corner, both edges to the middle,
 *  then in half. The sheet is five faces between its creases; a fold turns some of them over a crease (seen from above
 *  a turning flap is squeezed towards its crease and comes out mirrored). `p` holds the progress of the four folds
 *  (each 0 … 1). Units: the sheet is 300 × 420, centred on (0, 0). */
type Pt = [number, number];
const TL: Pt = [-150, -210], TR: Pt = [150, -210], BL: Pt = [-150, 210], BR: Pt = [150, 210], T: Pt = [0, -210], L1: Pt = [-150, -60], R1: Pt = [150, -60], BLm: Pt = [-75, 210], BRm: Pt = [75, 210], B0: Pt = [0, 210];
const turn = (q: Pt, a: Pt, b: Pt, t: number): Pt => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, d = (q[0] - a[0]) * nx + (q[1] - a[1]) * ny, k = 1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t))); return [q[0] - k * d * nx, q[1] - k * d * ny]; };
export const PaperFolding: React.FC<{ p: [number, number, number, number]; sw?: number }> = ({ p, sw = 5 }) => {
  const f1 = (q: Pt) => turn(q, T, L1, p[0]), f2 = (q: Pt) => turn(q, T, R1, p[1]);
  const f3l = (q: Pt) => turn(q, T, BLm, p[2]), f3r = (q: Pt) => turn(q, T, BRm, p[2]);
  const half = (q: Pt) => turn(q, T, B0, p[3]);                       // the right side comes over onto the left
  const faces: { pts: Pt[]; z: number; on: number }[] = [
    { pts: [T, BLm, B0], z: 0, on: 0 }, { pts: [T, B0, BRm].map(half), z: p[3] > 0.5 ? 3 : 0, on: p[3] },
    { pts: [T, L1, BL, BLm].map(f3l), z: p[2] > 0.5 ? 2 : 0.5, on: p[2] }, { pts: [T, BRm, BR, R1].map(f3r).map(half), z: p[3] > 0.5 ? 4 : p[2] > 0.5 ? 2 : 0.5, on: Math.max(p[2], p[3]) },
    { pts: [TL, T, L1].map(f1).map(f3l), z: p[2] > 0.5 ? 1.5 : 1, on: Math.max(p[0], p[2]) }, { pts: [TR, R1, T].map(f2).map(f3r).map(half), z: p[3] > 0.5 ? 3.5 : p[2] > 0.5 ? 1.5 : 1, on: Math.max(p[1], p[2], p[3]) },
  ];
  const d = (pts: Pt[]) => `M${pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}Z`;
  const crease = (a: Pt, b: Pt, t: number, key: string) => t <= 0.55 ? null : <line key={key} x1={a[0]} y1={a[1]} x2={a[0] + (b[0] - a[0]) * Math.min(1, (t - 0.55) / 0.35)} y2={a[1] + (b[1] - a[1]) * Math.min(1, (t - 0.55) / 0.35)} stroke={BLUE} strokeWidth={sw * 0.75} strokeLinecap="round" />;
  return (
    <g strokeLinejoin="round">
      {faces.map((fc, i) => <path key={"o" + i} d={d(fc.pts)} fill={BLACK} stroke={BLACK} strokeWidth={sw * 2.6} />)}
      {faces.map((fc, i) => <path key={"w" + i} d={d(fc.pts)} fill={WHITE} stroke={WHITE} strokeWidth={sw * 0.6} />)}
      {[...faces].filter((fc) => fc.on > 0.02).sort((a, b) => a.z - b.z).map((fc, i) => <path key={"f" + i} d={d(fc.pts)} fill={WHITE} stroke={BLACK} strokeWidth={sw} />)}
      {p[3] < 0.5 ? [crease(T, L1, p[0] * (p[2] > 0.3 ? 0 : 1), "c1"), crease(T, R1, p[1] * (p[2] > 0.3 ? 0 : 1), "c2"), crease(T, half(f3l(BLm)), p[2], "c3"), crease(T, half(f3r(BRm)), p[2], "c4")] : crease(T, B0, p[3], "c5")}
    </g>
  );
};
