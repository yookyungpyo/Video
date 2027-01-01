import React from "react";
import { INK, RED } from "../config";
import { Cam, Cut, Ink, Svg, inExpo } from "../components/kit";
import { mix, outCubic, outExpo, seg, smooth } from "../motion";

/** 01 · 0–60 · THE THOUGHT. Black. One red line cuts it open like paper; behind it, a man thinking. A thin red line
 *  leaves his temple, gathers itself — and is gone to the right, and the camera after it. */
const SC = 2.7, OX = -8, OY = 1928 - 498 * SC, TX = OX + 188 * SC, TY = OY + 112 * SC;
const LINE = `M${TX} ${TY}C${TX + 80} ${TY + 26} ${TX + 150} ${TY + 34} ${TX + 214} ${TY - 30}C${TX + 280} ${TY - 96} ${TX + 380} ${TY - 150} 1200 ${TY - 136}`;

export const Scene01: React.FC<{ f: number }> = ({ f }) => {
  if (f >= 61) return null;
  const k = mix(3.1, 1, outExpo(seg(f, 10, 40))), whip = inExpo(seg(f, 52, 60)), open = outExpo(seg(f, 3, 16));
  const grow = outCubic(seg(f, 26, 41)), back = smooth(seg(f, 42, 50)), fire = inExpo(seg(f, 50, 56));
  const len = f < 42 ? 0.6 * grow : f < 50 ? mix(0.6, 0.16, back) : mix(0.16, 1, fire), sw = f < 42 ? 5 : f < 50 ? mix(5, 11, back) : mix(14, 7, fire);
  return (
    <>
      <Cam id="mb1" ax={TX} ay={TY} px={TX - 1700 * whip} k={k} blur={[70 * whip, 0]}>
        <Svg>
          <Cut name="profile" ox={OX} oy={OY} s={SC} />
          {f >= 26 ? <path d={LINE} fill="none" stroke={RED} strokeWidth={sw / Math.max(1, k * 0.8)} strokeLinecap="round" pathLength={1} strokeDasharray={`${len} 2`} /> : null}
          <Ink f={f} at={26} x={TX} y={TY} n={9} seed={4} color={RED} speed={7} grav={0.25} cone={2.4} dir={-0.5} />
          <Ink f={f} at={50} x={TX + 40} y={TY + 10} n={10} seed={8} speed={11} grav={0.3} cone={1.6} dir={Math.PI} />
        </Svg>
      </Cam>
      {f < 18 ? (
        <Svg>
          <g transform="rotate(-5 540 960)">
            <rect x={-700} y={-900 - 1500 * open} width={2500} height={1860} fill={INK} />
            <rect x={-700} y={960 + 1500 * open} width={2500} height={1860} fill={INK} />
            {f < 9 ? <line x1={-200} y1={960} x2={-200 + 1700 * outExpo(seg(f, -1, 3.5))} y2={960} stroke={RED} strokeWidth={mix(14, 2, seg(f, 3, 9))} strokeLinecap="round" /> : null}
          </g>
        </Svg>
      ) : null}
    </>
  );
};
