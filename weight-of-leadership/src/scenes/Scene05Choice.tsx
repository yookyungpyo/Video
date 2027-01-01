import React from "react";
import { GRAY, INK, IVORY, RED, T } from "../config";
import { Cam, Cut, Svg, inExpo, shake } from "../components/kit";
import { mix, outCubic, ring, rnd, seg, smooth } from "../motion";

/** 05 · 300–360 · THE CHOICE. Everything stops. A road that parts in two, black on either side, and one man in front
 *  of it. The red line tries the left, tries the right; gathers on one. Nothing moves. Then he takes the step. */
const ROAD = "M60 1930L340 1300Q300 900 -90 560L-90 -60L60 -60Q300 640 540 1180Q780 640 1020 -60L1170 -60L1170 560Q780 900 740 1300L1020 1930Z";
const VEE = "M60 -60Q300 640 540 1180Q780 640 1020 -60Z";
const LEFT = "M540 1486Q500 1250 300 900T10 330", RIGHT = "M540 1486Q580 1250 780 900T1070 330";
const SC = 2.58, FX = 540, FY = 1500;
export const AHEAD: [number, number] = [830, 720];

export const Scene05: React.FC<{ f: number }> = ({ f }) => {
  if (f < 299 || f >= 362) return null;
  const g = f >= 341 && f < 346 ? 341 : f;                                              // five frames in which nothing moves
  const a = outCubic(seg(g, 310, 326)), b = outCubic(seg(g, 316, 334)), pick = smooth(seg(g, 334, 341)), step = seg(f, 346, T.step), land = f >= T.step ? 1 : 0;
  const push = 1 + 0.07 * smooth(seg(g, 300, 341)), [sx, sy] = shake(f, T.step, 18, 12), go = inExpo(seg(f, 354, 362));
  const lift = Math.sin(Math.PI * step) * 12 * (1 - land), fwd = land ? 1 : step;
  return (
    <Cam id="mb5" ax={mix(540, AHEAD[0], go)} ay={mix(1300, AHEAD[1], go)} px={mix(540, AHEAD[0], go) + sx} py={mix(1300, AHEAD[1], go) + sy} k={push * (1 + 7 * go)} blur={[30 * go, 44 * go]}>
      <Svg>
        <rect x={-200} y={-200} width={1480} height={2320} fill={INK} />
        <defs><clipPath id="road5"><path d={ROAD} /></clipPath></defs>
        <path d={ROAD} fill={IVORY} />
        <g clipPath="url(#road5)" stroke={GRAY} strokeWidth={1.6} opacity={0.55}>{Array.from({ length: 150 }, (_, i) => { const y = -40 + i * 13.2; return <line key={i} x1={-100 + 60 * rnd(i, 2)} y1={y} x2={1180 - 60 * rnd(i, 3)} y2={y} strokeDasharray={`${180 + 300 * rnd(i, 4)} ${20 + 60 * rnd(i, 5)}`} />; })}</g>
        <path d={VEE} fill="#4A463F" />
        <path d={VEE} fill={INK} transform="translate(540 -60) scale(0.86 0.93) translate(-540 60)" />
        <path d={`M${FX - 34} ${FY - 4}L${FX - 6} ${FY - 4}L${FX - 22} 1930L${FX - 110} 1930ZM${FX + 6} ${FY - 4}L${FX + 34} ${FY - 4}L${FX + 110} 1930L${FX + 22} 1930Z`} fill={INK} opacity={0.88} />
        <path d={LEFT} fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" pathLength={1} strokeDasharray={`${a * (1 - pick) * 0.9} 2`} />
        <path d={RIGHT} fill="none" stroke={RED} strokeWidth={mix(5, 10, pick)} strokeLinecap="round" pathLength={1} strokeDasharray={`${mix(b * 0.72, 1, pick * (land ? 1 : 0.4))} 2`} />
        <Cut name="stand" ox={FX - 166 * SC} oy={FY - 380 * SC} s={SC} t={`translate(${(7 * fwd).toFixed(2)} ${(-16 * fwd - lift).toFixed(2)}) translate(${FX} ${FY}) skewX(${(3.2 * ring(f, 300, 11, 8)).toFixed(2)}) translate(${-FX} ${-FY})`} />
      </Svg>
    </Cam>
  );
};
