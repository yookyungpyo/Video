import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { about, slideOut } from "../components/Stage";
import { inOut, mix, seg, smooth, swell } from "../components/motion";
import { INK, LINE, PS, W, place } from "../config/tokens";
import { laptop } from "./S01";

/** SCENE 02 · 00:03–00:05 · the target turns out to be a laptop. Reports: fast hands, pages flying out one after the other. */
const T0 = 180;
/** the centres of the two drawn pages (panel pixels) */
const PAGES: [string, number, number][] = [["paper1", 258, 90], ["paper2", 232, 168]];
export const PAN: [number, number] = [-1250, 0];
/** this panel is cut by its left edge (the stack, his back): it sits a little larger, so that edge is outside the frame */
const WIDER = about(994, 1920, 1.11);

export const S02: React.FC<{ f: number }> = ({ f }) => {
  if (f < T0 || f >= 308) return null;
  const L = laptop();
  const e = inOut(seg(f, 180, 198));                        // circle → laptop
  const type = smooth(seg(f, 204, 214));
  const pose: Pose = {
    "man.hand": { y: type * 2.8 * Math.sin((f / 7) * Math.PI * 2), x: type * 1.2 * Math.sin((f / 11) * Math.PI * 2), r: type * 2 * Math.sin((f / 7) * Math.PI * 2 + 1) },
    "man.head": { r: type * (1.6 * Math.sin(f / 9) - 1.5) }, man: { r: type * 0.5 * Math.sin(f / 13) },
  };
  const M = solve("p02", pose);
  const path = L.ring.map((q, i) => `${i ? "L" : "M"}${mix(q[0], L.pts[i][0], e).toFixed(1)} ${mix(q[1], L.pts[i][1], e).toFixed(1)}`).join("");
  return (
    <g transform={`${slideOut(f, 300, PAN, 14)} ${about(W / 2, 1300, 1 + 0.04 * smooth(seg(f, 198, 300)))}`}>
      <g transform={`${WIDER} ${place}`}>
        <Art panel="p02" layers={["desk"]} d={seg(f, 184, 200)} fill={false} />
        <g transform={`translate(0 ${(-1.2 * swell(f, 244, 3) - 1.2 * swell(f, 276, 3)).toFixed(2)})`}><Art panel="p02" layers={["stack"]} d={seg(f, 196, 218)} fill={false} /></g>
        {e >= 1 ? <Art panel="p02" layers={["laptop"]} fill={false} /> : null}
        <Art panel="p02" layers={["man"]} M={M} d={seg(f, 186, 214)} spread={0.5} fill={false} />
        <g transform={`translate(${(-9 * ((f / 9) % 1)).toFixed(2)} ${(2.8 * ((f / 9) % 1)).toFixed(2)})`}><Art panel="p02" layers={["lines"]} d={seg(f, 208, 218)} fill={false} /></g>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const u = (f - (212 + i * 15)) / 44;
          if (u <= 0 || u >= 1) return null;
          const [name, cx, cy] = PAGES[i % 2];
          const x = mix(262, 392, u * u), y = mix(262, 108, 1 - (1 - u) * (1 - u)), s = mix(0.3, 1.05, smooth(u * 1.6));
          return <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(-24 + 44 * u).toFixed(2)}) scale(${s.toFixed(3)}) translate(${-cx} ${-cy})`}><Art panel="p02" layers={[name]} sw={LINE / s} fill={false} /></g>;
        })}
      </g>
      {e < 1 ? <path d={path} fill="none" stroke={INK} strokeWidth={LINE * PS * 1.11} strokeLinecap="round" strokeLinejoin="round" /> : null}
    </g>
  );
};
