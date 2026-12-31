import React from "react";
import { Art } from "../components/Art";
import { INF, infAt, loop } from "../components/InfinitySymbol";
import { Knot, ropes } from "../components/Knot";
import { BG, BLACK, BLUE, WHITE } from "../design/colors";
import { BLUE_W, INK_W, P, at, tr } from "../design/layout";
import { inCubic, inOut, land, mix, outCubic, outExpo, seg, swell } from "../utils/easing";
import { T } from "../utils/timeline";
import { Pt, morph, resample, toPath } from "../utils/pathUtils";

/** SCENES 08 + 09 · 675–900 · the work of connecting the two — that is marketing.
 *  Two hands, each with the end of a blue line. The ends come close, wait, and on "연결" they are tied: a real knot,
 *  pulled tight. The camera goes into it; the knot opens into two loops — one sign, drawn as a path: on one side what a
 *  company makes, on the other the person it is for. A light runs once around it. Then it holds. */
const A0 = at(P.p08, 99, 233), B0 = at(P.p08, 241, 233), C: Pt = [540, A0[1]];
const M = 150;

export const Scene08Connection: React.FC<{ f: number }> = ({ f }) => {
  if (f < 675) return null;
  const p = P.p08, sw = INK_W / p.s;
  const come = outExpo(seg(f, 676, 692)), leave = inCubic(seg(f, 750, 766));
  const pull = 12 * land(seg(f, 728, T.tight + 2), 0.3);
  const hx = (1 - come) * 460 + leave * 760 + pull;
  // the knot: the ends wind round each other (the loops open up), then both hands pull and it bites
  const w = seg(f, T.knot, T.tight + 1);
  const size = 36 * (w < 0.55 ? 1.9 * inOut(w / 0.55) : mix(1.9, 1, land((w - 0.55) / 0.45, 0.1)));
  const state = { a0: [A0[0] - hx, A0[1]] as Pt, b0: [B0[0] + hx, B0[1]] as Pt, c: C, gap: mix(330, 34, inOut(seg(f, 690, 712))), size, rot: mix(-80, 0, inOut(w)) };
  const R = ropes(state);
  // a wave runs out along both ropes when the knot bites
  const wave = (q: Pt[], side: number): Pt[] => { const u = (f - T.tight) / 12; if (u <= 0 || u >= 1) return q; return q.map(([x, y]) => { const d = (side * (x - 540)) / 380 - u; return [x, y - 13 * (1 - u) * Math.exp(-d * d * 60)] as Pt; }); };
  const open = inOut(seg(f, 752, 784));                     // the knot opens into the two loops
  const A = resample(wave(R.A, -1), M), B = resample(wave(R.B, 1), M);
  const done = f >= 784;
  const light = seg(f, 800, 838), again = seg(f, 888, 900);
  const run = (u: number, len = 0.5) => toPath(Array.from({ length: 24 }, (_, i) => infAt(Math.PI + (u * 2 * Math.PI) - (len * i) / 23)));
  const pulse = seg(f, T.tight, T.tight + 12);
  const k9 = 2.2, bag: Pt = [INF.cx - INF.a * 0.63, INF.cy + 6], man: Pt = [INF.cx + INF.a * 0.63, INF.cy + 4];
  return (
    <g>
      {f < 768 ? (
        <g transform={tr(p)}>
          <g transform={`translate(${(-hx / p.s).toFixed(2)} 0)`}><Art panel="p08" layers={["handL"]} d={seg(f, 676, 694)} spread={0.5} order="left" sw={sw} fillColor={BG} /></g>
          <g transform={`translate(${(hx / p.s).toFixed(2)} 0)`}><Art panel="p08" layers={["handR"]} d={seg(f, 676, 694)} spread={0.5} order="right" sw={sw} fillColor={BG} /></g>
        </g>
      ) : null}
      {pulse > 0 && pulse < 1 ? <circle cx={C[0]} cy={C[1]} r={30 + 190 * outCubic(pulse)} fill="none" stroke={BLUE} strokeWidth={10 * (1 - pulse)} opacity={0.8 * (1 - pulse)} /> : null}
      {f < 752 ? <Knot A={R.A.length > 2 ? wave(R.A, -1) : R.A} B={R.B.length > 2 ? wave(R.B, 1) : R.B} w={BLUE_W * 1.2} /> : !done ? (
        <g fill="none" stroke={BLUE} strokeWidth={BLUE_W * 1.2} strokeLinecap="round" strokeLinejoin="round">
          <path d={toPath(morph(B, loop(1, M), open))} /><path d={toPath(morph(A, loop(-1, M), open))} />
        </g>
      ) : (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={toPath(Array.from({ length: 241 }, (_, i) => infAt((i / 240) * 2 * Math.PI)), true)} stroke={BLUE} strokeWidth={BLUE_W * 1.2 * (1 + 0.05 * swell(f, T.word + 6, 3))} />
          {light > 0 && light < 1 ? <path d={run(light)} stroke={WHITE} strokeWidth={5} opacity={0.85 * Math.sin(Math.PI * light) ** 0.5} /> : null}
          {again > 0 ? <path d={run(again * 0.22, 0.3)} stroke={WHITE} strokeWidth={5} opacity={0.85 * again} /> : null}
          {/* the end of the film is its beginning: the line sets off again, out to the left edge it came in from */}
          {again > 0.3 ? <path d={`M${(INF.cx - INF.a).toFixed(1)} ${INF.cy}C${INF.cx - INF.a - 40} ${INF.cy - 150 * again} ${-60} ${INF.cy - 60} ${mix(INF.cx - INF.a, -80, (again - 0.3) / 0.7).toFixed(1)} ${(INF.cy + 40).toFixed(1)}`} stroke={BLUE} strokeWidth={BLUE_W * 1.2} pathLength={1} strokeDasharray={`${((again - 0.3) / 0.7).toFixed(3)} 2`} /> : null}
        </g>
      )}
      {f >= 788 ? (
        <g>
          <g transform={`translate(${bag[0]} ${bag[1]}) scale(${k9}) translate(-78 -231)`}><Art panel="p09" layers={["bag"]} d={seg(f, 790, 812)} spread={0.5} sw={INK_W / k9} fill={false} /></g>
          <g transform={`translate(${man[0]} ${man[1]}) scale(${k9}) translate(-270 -222)`}><Art panel="p09" layers={["man"]} d={seg(f, 796, 826)} spread={0.5} sw={INK_W / k9} fill={false} /></g>
        </g>
      ) : null}
    </g>
  );
};
void BLACK;
