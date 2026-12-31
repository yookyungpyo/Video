import React from "react";
import { Cut, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { PaperPlane } from "../components/PaperPlane";
import { In, PLACE, at, zoom } from "../components/Stage";
import { INSIDE, ThoughtBubble } from "../components/ThoughtBubble";
import { BLACK, BLUE, PAPER } from "../config/colors";
import { inCubic, land, mix, outCubic, ring, rnd, seg, step } from "../config/motion";
import { T } from "../config/timing";

/** SCENE 05 · 225–285 · he knows why it will fail. The plane comes straight down into a blue puddle: a splash that
 *  hangs in the air for a moment before it falls. Then the bubble is gone, and there is only his face: certain. */
const P = PLACE.think, POOL = 200;
export const RING5 = at(P, 222, 322);                        // his right lens: where the next scene opens from

export const Scene05: React.FC<{ f: number }> = ({ f }) => {
  if (f < 225 || f >= 290) return null;
  const fall = inCubic(seg(f, 230, T.splash)), t = f - T.splash;
  const hang = t < 5 ? t : t < 11 ? 5 + (t - 5) * 0.3 : 6.8 + (t - 11);     // the drops stand still at the top for a moment
  const gone = inCubic(seg(f, T.awake - 2, T.awake + 5)), near = land(seg(f, T.awake, T.awake + 12), 0.05);
  return (
    <g>
      <g transform={zoom(...at(P, 145, 345), 1 + 0.36 * near, 0, -250 * near)}>
        <In p={P}>
          <g transform={tf(140, 492, 0.6 * Math.sin(f / 8))}>
            <Cut panel="05" name="man" />
            {/* the top of his head (the storyboard hides it behind the bubble): a clean arc over the shared line */}
            <path d="M43 246V241A125 125 0 0 1 217 241V246Z" fill={PAPER} />
            <path d="M43 241.5A125 125 0 0 1 217 241.5" fill="none" stroke={BLACK} strokeWidth={6.4} strokeLinecap="round" />
          </g>
          <Cut panel="05" name="ticks" transform={tf(262, 402, 0, step(f, T.awake + 8, 1.8, 0.5))} />
          <ThoughtBubble k={1 - gone} dy={-30}>
            <ellipse cx={INSIDE.cx} cy={POOL} rx={96 * outCubic(seg(f, 228, 238))} ry={13} fill={BLUE} />
            {[0, 1, 2].map((i) => { const u = seg(f, T.splash + i * 5, T.splash + 22 + i * 5); return u > 0 && u < 1 ? <ellipse key={i} cx={INSIDE.cx} cy={POOL} rx={60 + 110 * u} ry={8 + 18 * u} fill="none" stroke={BLUE} strokeWidth={4 * (1 - u)} /> : null; })}
            <PaperPlane kind="idea" x={INSIDE.cx + 4} y={mix(-60, POOL - 52, fall) + (t > 0 ? 3 * ring(f, T.splash, 6, 5) : 0)} size={112} rot={112 + (t > 0 ? 5 * ring(f, T.splash, 7, 6) : 0)} />
            <ellipse cx={INSIDE.cx} cy={POOL + 3} rx={96} ry={10} fill={BLUE} opacity={t > 0 ? 1 : 0} />
            {t > 0 ? Array.from({ length: 14 }, (_, i) => { const a = -Math.PI / 2 + (rnd(i, 1) - 0.5) * 2.1, v = 5.2 + 3.6 * rnd(i, 2), x = INSIDE.cx + Math.cos(a) * v * hang * 2.1, y = POOL + Math.sin(a) * v * hang * 2.4 + 0.42 * hang * hang; return y > POOL + 4 ? null : <ellipse key={i} cx={x} cy={y} rx={3.4 + 3 * rnd(i, 3)} ry={5 + 4 * rnd(i, 4)} fill={BLUE} transform={`rotate(${((Math.atan2(Math.sin(a) * v * 2.4 + 0.84 * hang, Math.cos(a) * v * 2.1) * 180) / Math.PI + 90).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})`} />; }) : null}
          </ThoughtBubble>
        </In>
      </g>
      <KineticText f={f} out={277} outDur={4} lines={[
        { at: 228, words: [{ t: "왜", size: 88 }, { t: "실패", size: 130, blue: true, fx: "fall", d: 3 }, { t: "할지도", size: 88, join: true, d: 10 }] },
        { at: T.awake + 3, words: [{ t: "안다.", size: 160, fx: "punch" }] },
      ]} />
    </g>
  );
};
