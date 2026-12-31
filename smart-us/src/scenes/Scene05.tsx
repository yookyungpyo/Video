import React from "react";
import { Cut, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { In, PLACE, zoom } from "../components/Stage";
import { ThoughtBubble } from "../components/ThoughtBubble";
import { BLUE } from "../config/colors";
import { inCubic, land, outCubic, ring, seg, step, swell } from "../config/motion";
import { T } from "../config/timing";

/** SCENE 05 · 225–285 · he knows why it will fail. The storyboard's own picture: the bubble sits on his head. In it
 *  the plane comes straight down into a blue puddle — the splash jumps up, hangs for a moment, settles. Below it his
 *  face: certain. A small push on the whole picture when he says so. */
const P = PLACE.fail, TOP = P.oy + 61 * P.s, PUSH = 0.03;
/** his right lens on screen at the end of the scene: where the next scene opens from */
export const RING5: [number, number, number] = [(P.ox + 194.5 * P.s) * (1 + PUSH), TOP + (P.oy + 330 * P.s - TOP) * (1 + PUSH), 41 * P.s * (1 + PUSH)];

export const Scene05: React.FC<{ f: number }> = ({ f }) => {
  if (f < 225 || f >= 290) return null;
  const fall = inCubic(seg(f, 230, T.splash)), t = f - T.splash;
  const sy = t < 0 ? 0 : t < 4 ? 0.15 + 0.97 * outCubic(t / 4) : t < 10 ? 1.12 : 1.12 - 0.12 * outCubic((t - 10) / 8);   // up, hang, settle
  const near = land(seg(f, T.awake, T.awake + 10), 0.06);
  return (
    <g>
      <g transform={zoom(0, TOP, 1 + PUSH * near)}>
        <In p={P}>
          <ThoughtBubble kind="fail" k={0.9 + 0.1 * step(f, 224, 2, 0.6)}>
            <g transform={tf(150, 251, 0, 0.8)}>
              {t < 0 ? <ellipse cx={150} cy={206} rx={100 * outCubic(seg(f, 227, 237))} ry={9} fill={BLUE} /> : null}
              <Cut panel="05" name="plane" transform={`translate(${(t > 0 ? 1.5 * ring(f, T.splash, 6, 5) : 0).toFixed(2)} ${(-(1 - fall) * 260).toFixed(2)})`} />
              {t >= 0 ? <Cut panel="05" name="splash" transform={tf(150, 208, 0, 1, sy)} /> : null}
              {[0, 1].map((i) => { const u = seg(f, T.splash + 2 + i * 6, T.splash + 20 + i * 6); return u > 0 && u < 1 ? <ellipse key={i} cx={150} cy={206} rx={70 + 90 * u} ry={8 + 14 * u} fill="none" stroke={BLUE} strokeWidth={3.4 * (1 - u)} /> : null; })}
            </g>
          </ThoughtBubble>
          <g transform={tf(140, 492, 0, 1, 1 + 0.012 * swell(f, T.awake, 3))}><Cut panel="05" name="man" /></g>
          <Cut panel="05" name="ticks" transform={tf(262, 402, 0, step(f, T.awake + 6, 1.8, 0.5))} />
        </In>
      </g>
      <KineticText f={f} out={277} outDur={4} lines={[
        { at: 228, words: [{ t: "왜", size: 88 }, { t: "실패", size: 122, blue: true, fx: "fall", d: 3 }, { t: "할지도", size: 88, join: true, d: 10 }] },
        { at: T.awake + 3, words: [{ t: "안다.", size: 150, fx: "punch" }] },
      ]} />
    </g>
  );
};
