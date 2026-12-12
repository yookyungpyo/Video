// SCENE 01 — THE ARRIVAL.  A hairline of light cuts the dark, opens, and 2026 fills the screen; the 6 is sliced apart
// and a 7 is driven into its place; "2027 is coming."; then the figures charge at the viewer until the stroke of the
// 7 is the whole screen — and what is seen through the figures is already the next scene (Film.tsx).
// Upright the figures stand in two rows (20 / 26), wide in one (2026).
import React from "react";
import { Cap, Light, RiseLine, Rule, SubIn, lockup, smear } from "../components/Kit";
import { CAP, CX, CY, H, IVORY, W, aw, hit, inCubic, inExpo, outBack, outExpo, per, pick, ramp, tint } from "../theme";

export const RUSH = 146;                                      // from here on the figures are a window onto scene 2
const N = 14;
const geo = per(() => {
  const FS = pick(1022, 900), DW = aw("0") * FS, CH = CAP * FS, GAP = 44;
  const X0 = pick((W - 2 * DW) / 2, (W - 4 * DW) / 2), Y1 = pick((H - 2 * CH - GAP) / 2, (H - CH) / 2), Y2 = Y1 + CH + GAP;
  const cells = pick<[number, number][]>([[X0, Y1], [X0 + DW, Y1], [X0, Y2], [X0 + DW, Y2]], [[X0, Y1], [X0 + DW, Y1], [X0 + 2 * DW, Y1], [X0 + 3 * DW, Y1]]);
  const bw = pick(800, 640), lines = lockup(["2027 IS", "COMING."], pick(700, 292), bw);
  return { FS, DW, CH, cells, last: cells[3], origin: { x: cells[3][0] + DW / 2, y: cells[3][1] + 0.07 * FS },   // a point inside the top bar of the 7: the charge aims here
    flashY: pick(Y2 - GAP / 2 - 2, Y1 + CH + 26), bx: (W - bw) / 2 - pick(10, 0), lines };
});

/** scale of the figures: they settle when the slit opens, jolt on the impact, creep in, and charge at the end */
const zoom = (f: number) => 1 + 0.16 * (1 - ramp(f, 30, 56, outExpo)) + 0.07 * hit(f, 60, 22) + 0.035 * ramp(f, 30, RUSH) + 25 * ramp(f, RUSH + 2, 180, inCubic) ** 1.15;

/** The four figures. color = their colour (white on black when they are multiplied over the next scene as a window). */
export const Figures: React.FC<{ f: number; color: string }> = ({ f, color }) => {
  const G = geo();
  // the browser will not set type larger than 10 000 px: up to ×4 the figures are set larger, beyond that the layer is scaled
  const z = zoom(f), s = Math.min(z, 4), extra = z / s;
  const px = (x: number) => G.origin.x + (x - G.origin.x) * s, py = (y: number) => G.origin.y + (y - G.origin.y) * s;
  const fs = G.FS * s, open = ramp(f, 30, 52, outExpo), half = W / 2;
  const [cellX, cellY] = G.last, stripH = G.CH / N;
  const morphing = f >= 56 && f < 86;
  return (
    <div style={{ position: "absolute", inset: 0, clipPath: open < 1 ? `inset(0 ${(half * (1 - open)).toFixed(1)}px 0 ${(half * (1 - open)).toFixed(1)}px)` : undefined, transformOrigin: `${G.origin.x}px ${G.origin.y}px`, transform: extra > 1 ? `scale(${extra.toFixed(4)})` : undefined }}>
      {G.cells.slice(0, 3).map(([x, y], i) => <Cap key={i} x={px(x)} y={py(y)} size={fs} color={color}>{"202"[i]}</Cap>)}
      {!morphing && <Cap x={px(cellX)} y={py(cellY)} size={fs} color={color}>{f < 56 ? "6" : "7"}</Cap>}
      {morphing && Array.from({ length: N }, (_, i) => {
        // the 6 is cut into strips that are thrown out to the right; the strips of the 7 are driven in from the left
        const t6 = ramp(f, 56 + i * 0.8, 65 + i * 0.8, inExpo), t7 = ramp(f, 60 + i * 0.8, 78 + i * 0.8, outBack);
        const x6 = 1700 * t6, x7 = -1700 * (1 - t7);
        const top = py(cellY + i * stripH), hh = stripH * s + 0.6;
        const v6 = 1700 * (ramp(f + 0.5, 56 + i * 0.8, 65 + i * 0.8, inExpo) - ramp(f - 0.5, 56 + i * 0.8, 65 + i * 0.8, inExpo));
        const v7 = 1700 * (ramp(f + 0.5, 60 + i * 0.8, 78 + i * 0.8, outBack) - ramp(f - 0.5, 60 + i * 0.8, 78 + i * 0.8, outBack));
        return (
          <div key={i} style={{ position: "absolute", left: 0, top, width: W, height: hh, overflow: "hidden" }}>
            {t6 < 1 && <Cap x={px(cellX) + x6} y={py(cellY) - top} size={fs} color={color} style={{ filter: smear("h", v6) }}>6</Cap>}
            {t7 > 0 && <Cap x={px(cellX) + x7} y={py(cellY) - top} size={fs} color={color} style={{ filter: smear("h", v7) }}>7</Cap>}
          </div>
        );
      })}
    </div>
  );
};

/** colour of the figures: ivory, then charcoal behind the sentence, then — as a window — up to white */
export const figureColor = (f: number) => (f < RUSH ? tint(IVORY, "#242424", ramp(f, 72, 86)) : tint("#262626", "#FFFFFF", ramp(f, RUSH, RUSH + 9)));

export const S01: React.FC<{ f: number; figures?: boolean }> = ({ f, figures = true }) => {
  const G = geo();
  const line = ramp(f, 1, 22, outExpo), open = ramp(f, 30, 52, outExpo), edge = (W / 2) * open;
  return (
    <>
      {/* the hairline of light, and the slit it opens into */}
      <Light x={CX} y={CY} r={520 * line} squash={pick(1.9, 1.05)} color="rgba(244,244,240,0.16)" opacity={(0.6 + 0.4 * Math.sin(f * 0.9)) * (1 - open)} />
      {figures && <Figures f={f} color={figureColor(f)} />}
      {f >= 1 && open < 1 && [-1, 1].map((d) => <Rule key={d} x={CX + d * edge - 1.5} y={CY - CY * line} w={3} h={H * line} glow={f < 30 ? 14 + 10 * Math.sin(f * 1.3) : 18} opacity={1 - ramp(f, 44, 52)} />)}
      {/* the impact of the 7 */}
      <Rule x={0} y={G.flashY} w={W} h={4} opacity={hit(f, 60, 16)} glow={30} />
      <div style={{ position: "absolute", inset: 0, background: IVORY, opacity: 0.2 * hit(f, 60, 7) }} />
      {/* 2027 IS COMING. */}
      <RiseLine f={f} at={76} out={136} x={G.bx} line={G.lines[0]} />
      <RiseLine f={f} at={80} out={138} x={G.bx} line={G.lines[1]} />
      <SubIn f={f} at={90} out={134} x={G.bx} y={G.lines[1].y + G.lines[1].cap + 44}>2027년이 다가온다.</SubIn>
    </>
  );
};
