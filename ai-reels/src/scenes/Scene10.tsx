import React from "react";
import { AICharacter } from "../components/AICharacter";
import { Cut, Panel, rowsOf, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { clamp, inOut, mix, outCubic, rnd, seg, smooth, step, swell } from "../components/motion";
import { BLACK, BLUE, WHITE } from "../config/colors";

/** SCENE 10 · 00:27.2–00:33 · and you? The blue line in the wall of plans becomes a door. It opens: white, the star
 *  waiting, the rabbit jumping through. He lets his plan fall, hesitates — and for the first time takes a step forward.
 *  (On the treadmill he ran and stayed; here one step takes him out.) The last 1.5 s hold the question. */
const S = 2.52, OX = 187, OY = 640;
const DOOR = { x0: 69, x1: 213, y0: 69, y1: 385 }, HINGE = 213, MID = 141;
const ROWS = rowsOf("10").filter(([y]) => y > 32 && y < 422);
const sc = (x: number, y: number): [number, number] => [OX + x * S, OY + y * S];

export const Scene10: React.FC<{ f: number }> = ({ f }) => {
  if (f < 816) return null;
  const grow = inOut(seg(f, 816, 832));                     // the line widens into a door
  const open = inOut(seg(f, 840, 864));                     // it swings open …
  const leaf = step(f, 858, 2.6, 0.6);                      // … and stands open on the right
  const jump = seg(f, 866, 898), ju = 1 - (1 - jump) * (1 - jump);
  const fall = seg(f, 846, 872);
  const waver = smooth(seg(f, 876, 884)) * (1 - smooth(seg(f, 898, 904)));
  const stride = step(f, 905, 3.4, 0.7);
  const cam = 1 + 0.07 * smooth(seg(f, 862, 946));
  const c = sc(MID, 230);
  const half = mix(1.4, (DOOR.x1 - DOOR.x0) / 2, grow);
  const star = sc(138, 143);
  return (
    <g>
      <g transform={tf(c[0], c[1], 0, cam)}>
        <Panel x={OX} y={OY} s={S}>
          <Cut panel="10" name="wall" />
          <defs><clipPath id="doorway"><rect x={DOOR.x0} y={DOOR.y0} width={DOOR.x1 - DOOR.x0} height={DOOR.y1 - DOOR.y0} /></clipPath></defs>
          <g clipPath="url(#doorway)">
            <Cut panel="10" name="rays" transform={tf(138, 143, 0, 0.94 + 0.08 * Math.sin(f / 5))} />
            <Cut panel="10" name="squig" transform={`translate(${(1.5 * Math.sin(f / 7)).toFixed(2)} 0)`} />
            {jump > 0 && jump < 1 ? <Cut panel="10" name="rabbit" transform={`translate(${mix(-72, 44, ju).toFixed(2)} ${(mix(110, -6, ju) - 62 * Math.sin(Math.PI * ju)).toFixed(2)}) ${tf(170, 198, mix(-25, 30, ju), 1 + 0.1 * Math.sin(Math.PI * ju), 1 - 0.07 * Math.sin(Math.PI * ju))}`} /> : null}
          </g>
        </Panel>
        <AICharacter x={star[0]} y={star[1] + 7 * Math.sin(f / 6)} size={160} f={f} k={open > 0.15 ? 1 : 0} sparks={0} />
        <Panel x={OX} y={OY} s={S}>
          {/* before there is a door the wall simply goes on: the wall's own lines (a strip of it, repeated), then the blue of the closed door */}
          {grow < 1 ? (
            <g>
              <rect x={45} y={30} width={320} height={394} fill={WHITE} />
              <g stroke={BLACK} strokeLinecap="round">
                {ROWS.map(([y, w], i) => {
                  // every line of the wall carries on, with the breaks and the slight waver the drawn ones have
                  const a = 44, b = 366, g1 = mix(a, b, 0.18 + 0.5 * rnd(i, 3)), g2 = mix(a, b, 0.55 + 0.4 * rnd(i, 7));
                  const dy = (k: number) => (0.7 * (rnd(i, k) - 0.5)).toFixed(2);
                  return <path key={i} strokeWidth={w} fill="none" d={`M${a} ${y}L${(g1 - 3).toFixed(1)} ${(y + +dy(1)).toFixed(2)}M${(g1 + 4 + 5 * rnd(i, 5)).toFixed(1)} ${(y + +dy(2)).toFixed(2)}L${(g2 - 2).toFixed(1)} ${(y + +dy(4)).toFixed(2)}${rnd(i, 9) > 0.45 ? `M${(g2 + 5).toFixed(1)} ${y}L${b} ${y}` : `L${b} ${y}`}`} />;
                })}
              </g>
            </g>
          ) : null}
          {open < 1 ? <rect x={HINGE - (HINGE - (MID - half)) * (1 - open)} y={DOOR.y0 - 3 * grow} width={Math.max(0.5, (grow < 1 ? 2 * half : HINGE - DOOR.x0) * (1 - open))} height={DOOR.y1 - DOOR.y0 + 3 * grow} fill={BLUE} stroke={BLACK} strokeWidth={grow < 1 ? 0 : 3} /> : null}
          {leaf > 0 ? <Cut panel="10" name="leaf" transform={`translate(${HINGE} 0) scale(${clamp(leaf, 0, 1.06).toFixed(4)} 1) translate(${-HINGE} 0)`} /> : null}
          <Cut panel="10" name="doc" transform={`translate(${(mix(-30, 0, fall) + 8 * Math.sin(fall * 9) * (1 - fall)).toFixed(2)} ${(mix(-100, 0, fall * fall)).toFixed(2)}) ${tf(190, 452, mix(-40, 0, outCubic(fall)) + 9 * Math.sin(fall * 8) * (1 - fall))}`} />
          <g transform={`translate(${(-5 * (1 - stride)).toFixed(2)} ${(9 * (1 - stride) - 3 * swell(f, 905, 4)).toFixed(2)}) ${tf(60, 500, 1.4 * waver * Math.sin(f / 2.6) - 2 * (1 - stride), 1 + 0.03 * (1 - stride))}`}>
            <Cut panel="10" name="man" />
          </g>
          <Cut panel="10" name="tick" transform={tf(108, 460, 0, step(f, 912, 1.5, 0.45))} />
        </Panel>
      </g>
      <KineticText f={f} out={888} outDur={4} lines={[
        { at: 819, words: [{ t: "AI가", size: 80, fx: "calm" }, { t: "못하는", size: 80, fx: "calm", d: 3 }, { t: "일은", size: 80, fx: "calm", d: 6 }] },
        { at: 833, words: [{ t: "점점", size: 80, fx: "calm" }, { t: "줄어드는데,", size: 80, fx: "calm", d: 3 }] },
      ]} />
      <KineticText f={f} out={2000} lines={[
        { at: 895, words: [{ t: "당신이", size: 100, blue: true, fx: "punch" }, { t: "못하는", size: 92, d: 5 }, { t: "일도", size: 92, d: 7 }] },
        { at: 909, words: [{ t: "줄어들고", size: 92 }, { t: "있는가?", size: 92 }] },
      ]} />
    </g>
  );
};
