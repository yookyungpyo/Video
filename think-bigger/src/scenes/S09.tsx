import React from "react";
import { Art } from "../components/Art";
import { Line, about } from "../components/Stage";
import { inCubic, inOut, mix, seg, smooth, step } from "../components/motion";
import { INK, LINE, PS, place, scr } from "../config/tokens";
import { Globe, globeAt } from "./S08";

/** SCENE 09 · 00:20–00:23 · not a tool to save time. The globe is the face of a clock; the hands race — then the circle
 *  opens: it grows into the edge of the world, and that edge keeps growing until it is the horizon. One small figure looks at it. */
const CLOCK = { cx: 540, cy: 1240, r: 330 };
/** the edge of the globe in panel 09 is very nearly a circle: its centre and radius on screen */
const EDGE = { cx: scr(255, 420)[0], cy: scr(255, 420)[1], r: 358 * PS };
export const HORIZON = EDGE.cy - EDGE.r;                    // where the horizon ends up
const HIKER = scr(132, 330);

export const S09: React.FC<{ f: number }> = ({ f }) => {
  if (f < 1200 || f >= 1380) return null;
  const g0 = globeAt(1200);
  const toClock = inOut(seg(f, 1200, 1222)), open = inOut(seg(f, 1262, 1302)), flat = inCubic(seg(f, 1336, 1380));
  const grow = Math.exp(Math.log(70) * flat);
  const r = mix(mix(g0.r, CLOCK.r, toClock), EDGE.r, open) * grow;
  const cx = mix(mix(g0.cx, CLOCK.cx, toClock), EDGE.cx, open);
  const cy = flat > 0 ? HORIZON + r : mix(mix(g0.cy, CLOCK.cy, toClock), EDGE.cy, open);
  const hands = seg(f, 1212, 1226), off = seg(f, 1254, 1266);
  const spin = 360 * 3 * inCubic(seg(f, 1224, 1262));     // time, running
  const push = 1;
  return (
    <g transform={about(HIKER[0], HIKER[1], push)}>
      {f < 1222 ? <Globe cx={cx} cy={cy} r={r} erase={seg(f, 1200, 1220)} /> : r < 30000 ? <circle cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeWidth={LINE * PS} /> : <Line pts={[[-200, HORIZON], [1280, HORIZON]]} sw={LINE * PS} />}
      {off < 1 ? (
        <g transform={`translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${(r / CLOCK.r).toFixed(4)})`} stroke={INK} strokeWidth={LINE * PS} strokeLinecap="round" fill="none">
          {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, k = step(f, 1206 + i, 3, 0.7) * (1 - off); return k > 0 ? <line key={i} x1={Math.sin(a) * (CLOCK.r - 30)} y1={-Math.cos(a) * (CLOCK.r - 30)} x2={Math.sin(a) * (CLOCK.r - 30 - (i % 3 ? 26 : 52) * k)} y2={-Math.cos(a) * (CLOCK.r - 30 - (i % 3 ? 26 : 52) * k)} /> : null; })}
          <g transform={`rotate(${(spin / 12 - 60).toFixed(2)})`}><Line pts={[[0, 0], [0, -150]]} d={hands} erase={off} sw={LINE * PS} /></g>
          <g transform={`rotate(${spin.toFixed(2)})`}><Line pts={[[0, 0], [0, -235]]} d={hands} erase={off} sw={LINE * PS} /></g>
        </g>
      ) : null}
      {f >= 1280 ? (
        <g>
          <g transform={about(EDGE.cx, HORIZON, grow)}><g transform={place}><Art panel="p09" layers={["land"]} d={seg(f, 1296, 1336)} order="left" spread={0.4} sw={LINE / grow} fill={false} /></g></g>
          <g transform={place}>
            <Art panel="p09" layers={["hill"]} d={seg(f, 1282, 1304)} fill={false} />
            <Art panel="p09" layers={["hiker"]} d={seg(f, 1288, 1322)} spread={0.5} />
          </g>
        </g>
      ) : null}
    </g>
  );
};
void smooth;
