import React from "react";
import { AbsoluteFill, Audio, Img, staticFile, useCurrentFrame } from "remotion";
import { Cam, Svg, inExpo, shake } from "./components/kit";
import { FONT, INK, IVORY, RED, T } from "./config";
import { inCubic, mix, outExpo, seg } from "./motion";
import { Subtitles } from "./Subtitles";
import { Film3D } from "./three/Film3D";

/** The Three.js edition: the picture comes from one WebGL canvas (three/Film3D.tsx); on top of it, flat, lie what was
 *  always flat — the cut that opens the film, the black that wipes scene 04 away, the last black, the paper, the type. */
export const LeadershipReel3D: React.FC<{ sound?: boolean; text?: boolean; cover?: boolean }> = ({ sound = true, text = true, cover = false }) => {
  const f = useCurrentFrame();
  const whip = f < 60 ? inExpo(seg(f, 52, 60)) : 0, in2 = f >= 59 && f < 80 ? 1 - outExpo(seg(f, 59, 67)) : 0, crash2 = f < 150 ? inExpo(seg(f, 142, 150)) : 0, go3 = f >= 200 && f < 211 ? inExpo(seg(f, 203, 211)) : 0;
  const in4 = f >= 209 && f < 226 ? 1 - outExpo(seg(f, 209, 218)) : 0, go5 = f >= 350 && f < 362 ? inExpo(seg(f, 354, 362)) : 0, in6 = f >= 362 && f < 374 ? 1 - outExpo(seg(f, 362, 370)) : 0, fall = f >= 580 && f < 600 ? inExpo(seg(f, 584, 598)) : 0;
  const c9 = f >= T.land + 4 && f < T.land + 13 ? 1 - outExpo(seg(f, T.land + 4, T.land + 13)) : 0;
  const sh = [shake(f, T.decide, 20, 12), shake(f, T.step, 18, 12), shake(f, T.cut, 22, 12), shake(f, T.land, 30, 14), shake(f, 664, 5, 8), shake(f, 690, 7, 8), shake(f, 716, 9, 9), shake(f, 735, 6, 10)].reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
  const open = outExpo(seg(f, 3, 16)), wipe = inCubic(seg(f, 289, 298)), end = outExpo(seg(f, 840, 847));
  return (
    <AbsoluteFill style={{ background: (f >= 299 && f < 362) || (f >= 510 && f < 600) ? INK : IVORY, overflow: "hidden" }}>
      {sound ? <Audio src={staticFile("audio/mix.m4a")} /> : null}
      <Cam id="mb3d" px={540 + sh[0] + 1700 * in2} py={960 + sh[1]} blur={[70 * whip + 70 * in2 + 26 * crash2 + 46 * go3 + 46 * in4 + 30 * go5, 10 * crash2 + 28 * go3 + 28 * in4 + 44 * go5 + 36 * in6 + 60 * fall + 14 * c9]}>
        <Film3D f={Math.min(f, 839)} />
      </Cam>
      <Svg>
        {f < 18 ? <g transform="rotate(-5 540 960)"><rect x={-700} y={-900 - 1500 * open} width={2500} height={1860} fill={INK} /><rect x={-700} y={960 + 1500 * open} width={2500} height={1860} fill={INK} />{f < 9 ? <line x1={-200} y1={960} x2={-200 + 1700 * outExpo(seg(f, -1, 3.5))} y2={960} stroke={RED} strokeWidth={mix(14, 2, seg(f, 3, 9))} strokeLinecap="round" /> : null}</g> : null}
        {wipe > 0 && f < 301 ? <path d="M-1600 -300H900C1180 300 1010 800 1260 1400C1370 1750 1210 2000 1320 2300H-1600Z" fill={INK} transform={`translate(${mix(-1560, 260, wipe).toFixed(1)} 0)`} /> : null}
        {f >= 600 && f < 616 ? <rect x={0} y={-1960 * (f < 604 ? 0 : ((f - 604) / 11) ** 2 * (3 - (2 * (f - 604)) / 11))} width={1080} height={1930} fill={INK} /> : null}
        {f >= 840 ? <g><rect x={0} y={0} width={1080} height={1920} fill={INK} /><line x1={mix(-40, 846, end)} y1={952} x2={mix(1120, 846, end)} y2={952} stroke={RED} strokeWidth={mix(6, 30, end)} strokeLinecap="round" /></g> : null}
      </Svg>
      <Img src={staticFile("textures/paper.png")} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, mixBlendMode: "multiply", opacity: 0.9 }} />
      {f >= 846 ? <div style={{ position: "absolute", left: 846 - 16, top: 952 - 16, width: 32, height: 32, borderRadius: 16, background: RED }} /> : null}
      {text && !cover ? <Subtitles f={f} plates={false} /> : null}
      {cover ? <div style={{ position: "absolute", left: 80, top: 372, fontFamily: FONT, fontWeight: 900, fontSize: 168, lineHeight: "190px", letterSpacing: "-0.055em", color: INK, whiteSpace: "nowrap" }}>한 사람의 <span style={{ color: RED }}>힘</span></div> : null}
    </AbsoluteFill>
  );
};
