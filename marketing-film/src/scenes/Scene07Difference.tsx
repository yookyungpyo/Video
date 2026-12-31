import React from "react";
import { layerOf } from "../art/rig";
import { Art } from "../components/Art";
import { BLUE } from "../design/colors";
import { BLUE_W, INK_W } from "../design/layout";
import { land, outExpo, seg } from "../utils/easing";
import { GRID, spreadAt } from "../utils/timeline";

/** SCENE 07 · 555–675 · what a company sells and what a customer buys are not the same thing. Everything seen so far
 *  takes its place: the products on the left, what people got from them on the right, row by row. Between them blue
 *  lines reach out from both sides — and do not meet. On "다르다." the two sides step further apart; the camera goes
 *  into the gap. */
const S7 = GRID.scale, XL = GRID.left, XR = GRID.right, ROWS = GRID.rows;
const centre = (name: string): [number, number] => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const s of layerOf("p07", name).strokes) for (let i = 0; i < s.p.length; i += 2) { x0 = Math.min(x0, s.p[i]); x1 = Math.max(x1, s.p[i]); y0 = Math.min(y0, s.p[i + 1]); y1 = Math.max(y1, s.p[i + 1]); } return [(x0 + x1) / 2, (y0 + y1) / 2]; };
/** layer, column (−1 left, 1 right), row, the frame it arrives */
const ITEMS: [string, number, number, number][] = [["mat", -1, 0, 557], ["shoe", -1, 1, 562], ["cam", -1, 2, 567], ["sun", 1, 0, 584], ["run", 1, 1, 588], ["fam", 1, 2, 0]];
export const ARRIVE = ITEMS.filter((i) => i[3] > 0).map((i) => i[3] + 7);

export const Scene07Difference: React.FC<{ f: number }> = ({ f }) => {
  if (f < 555 || f >= 672) return null;
  const apart = spreadAt(f);
  return (
    <g>
      {ITEMS.map(([name, side, row, at]) => {
        const c = centre(name), e = at ? outExpo(seg(f, at, at + 9)) : 1, k = at ? 0.88 + 0.12 * land(seg(f, at, at + 11), 0.3) : 1;
        if (e <= 0) return null;
        const x = (side < 0 ? XL : XR) + side * (apart + (1 - e) * 620), y = ROWS[row];
        return <g key={name} transform={`translate(${x.toFixed(1)} ${y}) scale(${(S7 * k).toFixed(4)}) translate(${-c[0]} ${-c[1]})`}><Art panel="p07" layers={[name]} sw={INK_W / S7} fill={false} /></g>;
      })}
      {/* the lines that reach out and do not meet (the left one of the middle row is THE line itself) */}
      <g stroke={BLUE} strokeWidth={BLUE_W} strokeLinecap="round">
        {ROWS.map((y, row) => [-1, 1].map((side) => {
          if (row === 1 && side < 0) return null;
          const d = seg(f, 598 + row * 3 + (side > 0 ? 2 : 0), 606 + row * 3 + (side > 0 ? 2 : 0));
          if (d <= 0) return null;
          const shiver = 2.4 * Math.sin(f * 1.7 + row * 2 + side), far = 540 + side * (160 + apart), near = far - side * 105 * d + shiver * d;
          return <line key={`${row}${side}`} x1={far} y1={y} x2={near} y2={y} />;
        }))}
      </g>
    </g>
  );
};
