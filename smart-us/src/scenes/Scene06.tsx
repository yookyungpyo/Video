import React from "react";
import { Cut, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { PaperPlane } from "../components/PaperPlane";
import { In, PLACE, at } from "../components/Stage";
import { BLACK, BLUE } from "../config/colors";
import { inCubic, mix, outCubic, seg, step, swell } from "../config/motion";
import { T } from "../config/timing";

/** SCENE 06 · 285–375 · he even knows better than someone who has done it. Next to him: a second person, a finished
 *  paper plane in his hands. Our man explains — wind, wall, crash, one sign after the other from his fingertip, bigger
 *  and bigger gestures. The other one looks, lifts his plane, and throws it: straight at the camera. */
const P = PLACE.two, TIP: [number, number] = [190, 196];
const SIGNS = [300, 315, 330];

export const Scene06: React.FC<{ f: number }> = ({ f }) => {
  if (f < 277 || f >= 375) return null;
  const talk = mix(0.5, 1.5, seg(f, 292, 350)) * (1 - seg(f, 352, 360));
  const lift = step(f, 344, 3, 0.6), thrown = f >= T.launch;
  return (
    <g>
      <In p={P}>
        <g transform={tf(230, 495, 0, 1, 1 + 0.012 * lift + 0.03 * swell(f, T.launch - 1, 2))}><Cut panel="06" name="second" />{thrown ? <path d="M186 249L282 216L262 247L246 254L232 270L224 288L214 266L203 260Z" fill={BLACK} stroke={BLACK} strokeWidth={3} strokeLinejoin="round" /> : null}</g>
        <g transform={tf(80, 480, talk * 2.4 * Math.sin(f / 2.7), 1 + 0.012 * talk * Math.sin(f / 1.9), 1 - 0.012 * talk * Math.sin(f / 1.9), 0, -2 * talk * Math.abs(Math.sin(f / 2.7)))}><Cut panel="06" name="man" /></g>
        <Cut panel="06" name="ticks" transform={tf(136, 100, 0, step(f, 294, 1.8, 0.5) * (1 + 0.12 * Math.sin(f / 2)))} />
        {SIGNS.map((s0, i) => {
          const t = f - s0; if (t < 0 || t > 17) return null;
          const k = step(f, s0, 1.6, 0.5) * (t > 12 ? 1 - (t - 12) / 5 : 1), x = TIP[0] - 22 - t * 0.5, y = TIP[1] - 30 - t * 2.6;
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)}) rotate(${(-8 + t).toFixed(1)})`} fill="none" strokeLinecap="round" strokeLinejoin="round">
              {i === 0 ? <path d="M-16 4C-10 -14 14 -14 14 0C14 10 -2 10 -2 2M-18 12C-6 18 10 18 20 10" stroke={BLUE} strokeWidth={4} /> : null}
              {i === 1 ? <g fill={BLACK}><rect x={-17} y={-13} width={15} height={7} /><rect x={1} y={-13} width={15} height={7} /><rect x={-9} y={-4} width={15} height={7} /><rect x={9} y={-4} width={9} height={7} /><rect x={-17} y={5} width={15} height={7} /><rect x={1} y={5} width={15} height={7} /></g> : null}
              {i === 2 ? <g><path d="M0 -16C8 -4 10 2 10 6A10 10 0 0 1 -10 6C-10 2 -8 -4 0 -16Z" fill={BLUE} /><path d="M-18 18H18" stroke={BLUE} strokeWidth={4} /></g> : null}
            </g>
          );
        })}
      </In>
      <KineticText f={f} out={T.launch + 2} outDur={4} lines={[
        { at: 291, words: [{ t: "심지어", size: 76 }] },
        { at: 304, words: [{ t: "해본", size: 96, fx: "slide" }, { t: "사람보다", size: 96, fx: "slide", d: 2 }] },
        { at: 326, words: [{ t: "더", size: 180, blue: true, fx: "snap" }, { t: "잘", size: 140, fx: "punch", d: 5 }, { t: "안다.", size: 140, fx: "punch", d: 7 }] },
      ]} />
    </g>
  );
};

/** the plane he throws: at the camera, until it covers everything (drawn over the whole frame, above the scene) */
export const Scene06Plane: React.FC<{ f: number }> = ({ f }) => {
  if (f < T.launch || f >= 375) return null;
  const u = inCubic(seg(f, T.launch, 375)), from = at(P, 236, 236);
  return <PaperPlane x={mix(from[0], 560, u)} y={mix(from[1], 1050, u) - 240 * Math.sin(Math.PI * outCubic(u)) * (1 - u)} size={mix(150, 9000, u)} rot={mix(-10, 24, u)} />;
};
