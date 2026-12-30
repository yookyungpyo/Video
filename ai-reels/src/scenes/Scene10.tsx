import React from "react";
import { AICharacter } from "../components/AICharacter";
import { Cut, Panel, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { clamp, inOut, mix, outCubic, rnd, seg, smooth, step, swell } from "../components/motion";
import { BLACK, BLUE, WHITE } from "../config/colors";

/** SCENE 10 · 00:27.2–00:33 · and you? The blue line in the wall of plans becomes a door. It opens: white, the star
 *  waiting, the rabbit jumping through. He lets his plan fall, hesitates — and for the first time takes a step forward.
 *  (On the treadmill he ran and stayed; here one step takes him out.) The last 1.5 s hold the question. */
const S = 2.52, OX = 187, OY = 640;
const DOOR = { x0: 69, x1: 213, y0: 69, y1: 385 }, HINGE = 213, MID = 141;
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
          <Cut panel="10" name="inside" />
          <defs><clipPath id="doorway"><rect x={DOOR.x0} y={DOOR.y0} width={DOOR.x1 - DOOR.x0} height={DOOR.y1 - DOOR.y0} /></clipPath></defs>
          <g clipPath="url(#doorway)">
            <Cut panel="10" name="rays" transform={tf(138, 143, 0, 0.94 + 0.08 * Math.sin(f / 5))} />
            <Cut panel="10" name="squig" transform={`translate(${(1.5 * Math.sin(f / 7)).toFixed(2)} 0)`} />
            {jump > 0 && jump < 1 ? <Cut panel="10" name="rabbit" transform={`translate(${mix(-72, 44, ju).toFixed(2)} ${(mix(110, -6, ju) - 62 * Math.sin(Math.PI * ju)).toFixed(2)}) ${tf(170, 198, mix(-25, 30, ju), 1 + 0.1 * Math.sin(Math.PI * ju), 1 - 0.07 * Math.sin(Math.PI * ju))}`} /> : null}
          </g>
        </Panel>
        <AICharacter x={star[0]} y={star[1] + 7 * Math.sin(f / 6)} size={160} f={f} k={open > 0.15 ? 1 : 0} />
        <Panel x={OX} y={OY} s={S}>
          {/* before there is a door: the wall goes on (lines like the wall's own), then the blue of the closed door */}
          {grow < 1 ? (
            <g>
              <rect x={52} y={32} width={300} height={390} fill={WHITE} />
              <g stroke={BLACK} strokeWidth={2.9} strokeLinecap="round">
                {Array.from({ length: 42 }, (_, i) => { const y = 36 + i * 9.2, a = 52 + 26 * rnd(i, 1), b = 352, m = mix(a, b, 0.35 + 0.3 * rnd(i, 3)); return <path key={i} d={`M${a.toFixed(1)} ${y}L${(m - 5).toFixed(1)} ${(y + 1.4 * (rnd(i, 4) - 0.5)).toFixed(1)}M${(m + 5).toFixed(1)} ${y}L${b.toFixed(1)} ${(y + 1.6 * (rnd(i, 5) - 0.5)).toFixed(1)}`} />; })}
              </g>
            </g>
          ) : null}
          {open < 1 ? <rect x={HINGE - (HINGE - (MID - half)) * (1 - open)} y={DOOR.y0 - 3 * grow} width={Math.max(0.5, (grow < 1 ? 2 * half : HINGE - DOOR.x0) * (1 - open))} height={DOOR.y1 - DOOR.y0 + 3 * grow} fill={BLUE} stroke={BLACK} strokeWidth={grow < 1 ? 0 : 3} /> : null}
          {leaf > 0 ? <Cut panel="10" name="leaf" transform={`translate(${HINGE} 0) scale(${clamp(leaf, 0, 1.06).toFixed(4)} 1) translate(${-HINGE} 0)`} /> : null}
          <Cut panel="10" name="doc" transform={`translate(${(mix(-38, 0, fall) + 9 * Math.sin(fall * 9) * (1 - fall)).toFixed(2)} ${(mix(-92, 0, fall * fall)).toFixed(2)}) ${tf(190, 452, mix(-70, 0, outCubic(fall)) + 10 * Math.sin(fall * 8) * (1 - fall))}`} />
          <g transform={`translate(${(-4 * (1 - stride)).toFixed(2)} ${(6 * (1 - stride) - 2.4 * swell(f, 905, 4)).toFixed(2)}) ${tf(60, 500, 1.6 * waver * Math.sin(f / 2.6))}`}>
            <Cut panel="10" name="man" />
            <Cut panel="10" name="leg" transform={tf(112, 374, 30 * (1 - stride))} />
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
