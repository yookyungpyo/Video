import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Shutter, ShutterLines, WipeClip, camAt } from "../components/Stage";
import { inOut, mix, seg, smooth, swell } from "../components/motion";
import { cut56 } from "./cuts";
import { H, INK, KR, W } from "../config/tokens";

/** SCENE 06 · 00:25–00:31 · thank you. A hand comes to rest on a shoulder, one after the other they nod.
 *  The drawing steps back to a light grey while the one sentence of the film stands in the middle. */
const S = 3.3, OX = 368, OY = -101, T0 = 1500;
export const LINE_Y = 610;                               // screen height of the one line everything folds into at the end
const SENTENCE = "함께 걸어온 여러분, 정말 고생 많았습니다.";
const grey = (k: number) => { const v = Math.round(mix(0x11, 0xcd, k)); return `rgb(${v},${v},${v})`; };

export const S06: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  const w = cut56(f);
  if (w.e <= 0 || f > 1876) return null;
  const cam = camAt(f, [[1500, 960, 540, 1.0], [1830, 990, 522, 1.08], [1870, 990, 522, 1.08]], 0.7);     // a slow move closer, nothing else
  const hand = inOut(seg(t, 50, 92));
  const pose: Pose = {
    "A.arm": { r: -9 * (1 - hand) + 1.1 * swell(t, 92, 5) + 1.0 * swell(t, 150, 6) + 1.0 * swell(t, 170, 6) },
    "A.head": { r: 4.5 * swell(t, 128, 13) + 0.5 * Math.sin(t / 41) }, "A.torso": { sy: 1 + 0.005 * Math.sin(t / 27) },
    "B.torso": { y: 1.1 * swell(t, 92, 6), sy: 1 + 0.005 * Math.sin(t / 25 + 1) },
    "B.head": { r: (-3 * smooth(seg(t, 92, 130))) * (1 - smooth(seg(t, 280, 322))) + 4 * swell(t, 176, 14) },
    "C.head": { r: -1.5 * smooth(seg(t, 100, 140)) * (1 - smooth(seg(t, 280, 322))) - 4 * swell(t, 204, 14) }, "C.torso": { sy: 1 + 0.005 * Math.sin(t / 29 + 2) },
  };
  const M = solve("p06", pose);
  const soft = smooth(seg(t, 112, 170)) * (1 - smooth(seg(t, 312, 332)));
  const color = grey(soft);
  const say = seg(t, 118, 206), unsay = seg(t, 312, 334);
  const flat = inOut(seg(f, 1832, 1864));                // the picture closes to the one line
  const place = `translate(${OX} ${OY}) scale(${S})`;
  const x0 = 960 - 620, x1 = 960 + 620;
  return (
    <g>
      {w.e < 1 ? <WipeClip id="c56n" w={w} side="new" /> : null}
      {flat > 0 ? <Shutter id="sh6" y={LINE_Y} e={flat} /> : null}
      <g clipPath={w.e < 1 ? "url(#c56n)" : undefined}>
        <g clipPath={flat > 0 ? "url(#sh6)" : undefined}>
          <Cam c={cam}>
            <g transform={place}>
              <Art panel="p06" layers={["bg", "C", "B", "A"]} M={M} color={color} />
              <Art panel="p06" layers={["rays"]} d={seg(t, 94, 112)} erase={seg(t, 150, 168)} fill={false} />
            </g>
          </Cam>
        </g>
      </g>
      <ShutterLines y={LINE_Y} e={flat} rest={seg(f, 1864, 1876)} />
      {say > 0 && unsay < 1 ? (
        <g>
          <defs>
            <linearGradient id="sayGrad" gradientUnits="userSpaceOnUse" x1={mix(x0 - 260, x1, say)} x2={mix(x0, x1 + 260, say)} y1="0" y2="0"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#000" /></linearGradient>
            <mask id="sayMask" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}><rect x="0" y="0" width={W} height={H} fill="url(#sayGrad)" /></mask>
          </defs>
          <g mask="url(#sayMask)" opacity={1 - unsay}>
            <text x={960} y={566} textAnchor="middle" fontFamily={KR} fontWeight={700} fontSize={66} letterSpacing="-0.5" fill={INK} stroke="#fff" strokeWidth={16} strokeLinejoin="round" paintOrder="stroke">{SENTENCE}</text>
          </g>
        </g>
      ) : null}
    </g>
  );
};
