import React from "react";
import { Pose, apply, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, about, camAt, camM, slideOut } from "../components/Stage";
import { inOut, mix, outCubic, seg, smooth, swell } from "../components/motion";
import { H, INK, W, WHITE } from "../config/tokens";

/** SCENE 08 · 00:37–00:42 · the telescope goes up — and the film looks through it: a match cut on the lens to the far
 *  horizon, where the mountains and the sun are drawn while the camera travels on. */
const S = 3.3, OX = 368, OY = -101, T0 = 2220;
const LENS: [number, number] = [OX + 187 * S, OY + 159 * S];
const SV = 5.0, VX = 1100 - 278 * SV, VY = 560 - 97 * SV;         // the view: the sun of the panel sits right of the middle

export const S08: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  if (f < 2206 || f > 2546) return null;
  const cam = camAt(f, [[2220, 960, 540, 1.0], [2285, 960, 540, 1.0], [2345, 1000, 480, 1.1], [2368, 1000, 480, 1.1], [2412, LENS[0], LENS[1], 1.7]], 0.6);
  const raise = inOut(seg(t, 56, 102));
  const pose: Pose = {
    "T.farm": { r: 13 * (1 - raise) + 2.5 * swell(t, 50, 7) * (1 - raise) - 1.4 * swell(t, 100, 7), y: 5 * (1 - raise) },
    "T.head": { r: 6 * (1 - raise) }, "T.torso": { r: -2 * (1 - raise), sy: 1 + 0.005 * Math.sin(t / 27) },
    "W.head": { r: 5 * (1 - smooth(seg(t, 96, 138))) }, "W.pony": { r: 5 * Math.sin(t / 17) * (1 - smooth(seg(t, 96, 150))) + 6 * swell(t, 120, 9) }, "W.torso": { sy: 1 + 0.005 * Math.sin(t / 25 + 1) },
    "M.head": { r: 5 * (1 - smooth(seg(t, 108, 150))) }, "M.torso": { sy: 1 + 0.005 * Math.sin(t / 29 + 2) },
  };
  const M = solve("p08", pose);
  const iris = Math.pow(seg(t, 150, 198), 2.4);
  const lens = apply(camM(cam), LENS[0], LENS[1]);
  const R = iris * 2300;
  const d = seg(f, 2210, 2264);
  const view = camAt(f, [[2370, 1100, 560, 0.92], [2520, 1090, 540, 1.14], [2546, 1090, 540, 1.16]], 0.6);
  const vplace = `translate(${VX} ${VY}) scale(${SV})`;
  return (
    <g transform={slideOut(f, 2520, [0, -1080], 46)}>
      {iris < 1 ? (
        <g transform={about(W / 2, H / 2, mix(0.8, 1, outCubic(seg(f, 2206, 2260))))}>
          <Cam c={cam}>
            <g transform={`translate(${OX} ${OY}) scale(${S})`}>
              <Art panel="p08" layers={["bg"]} d={d} order="left" />
              <Art panel="p08" layers={["M", "W", "T"]} M={M} d={d} />
            </g>
          </Cam>
        </g>
      ) : null}
      {iris > 0 ? (
        <g>
          <defs><clipPath id="irisClip"><circle cx={lens[0]} cy={lens[1]} r={R} /></clipPath></defs>
          <g clipPath={iris < 1 ? "url(#irisClip)" : undefined}>
            <rect x={-W} y={-H} width={3 * W} height={3 * H} fill={WHITE} />
            <Cam c={view}>
              <g transform={vplace}>
                <Art panel="p08" layers={["bg"]} d={seg(t, 152, 226)} order="left" sw={1.25} hide={(s) => s.p.some((v, i) => i % 2 === 1 && v > 185)} />
                <Art panel="p08" layers={["sun"]} d={seg(t, 196, 250)} hide={(s) => s.len < 60} fill={false} sw={1.25} />
                <g transform={about(278, 97, 1 + 0.05 * swell(t, 262, 8))}><Art panel="p08" layers={["sun"]} d={seg(t, 236, 276)} hide={(s) => s.len >= 60} fill={false} sw={1.25} /></g>
              </g>
            </Cam>
          </g>
          {iris < 1 ? <circle cx={lens[0]} cy={lens[1]} r={R} fill="none" stroke={INK} strokeWidth={mix(3, 7, iris)} /> : null}
        </g>
      ) : null}
    </g>
  );
};
