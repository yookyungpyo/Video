import React from "react";
import { AICharacter } from "../components/AICharacter";
import { Cut, Panel, boxOf, tf } from "../components/Cut";
import { Document } from "../components/Document";
import { KineticText } from "../components/KineticText";
import { clamp, mix, seg, smooth, step, swell } from "../components/motion";
import { K } from "../config/timeline";
import { PaperWipe } from "../transitions/PaperWipe";
import { WhipPan } from "../transitions/WhipPan";

/** SCENE 04 · 00:06.6–00:11.6 · the trap of productivity. He types, the star helps, and plans pile up: one, three, ten,
 *  thirty — faster and faster, until the camera has to climb after the pile. Every sheet carries the same blue pie chart. */
const OY = 117, BASE = 462 * K + OY, TB = boxOf("04", "tile"), TH = TB.h * K * 0.95, PILE_X = TB.cx * K;
/** height of the pile in tiles: slow at first, then it runs away */
const KEYS: [number, number][] = [[206, 0], [228, 1], [250, 2], [270, 3.2], [288, 4.4], [304, 5.4], [320, 7.2], [338, 10.5], [352, 14]];
const pile = (f: number) => { let i = 0; while (i < KEYS.length - 2 && f > KEYS[i + 1][0]) i++; const [a, b] = [KEYS[i], KEYS[i + 1]]; return mix(a[1], b[1], clamp((f - a[0]) / (b[0] - a[0]))); };
/** when each sheet leaves the star: the gaps shrink */
const SHOTS = (() => { const out: number[] = []; let t = 208, gap = 20; while (t < 340) { out.push(Math.round(t)); t += gap; gap = Math.max(3, gap * 0.86); } return out; })();
const TOP_AT = 4.45;                                        // the camera starts to climb when the pile is this high

export const Scene04: React.FC<{ f: number }> = ({ f }) => {
  if (f < 194 || f >= 352) return null;
  const h = pile(f), cam = Math.max(0, h - TOP_AT) * TH;
  const top = BASE - h * TH + cam;
  const star: [number, number] = [575, 1085 + cam];
  const happy = smooth(seg(f, 230, 300));
  const n = Math.ceil(h) + 1;
  return (
    <g>
      <WhipPan f={f} at={194} dur={7} role="in" id="whip04">
        <g transform={`translate(0 ${cam.toFixed(1)})`}>
          <defs><clipPath id="pileClip"><rect x={PILE_X - 300} y={BASE - h * TH - 4} width={600} height={h * TH + 60} /></clipPath></defs>
          <g clipPath="url(#pileClip)">
            {Array.from({ length: n }, (_, i) => {
              const y = BASE - (i + 1) * TH;
              if (y + cam > 1960 || y + cam < 300) return null;
              return <g key={i} transform={`translate(${(i % 2 ? 6 : -4)} ${(y - TB.y0 * K).toFixed(1)}) scale(${K})`}><Cut panel="04" name="tile" /></g>;
            })}
          </g>
          <Panel x={0} y={OY} s={K}>
            <Cut panel="04" name="body" />
            <g transform={tf(64, 360, 1.6 * Math.sin(f / 3.3) - 2 * happy)}><Cut panel="04" name="head" /></g>
            <Cut panel="04" name="laptop" />
            <Cut panel="04" name="hands" transform={`translate(${(0.8 * Math.sin(f * 1.3)).toFixed(2)} ${(f % 4 < 2 ? -1.4 : 1.2).toFixed(2)})`} />
            <Cut panel="04" name="ticks" transform={tf(130, 258, 0, 0.9 + 0.15 * Math.abs(Math.sin(f / 2.5)))} />
          </Panel>
        </g>
        <Document x={PILE_X - 6} y={top - 34} size={318} rot={-7 + 2 * swell(h % 1 * 9, 0, 2)} sy={1 - 0.1 * Math.exp(-(h % 1) * 5)} />
        {SHOTS.map((t0, i) => {
          const dur = Math.max(7, 13 - i * 0.4), u = (f - t0) / dur;
          if (u <= 0 || u >= 1) return null;
          const x = mix(star[0] + 40, PILE_X, u), y = mix(star[1] - 60, top - 40, u) - 330 * Math.sin(Math.PI * u) * (0.6 + 0.4 * ((i * 7) % 5) / 4);
          return <Document key={i} x={x} y={y} size={mix(130, 300, u)} rot={-50 + 44 * u + 12 * Math.sin(i)} />;
        })}
        <AICharacter x={star[0]} y={star[1] + 8 * Math.sin(f / 6)} size={250} f={f} k={step(f, 203, 2, 0.5) * (1 + 0.12 * SHOTS.reduce((m, t0) => Math.max(m, swell(f, t0, 2)), 0))} />
      </WhipPan>
        <KineticText f={f} out={248} outDur={4} lines={[{ at: 201, words: [{ t: "나도", size: 80 }, { t: "매일", size: 80 }, { t: "AI", size: 80, blue: true }, { t: "를", size: 80, join: true }, { t: "쓴다.", size: 80 }] }]} />
        <KineticText f={f} out={296} outDur={4} lines={[{ at: 252, words: [{ t: "기획서도", size: 78 }, { t: "더 빨리", size: 94, blue: true, fx: "slide", d: 4 }, { t: "쓰고,", size: 78, d: 9 }] }]} />
        <KineticText f={f} out={340} outDur={4} lines={[{ at: 300, words: [{ t: "자료도", size: 78 }, { t: "더 빨리", size: 94, blue: true, fx: "snap", d: 4 }, { t: "찾는다.", size: 78, d: 9 }] }]} />
      <PaperWipe f={f} at={339} dur={9} x={PILE_X} y={top - 40} />
    </g>
  );
};
