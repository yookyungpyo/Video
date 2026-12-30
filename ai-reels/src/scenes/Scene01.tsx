import React from "react";
import { AICharacter } from "../components/AICharacter";
import { Cut, Panel, boxOf, tf } from "../components/Cut";
import { KineticText } from "../components/KineticText";
import { BLUE } from "../config/colors";
import { inCubic, inOut, outCubic, seg, step, swell } from "../components/motion";
import { K } from "../config/timeline";

/** SCENE 01 · 00:00–00:02.4 · what the AI can do keeps growing. The star bursts open on the very first frame; a brush,
 *  a plan, a clapperboard and a phone are shot out of it and circle it; the planner's eyes cannot keep up. */
export const STAR: [number, number] = [540, 940];
export const STAR_SIZE = 350;
const RX = 392, RY = 190;
const THINGS: [string, number, number][] = [["brush", 212, 0.6], ["doc", -32, 0.62], ["clapper", 152, 0.66], ["phone", 28, 0.66]];   // layer, angle, size
export const zoom01 = (f: number) => 1 + 0.9 * inCubic(seg(f, 60, 72));

export const Scene01: React.FC<{ f: number }> = ({ f }) => {
  if (f >= 72) return null;
  const pop = f < 4 ? 0.7 + 0.55 * outCubic(f / 4) : 1 + 0.25 * Math.exp(-(f - 4) / 2.6) * Math.cos((f - 4) * 0.95);
  const orbit = 42 * inOut(seg(f, 34, 62)) + 0.12 * f;
  const z = zoom01(f);
  const eye = seg(f, 28, 36);
  const px = eye * 3.4 * Math.cos(f / 3.4), py = -2.5 * (1 - eye) + eye * 2.4 * Math.sin(f / 3.4);
  return (
    <g>
      <g transform={`translate(${STAR[0]} ${STAR[1]}) scale(${z.toFixed(4)}) translate(${-STAR[0]} ${-STAR[1]})`}>
        <Panel x={0} y={255} s={K}>
          <Cut panel="01" name="body" transform={`translate(0 ${(0.9 * Math.sin(f * 1.5)).toFixed(2)})`} />
          <g transform={tf(142, 410, 1.2 * Math.sin(f / 4), 1, 1, 0, -1.5 * swell(f, 1, 3))}>
            <Cut panel="01" name="head" />
            <Cut panel="01" name="pupilL" transform={`translate(${px.toFixed(2)} ${py.toFixed(2)})`} />
            <Cut panel="01" name="pupilR" transform={`translate(${(px * 0.8).toFixed(2)} ${(py * 0.8).toFixed(2)})`} />
          </g>
          <Cut panel="01" name="ticks" transform={tf(142, 370, 0, 1 + 0.06 * Math.sin(f * 1.1))} />
        </Panel>
        {THINGS.map(([name, a0, size], i) => {
          const at = 8 + i * 5, out = step(f, at, 2.2, 0.5) * (1 - inCubic(seg(f, 58 + i, 64 + i)));   // shot out … and, as the camera goes in, drawn back into the star
          if (out <= 0) return null;
          const a = ((a0 + orbit) * Math.PI) / 180, B = boxOf("01", name);
          const x = STAR[0] + RX * Math.cos(a) * out, y = STAR[1] + RY * Math.sin(a) * out;
          const spin = -160 * (1 - outCubic(seg(f, at, at + 9))) + 5 * Math.sin(f / 5 + i);
          // the blue trail: a stretch of the orbit behind the thing, as long as it is fast
          const speed = Math.max(0, 1 - seg(f, at + 2, at + 12)) * 0.9 + 0.55 * Math.sin(Math.PI * seg(f, 34, 62)) + 0.12;
          const pts = Array.from({ length: 9 }, (_, k) => { const b = a - (k / 8) * speed * 0.62; return `${(STAR[0] + RX * Math.cos(b) * out * (1.13)).toFixed(1)} ${(STAR[1] + RY * Math.sin(b) * out * 1.13).toFixed(1)}`; });
          return (
            <g key={name}>
              <path d={`M${pts.join("L")}`} fill="none" stroke={BLUE} strokeWidth={15} strokeLinecap="round" />
              <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${spin.toFixed(1)}) scale(${(size * K * (0.4 + 0.6 * out)).toFixed(3)}) translate(${-B.cx} ${-B.cy})`}><Cut panel="01" name={name} /></g>
            </g>
          );
        })}
        <AICharacter x={STAR[0]} y={STAR[1] + 5 * Math.sin(f / 5)} size={STAR_SIZE} f={f} k={pop} sparks={seg(f, 3, 8)} />
      </g>
      <KineticText f={f} out={62} outDur={4} lines={[
        { at: 2, words: [{ t: "AI가", size: 84 }, { t: "못하는", size: 84 }, { t: "일이", size: 84 }] },
        { at: 16, words: [{ t: "점점", size: 100, blue: true, fx: "grow" }, { t: "없어진다.", size: 100, blue: true, fx: "punch", d: 14 }] },
      ]} />
    </g>
  );
};
