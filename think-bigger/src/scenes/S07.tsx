import React from "react";
import { Pose, layerOf, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Line, about, slideOut } from "../components/Stage";
import { inOut, mix, ring, seg, smooth, step, swell } from "../components/motion";
import { INK, LINE, PS, PX, PY, place } from "../config/tokens";

/** SCENE 07 · 00:14–00:17 · now one person can try. Every one of the hundred becomes a point; the points link up and
 *  gather over two heads — a person and an AI — and between them the same building is drawn again, larger. */
const HEADS: [number, number][] = [[37, 166], [57, 196], [99, 173], [148, 177], [202, 187], [245, 156], [293, 172], [255, 217]];
/** every line of the crowd belongs to the head it is nearest to */
const people = (() => {
  let memo: number[] | null = null;
  return () => memo ??= layerOf("p06", "crowd").strokes.map((s) => {
    let x = 0, y = 0; for (let k = 0; k < s.p.length; k += 2) { x += s.p[k]; y += s.p[k + 1] - 22; } x /= s.p.length / 2; y /= s.p.length / 2;
    let best = 0; HEADS.forEach((h, i) => { if (Math.hypot(h[0] - x, h[1] - y) < Math.hypot(HEADS[best][0] - x, HEADS[best][1] - y)) best = i; });
    return best;
  });
})();
/** where panel 07 sits in this scene (lower than usual: the building needs the room above the two heads) */
const DY = 150, P7 = `translate(${PX} ${PY + DY}) scale(${PS})`;
/** the building over them: panel 06's lines, larger; and its corners, where the points come to rest */
const BK = 1.22, BX = 165, BY0 = 110, BY1 = 28;
const bldM = `translate(${BX} ${BY1}) scale(${BK}) translate(${-BX} ${-BY0})`;
const NODES: [number, number][] = [[60, 134], [117, 121], [117, 88], [205, 65], [272, 91], [272, 147], [205, 155], [117, 157]];
const toScr = (q: number[]): [number, number] => [PX + (BX + (q[0] - BX) * BK) * PS, PY + DY + (BY1 + (q[1] - BY0) * BK) * PS];
const LINKS: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [1, 7], [3, 7], [4, 6]];

export const S07: React.FC<{ f: number }> = ({ f }) => {
  if (f < 840 || f >= 1028) return null;
  const who = people();
  const busy = smooth(seg(f, 930, 944));
  const pose: Pose = {
    "man.hand": { y: busy * 2.4 * Math.sin((f / 7) * Math.PI * 2), r: busy * 2 * Math.sin((f / 7) * Math.PI * 2 + 1) },
    "man.head": { r: 3 * (1 - smooth(seg(f, 900, 930))) + 4 * ring(f, 950, 22, 16) + 0.8 * Math.sin(f / 15) },
    "robot.head": { r: -8 * ring(f, 936, 20, 14) + 2.2 * Math.sin(f / 12) * busy },
    robot: { y: 1.2 * Math.sin(f / 10) * busy },
  };
  const M = solve("p07", pose);
  const dots = HEADS.map((h, i) => {
    const go = inOut(seg(f, 884 + i * 3, 918 + i * 3)), from = [PX + h[0] * PS, PY + h[1] * PS], to = toScr(NODES[i]);
    const arc = Math.sin(Math.PI * go) * (60 + 14 * i);
    return [mix(from[0], to[0], go), mix(from[1], to[1], go) - arc];
  });
  const built = seg(f, 918, 978);
  return (
    <g transform={slideOut(f, 1020, [-1250, 0], 14)}>
      {f < 872 ? (
        <g transform={place}>
          {HEADS.map((h, i) => {
            const e = inOut(seg(f, 841 + i * 2, 860 + i * 2));
            if (e >= 1) return null;
            return <g key={i} transform={about(h[0], h[1], 1 - e)}><Art panel="p06" layers={["crowd"]} hide={(s) => who[layerOf("p06", "crowd").strokes.indexOf(s)] !== i} sw={LINE / Math.max(0.25, 1 - e)} fill={false} /></g>;
          })}
          <Art panel="p06" layers={["bld"]} erase={seg(f, 840, 858)} order="bottom" spread={0.3} fill={false} />
          <Art panel="p06" layers={["front"]} erase={seg(f, 842, 864)} spread={0.3} />
        </g>
      ) : null}
      {/* the work of many, as links between points */}
      {LINKS.map(([a, b], i) => <Line key={i} pts={[dots[a], dots[b]]} d={seg(f, 858 + i * 2, 876 + i * 2)} erase={seg(f, 924 + i * 3, 944 + i * 3)} sw={4} />)}
      <g transform={P7}>
        <Art panel="p07" layers={["desk"]} d={seg(f, 880, 896)} fill={false} />
        <g transform={about(165, BY1, 1 + 0.03 * swell(f, 982, 4))}><g transform={bldM}><Art panel="p06" layers={["bld"]} d={built} order="left" spread={0.35} sw={LINE / BK} fill={false} /></g></g>
        <Art panel="p07" layers={["laptop"]} d={seg(f, 886, 906)} fill={false} />
        <Art panel="p07" layers={["robot"]} M={M} d={seg(f, 896, 932)} spread={0.5} fill={false} />
        <Art panel="p07" layers={["man"]} M={M} d={seg(f, 888, 922)} spread={0.5} fill={false} />
        <g transform={about(220, 150, 1 + 0.25 * swell(f, 944, 3) + 0.2 * swell(f, 984, 3))}><Art panel="p07" layers={["ticks"]} d={seg(f, 934, 944)} fill={false} /></g>
      </g>
      {dots.map((q, i) => { const k = step(f, 846 + i * 2, 3, 0.6); return k > 0 ? <circle key={i} cx={q[0]} cy={q[1]} r={9 * k * (1 + 0.5 * swell(f, 920 + i * 3, 3))} fill={INK} /> : null; })}
    </g>
  );
};
