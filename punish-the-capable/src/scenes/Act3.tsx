import React from "react";
import { Ink, Place } from "../components/Ink";
import { Gift } from "../components/Props";
import { clamp, inOut, mix, ring, seg, smooth, step } from "../components/motion";
import { LINE, T, W, WHITE } from "../config/tokens";
import { Shot, zoom } from "./shot";

/** 08 — the same gift in both pairs of hands; the camera goes from face to face and stays on the one who carried */
export const S08: React.FC<{ f: number }> = ({ f }) => {
  const c = T.s08, s = 2.4, sw = LINE / s, X = 150, Y = 469;
  const wide: [number, number, number] = [540, 1115, 1], worker: [number, number, number] = [X + (325 - 95) * s, Y + 252 * s, 1.8], other: [number, number, number] = [X + 100 * s, Y + 258 * s, 1.8];
  const a = step(f, c.cuts[0], 2.6), b = step(f, c.cuts[1], 2.6), d = step(f, c.cuts[2], 2.6);
  const cam = [0, 1, 2].map((k) => mix(mix(mix(wide[k], worker[k], a), other[k], b), worker[k], d));
  const k = cam[2] * (1 + 0.07 * smooth(seg(f, c.cuts[2], 684)) * d);                    // a last slow push, then rest
  const look = step(f, c.cuts[2] + 8, 5);
  return (
    <Shot f={f} i={7} noIn>
      <g transform={`translate(540 1115) scale(${k}) translate(${-cam[0]} ${-cam[1]})`}>
        <Place x={X} y={Y} s={s} flip>
          <Ink panel="p08" groups={["manL", "manR"]} sw={sw} d={seg(f, c.draw[0] - 2, c.draw[1])} spread={0.5} move={(st) => (st.len < 4 && st.p[0][0] < 115 && st.p[0][1] > 218 && st.p[0][1] < 232 ? `translate(${1.3 * look} ${0.6 * look})` : undefined)} />
          <Ink panel="p08" groups={["sparkL", "sparkR"]} sw={sw} d={seg(f, 610, 616)} fill={false} spread={0.8} />
        </Place>
        {[0, 1].map((i) => (f < 606 ? <Gift key={i} x={i ? 661 : 409} y={1300} s={2.35} sw={LINE} opacity={1 - seg(f, 601, 606)} /> : null))}
      </g>
      <rect x={0} y={0} width={W} height={612} fill={WHITE} /><rect x={0} y={610} width={W} height={70} fill="url(#toWhiteUp)" />
      <rect x={0} y={1500} width={W} height={94} fill="url(#toWhiteDown)" /><rect x={0} y={1592} width={W} height={330} fill={WHITE} />
    </Shot>
  );
};

/** 09 — the scale: work on one side, reward on the other. It tips, slowly, to the work */
export const S09: React.FC<{ f: number }> = ({ f }) => {
  const c = T.s09, s = 2.1, sw = LINE / s, P: [number, number] = [189, 103];
  const tip = -13 * (inOut(seg(f, c.tip[0], c.tip[1])) + 0.05 * ring(f, c.tip[1] - 6, 16, 9)) + 1.6 * ring(f, c.loadL, 9, 6) - 1.4 * ring(f, c.loadR, 9, 6);
  const a = (tip * Math.PI) / 180, L = 77;
  const left: [number, number] = [-L * Math.cos(a) + L, -L * Math.sin(a)], right: [number, number] = [L * Math.cos(a) - L, L * Math.sin(a)];
  const look = step(f, c.bubble[1], 4), heavy = step(f, c.tip[0] + 12, 7);
  return (
    <Shot f={f} i={8}>
      <g transform={zoom(540, 1000, 1 + 0.02 * smooth(seg(f, 690, 780)))}>
        <Place x={193} y={609} s={s}>
          <Ink panel="p09" groups={["man", "eyes"]} sw={sw} d={seg(f, c.man[0] - 2, c.man[1])} spread={0.5} move={(st) => (st.g === "eyes" ? `translate(${1.5 * look - 2.6 * heavy} ${-1.4 * look})` : undefined)} />
          <Ink panel="p09" groups={["bubble"]} sw={sw} d={seg(f, c.bubble[0], c.bubble[1])} order="bottom" fill={false} />
          <Ink panel="p09" groups={["pillar"]} sw={sw} d={seg(f, c.scale[0], c.scale[0] + 9)} order="bottom" fill={false} />
          <g transform={`rotate(${tip} ${P[0]} ${P[1]})`}><Ink panel="p09" groups={["beam"]} sw={sw} d={seg(f, c.scale[0] + 5, c.scale[0] + 13)} fill={false} spread={0.7} /></g>
          <g transform={`translate(${left[0]} ${left[1]})`}><Ink panel="p09" groups={["panL"]} sw={sw} d={seg(f, c.scale[0] + 9, c.loadL)} order="bottom" fill={false} /></g>
          <g transform={`translate(${right[0]} ${right[1]})`}><Ink panel="p09" groups={["panR"]} sw={sw} d={seg(f, c.scale[0] + 14, c.loadR)} order="bottom" fill={false} /></g>
        </Place>
      </g>
      <rect x={0} y={1486} width={W} height={100} fill="url(#toWhiteDown)" /><rect x={0} y={1584} width={W} height={340} fill={WHITE} />
    </Shot>
  );
};

/** 10 — he looks at the city; the camera pulls back, the lines go, the question stays */
export const S10: React.FC<{ f: number }> = ({ f }) => {
  const c = T.s10, s = 2.3, sw = LINE / s, [e0, e1] = c.erase, span = e1 - e0;
  const er = (from: number, to: number) => seg(f, e0 + span * from, e0 + span * to);
  const k = mix(1.17, 1, smooth(seg(f, 780, 852)));
  const d = (o: number) => seg(f, c.draw[0] + o, c.draw[1] + o);
  return (
    <Shot f={f} i={9} noOut>
      <g transform={zoom(540, 1180, k)}>
        <Place x={160} y={516} s={s}>
          <Ink panel="p10" groups={["sun"]} sw={sw} d={d(4)} erase={er(0, 0.3)} fill={false} spread={0.6} />
          <Ink panel="p10" groups={["hills"]} sw={sw} d={d(2)} erase={er(0.12, 0.42)} fill={false} />
          <Ink panel="p10" groups={["city"]} sw={sw} d={d(6)} erase={er(0.25, 0.6)} fill={false} spread={0.6} />
          <Ink panel="p10" groups={["ground"]} sw={sw} d={d(-2)} erase={er(0.5, 0.8)} fill={false} />
          <Ink panel="p10" groups={["man"]} sw={sw} d={d(0)} erase={er(0.66, 1)} spread={0.5} />
        </Place>
      </g>
      <rect x={0} y={1500} width={W} height={94} fill="url(#toWhiteDown)" /><rect x={0} y={1592} width={W} height={330} fill={WHITE} />
    </Shot>
  );
};
