import React from "react";
import { Cut, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { In, PLACE, at, zoom } from "../components/Stage";
import { BLACK, BLUE } from "../config/colors";
import { inCubic, mix, outCubic, rnd, seg, step } from "../config/motion";

/** SCENE 02 · 60–105 · before even starting. A blank sheet on the desk; he does not touch it. His eyes go left and
 *  right, and over his head a blue line starts to knot itself up: thinking. */
const P = PLACE.desk;
export const HEAD = at(P, 150, 96);
/** the tangle: one seeded line that keeps turning back on itself */
const TANGLE = (() => { let a = 0.6, x = 0, y = 0; const pts: number[][] = [[0, 0]]; for (let i = 0; i < 70; i++) { a += 0.9 + 1.5 * rnd(i, 5); const r = 34 + 46 * rnd(i, 6); x = 150 * Math.sin(i * 0.37) * 0.8 + r * Math.cos(a); y = -70 - 60 * Math.abs(Math.sin(i * 0.21)) + r * Math.sin(a); pts.push([x, y]); } let d = `M0 0`; for (let i = 1; i < pts.length - 1; i++) d += `Q${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1)} ${((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1)}`; return d; })();

export const Scene02: React.FC<{ f: number }> = ({ f }) => {
  if (f < 60 || f >= 105) return null;
  const k = mix(1.3, 1, outCubic(seg(f, 60, 72)));
  const look = 2.6 * Math.tanh(3 * Math.sin((f - 62) / 2.7));
  const think = seg(f, 72, 97), grow = inCubic(seg(f, 97, 105)), up = 1500 * inCubic(seg(f, 98, 105));
  return (
    <g>
      <g transform={zoom(540, 1250, k)}>
        <g transform={`translate(0 ${up.toFixed(1)})`}>
        <In p={P}>
          <Cut panel="02" name="man" />
          <rect x={-70} y={364.1} width={71.5} height={4.3} fill={BLACK} /><rect x={287.5} y={358.3} width={70} height={5} fill={BLACK} />
          <Cut panel="02" name="eyeL" transform={`translate(${look.toFixed(2)} 0)`} />
          <Cut panel="02" name="eyeR" transform={`translate(${(look * 0.8).toFixed(2)} 0)`} />
          <Cut panel="02" name="paper" />
          <Cut panel="02" name="ticks" transform={tf(226, 84, 0, step(f, 72, 1.8, 0.5))} />
        </In>
        </g>
        {think > 0 ? <path d={TANGLE} transform={`translate(${HEAD[0]} ${HEAD[1] + 10 + up * 0.25}) scale(${(1 + 1.6 * grow).toFixed(3)})`} fill="none" stroke={BLUE} strokeWidth={10 / (1 + 1.6 * grow)} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${think} 2`} /> : null}
      </g>
      <KineticText f={f} out={97} outDur={4} lines={[
        { at: 63, words: [{ t: "시작도", size: 104, fx: "punch" }] },
        { at: 77, words: [{ t: "하기", size: 118, fx: "slide" }, { t: "전에", size: 118, blue: true, fx: "slide", d: 2 }] },
      ]} />
    </g>
  );
};
