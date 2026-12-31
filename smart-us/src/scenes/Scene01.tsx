import React from "react";
import { Cut, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { In, PLACE, at, zoom } from "../components/Stage";
import { BLACK } from "../config/colors";
import { inExpo, land, mix, outCubic, seg, step, swell } from "../config/motion";

/** SCENE 01 · 0–60 · we are so clever. One black line, two circles: his glasses. The picture opens out from them —
 *  he pushes them up with one finger, a brow goes up, a blue glint. Then the camera dives into the right lens. */
const P = PLACE.close;
export const LENS = { l: [...at(P, 127, 187), 46 * P.s] as [number, number, number], r: [...at(P, 227, 164), 39 * P.s] as [number, number, number] };

export const Scene01: React.FC<{ f: number }> = ({ f }) => {
  if (f >= 60) return null;
  const open = outCubic(seg(f, 5, 17));                      // the picture opens out of the glasses
  const mid: [number, number] = [(LENS.l[0] + LENS.r[0]) / 2, (LENS.l[1] + LENS.r[1]) / 2];
  const k = mix(1.55, 1, land(seg(f, 4, 18), 0.03)) * (1 + 11 * inExpo(seg(f, 50, 60)));
  const c = f < 46 ? mid : [LENS.r[0], LENS.r[1]];
  const push = swell(f, 24, 3) * (f < 40 ? 1 : 0), nod = 1.6 * Math.sin(f / 9);
  const ring = (L: number[], d: number, key: string) => d <= 0 ? null : <circle key={key} cx={L[0]} cy={L[1]} r={L[2]} fill="none" stroke={BLACK} strokeWidth={7 * P.s} strokeLinecap="round" pathLength={1} strokeDasharray={`${d} 2`} transform={`rotate(-100 ${L[0]} ${L[1]})`} />;
  return (
    <g>
      <g transform={zoom(c[0], c[1], k)}>
        <defs><clipPath id="open01"><circle cx={mid[0]} cy={mid[1]} r={open * 1900} /></clipPath></defs>
        <g clipPath={open < 1 ? "url(#open01)" : undefined}>
          <In p={P}>
            <g transform={tf(145, 492, 0, 1 + 0.012 * push, 1 + 0.012 * push, 0, -5 * push + 0.5 * nod)}>
              <Cut panel="01" name="man" />
              <Cut panel="01" name="spark" transform={`translate(-12 0) ${tf(252, 92, 40 * (1 - step(f, 30, 3, 0.5)) + 6 * Math.sin(f / 4), step(f, 30, 2, 0.45) * (1 + 0.2 * swell(f, 31, 2)))}`} />
            </g>
            <Cut panel="01" name="ticks" transform={tf(70, 60, 0, step(f, 15, 1.8, 0.5))} />
          </In>
        </g>
        {f < 14 ? [ring(LENS.l, seg(f, -1, 4.5), "l"), ring(LENS.r, seg(f, 2.5, 7.5), "r")] : null}
      </g>
      <KineticText f={f} out={48} outDur={4} lines={[
        { at: 7, words: [{ t: "우리는", size: 88, fx: "slide" }] },
        { at: 17, words: [{ t: "참", size: 150, fx: "punch" }, { t: "똑똑", size: 150, blue: true, fx: "punch", d: 2 }, { t: "하다.", size: 150, join: true, fx: "punch", d: 4 }] },
      ]} />
    </g>
  );
};
