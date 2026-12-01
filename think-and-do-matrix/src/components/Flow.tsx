import React from "react";
import { CUE } from "../config/cues";
import { SCENE_T } from "../data";
import { DO_AXIS, END, H, HALF, MID, ORANGE, PLOT, THINK_AXIS, W, WHITE, easeInOut, easeOut, ramp } from "../theme";

// Light that runs along the lines of the matrix. It never moves the lines — it is drawn on top of them.
type Pt = [number, number];
const dist = (a: Pt, b: Pt) => Math.hypot(b[0] - a[0], b[1] - a[1]);
/** point at fraction t (0–1) of a polyline */
const along = (pts: Pt[], t: number): Pt => {
  const total = pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);
  let left = Math.max(0, Math.min(1, t)) * total;
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1], pts[i]);
    if (left <= d || i === pts.length - 1) { const u = d ? Math.min(1, left / d) : 0; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u]; }
    left -= d;
  }
  return pts[pts.length - 1];
};
/** a line that has been drawn up to fraction t, with a bright head */
const Trace: React.FC<{ pts: Pt[]; t: number; color: string; width?: number; keep?: number; head?: boolean }> = ({ pts, t, color, width = 5, keep = 1, head = true }) => {
  if (t <= 0) return null;
  const [hx, hy] = along(pts, t);
  return (
    <>
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" pathLength={100} strokeDasharray="100 100" strokeDashoffset={100 * (1 - Math.min(1, t))} opacity={keep} />
      {head && t < 1 && <><circle cx={hx} cy={hy} r={width * 3.4} fill={color} opacity={0.35} /><circle cx={hx} cy={hy} r={width * 1.4} fill={WHITE} /></>}
    </>
  );
};
/** a short streak of light travelling along a straight line */
const Comet: React.FC<{ a: Pt; b: Pt; t: number; len?: number; color?: string }> = ({ a, b, t, len = 190, color = WHITE }) => {
  if (t <= 0 || t >= 1) return null;
  const L = dist(a, b);
  const head = t * (L + len);
  const [h0, t0] = [Math.min(L, head), Math.max(0, head - len)];
  if (h0 <= t0) return null;
  const at = (d: number): Pt => [a[0] + ((b[0] - a[0]) * d) / L, a[1] + ((b[1] - a[1]) * d) / L];
  const [p0, p1] = [at(t0), at(h0)];
  const id = `c${a.join("_")}${b.join("_")}`;
  return (
    <>
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]}><stop offset="0" stopColor={color} stopOpacity={0} /><stop offset="1" stopColor={color} stopOpacity={1} /></linearGradient></defs>
      <line x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke={`url(#${id})`} strokeWidth={5} strokeLinecap="round" />
      {head <= L && <circle cx={p1[0]} cy={p1[1]} r={9} fill={color} opacity={0.5} />}
    </>
  );
};

export const Flow: React.FC<{ g: number }> = ({ g }) => {
  const s1 = SCENE_T[1];
  const DX = MID.x + HALF / 2, DY = PLOT.y + HALF / 2;        // the centre of DOERS
  // S1 — white light runs along the axes and the dividers
  const hook = (
    <>
      <Comet a={[PLOT.x, END.y]} b={[END.x, END.y]} t={ramp(g, 0, 34)} />
      <Comet a={[PLOT.x, END.y]} b={[PLOT.x, PLOT.y]} t={ramp(g, 4, 38)} />
      <Comet a={[PLOT.x, MID.y]} b={[END.x, MID.y]} t={ramp(g, 22, 54)} />
      <Comet a={[MID.x, END.y]} b={[MID.x, PLOT.y]} t={ramp(g, 28, 60)} />
      <Comet a={[PLOT.x, THINK_AXIS.y]} b={[END.x, THINK_AXIS.y]} t={ramp(g, 52, 90)} />
      <Comet a={[DO_AXIS.x, END.y]} b={[DO_AXIS.x, PLOT.y]} t={ramp(g, 58, 96)} />
      <Comet a={[PLOT.x, END.y]} b={[END.x, END.y]} t={ramp(g, s1.to - 38, s1.to - 6)} />
      <Comet a={[PLOT.x, END.y]} b={[PLOT.x, PLOT.y]} t={ramp(g, s1.to - 34, s1.to - 2)} />
    </>
  );
  // S6 — THINK flows to the right, then DO rises; both run on along the outer edge of the chart and reach DOERS
  // from two sides at the same moment. There its border closes. Nothing is drawn across a label.
  const { think6, do6, in6, meet6 } = CUE;
  const tThink = ramp(g, think6, do6 - 6, easeInOut);
  const tDo = ramp(g, do6, in6 - 6, easeInOut);
  const tIn = ramp(g, in6, meet6, easeInOut);
  const route = 1 - ramp(g, meet6 + 4, meet6 + 26);            // the way there fades once they have arrived
  const axes = 1 - 0.3 * ramp(g, meet6, meet6 + 30);
  const frame = ramp(g, meet6, meet6 + 14, easeOut);
  const ending = g >= think6 && (
    <g style={{ filter: "drop-shadow(0 0 9px rgba(255,138,0,0.9))" }}>
      <Trace pts={[[PLOT.x, THINK_AXIS.y], [END.x - 6, THINK_AXIS.y]]} t={tThink} color={ORANGE} keep={axes} />
      <Trace pts={[[PLOT.x, END.y], [END.x, END.y]]} t={tThink} color={ORANGE} head={false} keep={axes} />
      <Trace pts={[[DO_AXIS.x, END.y], [DO_AXIS.x, PLOT.y + 6]]} t={tDo} color={ORANGE} keep={axes} />
      <Trace pts={[[PLOT.x, END.y], [PLOT.x, PLOT.y]]} t={tDo} color={ORANGE} head={false} keep={axes} />
      {route > 0 && <Trace pts={[[END.x, END.y], [END.x, MID.y]]} t={tIn} color={ORANGE} keep={route} />}
      {route > 0 && <Trace pts={[[PLOT.x, PLOT.y], [MID.x, PLOT.y]]} t={tIn} color={ORANGE} keep={route} />}
      {/* they arrive at two corners of DOERS and run round it until they meet: the cell is closed */}
      {frame > 0 && (
        <>
          <Trace pts={[[END.x, MID.y], [END.x, PLOT.y], [DX, PLOT.y]]} t={frame} color={ORANGE} head={false} />
          <Trace pts={[[END.x, MID.y], [MID.x, MID.y], [MID.x, DY]]} t={frame} color={ORANGE} head={false} />
          <Trace pts={[[MID.x, PLOT.y], [DX, PLOT.y]]} t={frame} color={ORANGE} head={false} />
          <Trace pts={[[MID.x, PLOT.y], [MID.x, DY]]} t={frame} color={ORANGE} head={false} />
        </>
      )}
    </g>
  );
  return <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>{g < s1.to && hook}{ending}</svg>;
};
