import React from "react";
import { Cut, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { PaperPlane } from "../components/PaperPlane";
import { In, PLACE } from "../components/Stage";
import { BLUE } from "../config/colors";
import { inCubic, inOut, seg, step } from "../config/motion";

/** SCENE 07 · 375–435 · but it is strange. The plane the other one threw simply flies: one wide, easy loop across the
 *  whole sky. Everything that was fast is slow now. Our man's head goes after it, mouth open. */
const P = PLACE.sky;
const CTRL: [number, number][] = [[226, 300], [150, 262], [60, 205], [22, 130], [70, 78], [160, 92], [248, 140], [262, 200], [205, 246], [120, 232], [78, 178], [112, 112], [190, 62], [266, 26], [330, -10]];
/** the flight path: a smooth line through the control points */
export const PATH = (() => { const out: [number, number][] = []; for (let i = 0; i < CTRL.length - 1; i++) { const p0 = CTRL[Math.max(0, i - 1)], p1 = CTRL[i], p2 = CTRL[i + 1], p3 = CTRL[Math.min(CTRL.length - 1, i + 2)]; for (let k = 0; k < 14; k++) { const t = k / 14, t2 = t * t, t3 = t2 * t; out.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3), 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } } return out; })();

export const Scene07: React.FC<{ f: number }> = ({ f }) => {
  if (f < 375 || f >= 437) return null;
  const u = 0.04 + 0.9 * inOut(seg(f, 372, 432)), n = Math.min(PATH.length - 2, Math.floor(u * (PATH.length - 1)));
  const [x, y] = PATH[n], [nx, ny] = PATH[n + 1], ang = (Math.atan2(ny - y, nx - x) * 180) / Math.PI;
  const whip = inCubic(seg(f, 428, 437)) * 2300;             // the camera lets go of the sky and drops
  const gape = step(f, 382, 4, 0.7);
  return (
    <g>
    <g transform={`translate(0 ${(-whip).toFixed(1)})`}>
      <In p={P}>
        <g transform={tf(250, 480, 1.2 * Math.sin(f / 5), 1, 1 + 0.012 * Math.sin(f / 3))}><Cut panel="07" name="second" /></g>
        <g transform={tf(70, 485, 5 * (1 - gape) - 5 * seg(f, 392, 430), 1, 1, 0, 3 * (1 - gape))}><Cut panel="07" name="man" /></g>
        <Cut panel="07" name="ticksA" transform={tf(48, 256, 0, step(f, 384, 1.8, 0.5))} />
        <Cut panel="07" name="ticksB" transform={tf(128, 346, 0, step(f, 386, 1.8, 0.5))} />
        <path d={`M${PATH.slice(0, n + 1).map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}`} fill="none" stroke={BLUE} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M${PATH.slice(Math.max(0, n - 60), n + 1).map((q) => `${(q[0] + 5).toFixed(1)} ${(q[1] + 4).toFixed(1)}`).join("L")}`} fill="none" stroke={BLUE} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
        <PaperPlane x={x} y={y} size={86} rot={ang + 22} roll={0.8 + 0.2 * Math.cos(f / 6)} />
      </In>
    </g>
      <KineticText f={f} out={424} outDur={4} lines={[
        { at: 380, words: [{ t: "근데", size: 108, fx: "pop" }] },
        { at: 398, words: [{ t: "참", size: 118, fx: "calm" }, { t: "이상", size: 118, blue: true, fx: "calm", d: 5 }, { t: "하다.", size: 118, join: true, fx: "calm", d: 9 }] },
      ]} />
    </g>
  );
};
