import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Word } from "../components/Glyphs";
import { Cam, Grow, Line, Mirror, Place, camAt, slideOut } from "../components/Stage";
import { clamp, inOut, mix, outCubic, seg, smooth } from "../components/motion";
import { Anchor, Cursor } from "../components/UI";
import { W } from "../config/tokens";

/** SCENE 01 · 00:00–00:05 · one line is drawn, lifts into the landscape, and the three set out. */
const S = 3.69, OX = 640, OY = -92;            // where panel 01 sits: its y = 25 is the top of the frame, the frame cuts the legs at the thigh
const HORIZON = 150;                           // panel y of the first line
export const STRIDE = 66;                      // frames for two steps

/** a walk seen from the waist up: the body sinks at each footfall and rises over the standing leg, the hips drop to the
 *  free side, the shoulders answer the other way, the head stays level and arrives a beat late */
export const walk = (who: string, f: number, amp: number, lag = 0, k = 1): Pose => {
  const ph = ((f - lag) / STRIDE) * Math.PI * 2, s = Math.sin(ph), bob = Math.cos(2 * ph);
  return {
    [`${who}.root`]: { y: amp * k * 2.6 * bob, x: amp * k * 1.5 * s, r: amp * 0.35 * s },
    [`${who}.pelvis`]: { r: amp * 1.9 * s, x: amp * 1.2 * s },
    [`${who}.torso`]: { r: -amp * 1.5 * s },
    [`${who}.head`]: { r: amp * (1.0 * Math.sin(ph - 0.5) + 0.5 * Math.cos(2 * ph - 0.9)), y: amp * 0.7 * Math.cos(2 * ph - 0.8) },
  };
};

export const S01: React.FC<{ f: number }> = ({ f }) => {
  if (f >= 326) return null;
  const cam = camAt(f, [[0, 960, 540, 1], [120, 960, 540, 1], [300, 1030, 528, 1.07, -0.4]]);   // the camera sets off with them and closes in
  const line = inOut(seg(f, 10, 62));                     // the first line, left to right
  const grow = seg(f, 58, 132);                           // … lifts into hills, bushes and the road
  const lineOff = inOut(seg(f, 70, 128));
  const amp = smooth(seg(f, 84, 150));                    // the walk sets in while the three are drawn
  const drawC = seg(f, 84, 150), drawB = seg(f, 92, 158), drawA = seg(f, 100, 166);
  const pose: Pose = { ...walk("C", f, amp, 9, 0.92), ...walk("B", f, amp, 4, 0.85), ...walk("A", f, amp, 0),
    "B.pony": { r: amp * 7 * Math.sin(((f - 16) / STRIDE) * Math.PI * 4) },
    "A.pack": { y: amp * 1.1 * Math.cos(((f - 8) / STRIDE) * Math.PI * 4), r: amp * 0.8 * Math.sin(((f - 10) / STRIDE) * Math.PI * 2) } };
  const M = solve("p01", pose);
  const track = (f - 150) * 0.085;                        // the camera walks with them: the land drifts by
  const zoom = 1 + 0.03 * (1 - outCubic(seg(f, 60, 300)));
  const rays = smooth(seg(f, 176, 200));
  const typeD = seg(f, 150, 214), typeFill = smooth(seg(f, 204, 232));
  const y0 = OY + HORIZON * S;
  // the line is set the way this team sets every line: with the pointer, anchor point by anchor point
  const head = mix(-20, W + 20, line), leave = smooth(seg(f, 56, 80));
  const tool = smooth(seg(f, 4, 12)) * (1 - smooth(seg(f, 62, 80)));
  return (
    <g transform={slideOut(f, 300, [-1920, 300])}>
      <Cam c={cam}>
      <Line pts={[[-20, y0], [W + 20, y0]]} d={line} erase={lineOff} sw={S * 1.8} />
      {[330, 960, 1590].map((x, i) => <Anchor key={i} x={x} y={y0} k={smooth(seg(head, x, x + 70)) * (1 - smooth(seg(f, 62 + i * 3, 76 + i * 3)))} />)}
      <Cursor x={Math.min(head, 1650) + 70 * leave} y={y0 + 50 * leave} k={tool} />
      <g transform={`translate(${(track * S).toFixed(2)} 0) translate(${W / 2} ${y0}) scale(${zoom}) translate(${-W / 2} ${-y0})`}>
        <Place x={OX} y={OY} s={S}>
          <Grow panel="p01" layer="bg" t={grow} from={HORIZON} />
          <Mirror at={0}><Grow panel="p01" layer="bg" t={grow} from={HORIZON} reverse /></Mirror>
        </Place>
      </g>
      <Place x={OX} y={OY} s={S}>
        <Art panel="p01" layers={["C"]} M={M} d={drawC} spread={0.5} />
        <Art panel="p01" layers={["B"]} M={M} d={drawB} spread={0.5} />
        <Art panel="p01" layers={["A"]} M={M} d={drawA} spread={0.5} />
        <g transform={`translate(0 ${(2.2 * Math.cos((f / STRIDE) * Math.PI * 4)).toFixed(2)})`} opacity={clamp(rays)}><Art panel="p01" layers={["rays"]} d={rays} fill={false} /></g>
      </Place>
      </Cam>
      <Word text="2026" x={150} y={330} size={230} track={-0.01} d={typeD} fill={typeFill} sw={5} />
    </g>
  );
};
