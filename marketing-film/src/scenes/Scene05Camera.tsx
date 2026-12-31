import React from "react";
import { Art } from "../components/Art";
import { BG, BLACK, BLUE, WHITE } from "../design/colors";
import { BLUE_W, INK_W, P, at, tr } from "../design/layout";
import { inCubic, inOut, outCubic, seg, swell } from "../utils/easing";
import { T } from "../utils/timeline";
import { blueOf, toPath } from "../utils/pathUtils";

/** SCENE 05 · 345–420 · a company sells a camera. The circle the track became is the rim of a lens. Ring after ring is
 *  drawn inside it, two of them turn against each other, the aperture opens; then the body. The blue ring lets go of the
 *  lens and hangs as the strap. The shutter button goes down, the aperture shuts: a flash. */
const [LX, LY] = at(P.p05, 262, 248);
const R = 84 * P.p05.s;
const ENDS = blueOf("p05", { s: 1, ox: 0, oy: 0 }).slice(1);   // the small blue pieces where the strap is fixed

export const Scene05Camera: React.FC<{ f: number }> = ({ f }) => {
  if (f < 345 || f >= 420) return null;
  const p = P.p05, sw = INK_W / p.s;
  const open = inOut(seg(f, 366, 384)) * (1 - inCubic(seg(f, T.shutter, T.shutter + 4)));   // the aperture
  const press = swell(f, T.shutter - 2, 2) * (f < T.shutter + 6 ? 1 : 0);
  const turn = (f - 350) * 2.2;
  const rings = seg(f, 352, 372);
  const blade = (i: number) => { const a = (i / 7) * Math.PI * 2 + 0.5, r0 = R * 0.5, hole = r0 * (0.12 + 0.6 * open), b = a + 2.0; return `M${(LX + r0 * Math.cos(a)).toFixed(1)} ${(LY + r0 * Math.sin(a)).toFixed(1)}L${(LX + hole * Math.cos(b)).toFixed(1)} ${(LY + hole * Math.sin(b)).toFixed(1)}`; };
  return (
    <g transform={`translate(0 ${(5 * press).toFixed(2)})`}>
      <g transform={tr(p)}>
        <Art panel="p05" layers={["body"]} d={seg(f, 358, 386)} spread={0.45} order="right" sw={sw} fillColor={BG} />
        <Art panel="p05" layers={["lens"]} d={seg(f, 350, 372)} spread={0.5} sw={sw} fill={false} />
        {f >= 388 ? <g fill="none" stroke={BLUE} strokeWidth={(BLUE_W * 0.7) / p.s} strokeLinecap="round">{ENDS.map((q, i) => <path key={i} d={toPath(q)} pathLength={1} strokeDasharray={`${seg(f, 388, 396)} 2`} />)}</g> : null}
      </g>
      {/* inside the lens: two fine rings that turn against each other, and the blades of the aperture */}
      {rings > 0 ? (
        <g fill="none" stroke={BLACK} strokeLinecap="round" opacity={rings}>
          <circle cx={LX} cy={LY} r={R * 0.58} strokeWidth={2.2} strokeDasharray="3 15" transform={`rotate(${turn.toFixed(1)} ${LX} ${LY})`} />
          <circle cx={LX} cy={LY} r={R * 0.66} strokeWidth={2.2} strokeDasharray="22 10" transform={`rotate(${(-turn * 0.7).toFixed(1)} ${LX} ${LY})`} />
          <g strokeWidth={2.6}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={blade(i)} />)}</g>
          <circle cx={LX} cy={LY} r={R * 0.5 * (0.12 + 0.6 * open)} strokeWidth={2.6} fill={BG} />
        </g>
      ) : null}
      {f >= T.shutter + 3 ? <rect x={-600} y={-600} width={2300} height={3200} fill={WHITE} opacity={[0.55, 0.95, 0.5][f - T.shutter - 3] ?? 0} /> : null}
    </g>
  );
};
void outCubic;
