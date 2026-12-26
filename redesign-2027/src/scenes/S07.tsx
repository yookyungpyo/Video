import React from "react";
import { Pose, solve } from "../art/rig";
import { Art } from "../components/Art";
import { Word, outlines, widthOf } from "../components/Glyphs";
import { Cam, Grow, Line, WipeClip, WipeLine, about, camAt, panelY, resample } from "../components/Stage";
import { inOut, mix, seg, smooth, swell } from "../components/motion";
import { cut78 } from "./cuts";
import { INK } from "../config/tokens";
import { LINE_Y } from "./S06";

/** SCENE 07 · 00:31–00:37 · the fork. The one line opens into two roads; the camera goes forward past the three,
 *  and above the fork the year turns: the 6 of 2026 bends into the 7 of 2027. */
const S = 3.0, OX = 423, OY = 6, T0 = 1860;
const SIZE = 120, TRACK = 0.02, BASE = 150, CX = 860;
const pathOf = (p: number[][]) => p.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("") + "Z";
/** the outline of one digit turning into another: the outer shapes are matched point for point, a counter closes up */
const N = 96;
const turn = (() => {
  let memo: { a: number[][]; b: number[][]; hole: number[][] | null } | null = null;
  return (x: number, e: number) => {
    if (!memo) {
      const six = outlines("6", 0, BASE, SIZE).sort((p, q) => q.pts.length - p.pts.length), seven = outlines("7", 0, BASE, SIZE);
      const area = (p: number[][]) => Math.abs(p.reduce((n, q, i) => n + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0));
      six.sort((p, q) => area(q.pts) - area(p.pts));
      const a = resample([...six[0].pts, six[0].pts[0]], N + 1).slice(0, N);
      const braw = resample([...seven[0].pts, seven[0].pts[0]], N + 1).slice(0, N);
      let best = { cost: 1e18, b: braw };
      for (const dir of [1, -1]) for (let s = 0; s < N; s++) {
        const b = Array.from({ length: N }, (_, i) => braw[(((s + dir * i) % N) + N) % N]);
        let cost = 0; for (let i = 0; i < N; i += 2) cost += (a[i][0] - b[i][0]) ** 2 + (a[i][1] - b[i][1]) ** 2;
        if (cost < best.cost) best = { cost, b };
      }
      memo = { a, b: best.b, hole: six[1] ? six[1].pts : null };
    }
    const m = memo;
    let d = pathOf(m.a.map((q, i) => [x + mix(q[0], m.b[i][0], e), mix(q[1], m.b[i][1], e)]));
    if (m.hole && e < 0.6) {
      const k = 1 - smooth(e / 0.6), cx = m.hole.reduce((n, q) => n + q[0], 0) / m.hole.length, cy = m.hole.reduce((n, q) => n + q[1], 0) / m.hole.length;
      d += pathOf(m.hole.map((q) => [x + cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]));
    }
    return d;
  };
})();

export const S07: React.FC<{ f: number }> = ({ f }) => {
  const t = f - T0;
  const w = cut78(f);
  if (f < 1877 || w.e >= 1) return null;
  const cam = camAt(f, [[1860, 960, 540, 1.0], [1975, 960, 540, 1.0], [2190, 905, 440, 1.34], [2240, 905, 440, 1.34]], 0.6);    // forward, towards the fork
  const grow = seg(f, 1878, 1944);
  const pose: Pose = {
    "L.head": { r: 3 * Math.sin(t / 44) }, "L.torso": { sy: 1 + 0.005 * Math.sin(t / 27) },
    "M.head": { r: -5 * smooth(seg(t, 130, 170)) + 10 * smooth(seg(t, 210, 262)) - 5 * smooth(seg(t, 300, 340)) }, "M.pony": { r: 6 * swell(t, 140, 10) - 8 * swell(t, 224, 12) }, "M.torso": { sy: 1 + 0.005 * Math.sin(t / 25 + 1) },
    "R.head": { r: 5 * smooth(seg(t, 150, 195)) - 9 * smooth(seg(t, 232, 284)) + 4 * smooth(seg(t, 300, 340)) }, "R.torso": { sy: 1 + 0.005 * Math.sin(t / 29 + 2) },
  };
  const M = solve("p07", pose);
  const place = `translate(${OX} ${OY}) scale(${S})`;
  const from = panelY(LINE_Y, cam, OY, S);
  // the year
  const x0 = CX - widthOf("2026", SIZE, TRACK) / 2, x4 = x0 + widthOf("202", SIZE, TRACK) + TRACK * SIZE;
  const write = seg(t, 96, 150), ink = smooth(seg(t, 148, 168));
  const bend = inOut(seg(t, 196, 240));
  const typeOut = seg(f, 2188, 2214);
  const pop = 1 + 0.045 * swell(t, 238, 5);
  return (
    <g>
      {w.e > 0 ? <WipeClip id="c78o" w={w} side="old" /> : null}
      <g clipPath={w.e > 0 ? "url(#c78o)" : undefined}>
        <Cam c={cam}>
          <g transform={place}>
            {grow < 1 ? <Grow panel="p07" layer="bg" t={grow} from={from} spread={0.6} /> : <Art panel="p07" layers={["bg"]} />}
          </g>
          {write > 0 && typeOut < 1 ? (
            <g transform={about(CX, BASE - 44, pop)}>
              {bend <= 0 && typeOut <= 0 ? <Word text="2026" x={x0} y={BASE} size={SIZE} track={TRACK} d={write} fill={ink} sw={3.5} /> : typeOut > 0 ? <Word text="2027" x={x0} y={BASE} size={SIZE} track={TRACK} d={1 - seg(typeOut, 0.35, 1)} fill={1 - smooth(seg(typeOut, 0, 0.4))} sw={3.5} /> : (
                <>
                  <Word text="202" x={x0} y={BASE} size={SIZE} track={TRACK} />
                  <path d={turn(x4, bend)} fill={INK} fillRule="evenodd" />
                </>
              )}
            </g>
          ) : null}
        </Cam>
        <Cam c={cam} depth={1.5}><g transform={place}><Art panel="p07" layers={["L", "R", "M"]} M={M} d={seg(f, 1904, 1966)} order="bottom" /></g></Cam>
      </g>
      {f < 1920 ? <Line pts={[[250, LINE_Y], [1670, LINE_Y]]} erase={seg(f, 1884, 1916)} sw={5.5} /> : null}
      <WipeLine w={w} />
    </g>
  );
};
