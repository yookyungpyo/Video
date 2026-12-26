import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Cam, Grow, Line, about, camAt, panelY } from "../components/Stage";
import { inOut, mix, outCubic, seg, smooth, swell } from "../components/motion";
import { H, INK, KR, W } from "../config/tokens";

/** SCENE 06 · 00:25–00:31 · thank you. A hand comes to rest on a shoulder, one after the other they nod.
 *  The drawing steps back to a light grey while the one sentence of the film stands in the middle. */
const S = 3.3, OX = 368, OY = -101, T0 = 1500;
export const LINE_Y = 610;                               // screen height of the one line everything folds into at the end
const SENTENCE = "함께 걸어온 여러분, 정말 고생 많았습니다.";
const grey = (k: number) => { const v = Math.round(mix(0x11, 0xcd, k)); return `rgb(${v},${v},${v})`; };

export const S06: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  if (f < 1488 || f > 1870) return null;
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
  const d = seg(f, 1494, 1550);
  const soft = smooth(seg(t, 112, 170)) * (1 - smooth(seg(t, 312, 332)));
  const color = grey(soft);
  const say = seg(t, 118, 206), unsay = seg(t, 312, 334);
  const flat = seg(f, 1834, 1868);
  const from = panelY(LINE_Y, cam, OY, S);
  const place = `translate(${OX} ${OY}) scale(${S})`;
  const x0 = 960 - 620, x1 = 960 + 620;
  return (
    <g>
      <g transform={about(W / 2, H / 2, mix(0.8, 1, outCubic(seg(f, 1488, 1544))))}>
        <Cam c={cam}>
          <g transform={place}>
            {flat <= 0 ? (
              <>
                <Art panel="p06" layers={["bg", "C", "B", "A"]} M={M} d={d} color={color} />
                <Art panel="p06" layers={["rays"]} d={seg(t, 94, 112)} erase={seg(t, 150, 168)} fill={false} />
              </>
            ) : ["bg", "C", "B", "A"].map((l) => <Grow key={l} panel="p06" layer={l} t={1 - flat} from={from} />)}
          </g>
        </Cam>
      </g>
      {flat > 0 ? <Line pts={[[250, LINE_Y], [W - 250, LINE_Y]]} d={seg(f, 1840, 1866)} sw={5.5} /> : null}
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
