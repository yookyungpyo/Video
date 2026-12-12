// SCENE 01 — THE ARRIVAL.  A hairline of light cuts the dark, opens, and 2026 fills the screen; the 6 is sliced apart
// and a 7 is driven into its place; "2027 is coming."; then the figures charge at the viewer until the stroke of the
// 7 is the whole screen — and what is seen through the figures is already the next scene (Film.tsx).
import React from "react";
import { Cap, Light, RiseLine, Rule, SubIn, lockup, smear } from "../components/Kit";
import { BLOCK, CAP, H, IVORY, W, aw, hit, inCubic, inExpo, outBack, outExpo, ramp, tint } from "../theme";

const FS = 1022, DW = aw("0") * FS, X0 = (W - 2 * DW) / 2, CH = CAP * FS, GAP = 44, Y1 = (H - 2 * CH - GAP) / 2, Y2 = Y1 + CH + GAP;
const ORIGIN = { x: 792, y: Y2 + 72 };                        // a point inside the top bar of the 7: the charge aims here
export const RUSH = 146;                                      // from here on the figures are a window onto scene 2
const LINES = lockup(["2027 IS", "COMING."], 700);
const N = 14;

/** scale of the figures: they settle when the slit opens, jolt on the impact, creep in, and charge at the end */
const zoom = (f: number) => 1 + 0.16 * (1 - ramp(f, 30, 56, outExpo)) + 0.07 * hit(f, 60, 22) + 0.035 * ramp(f, 30, RUSH) + 25 * ramp(f, RUSH + 2, 180, inCubic) ** 1.15;

/** The four figures. color = their colour; `window` = drawn white on black, to be multiplied over the next scene. */
export const Figures: React.FC<{ f: number; color: string }> = ({ f, color }) => {
  // the browser will not set type larger than 10 000 px: up to ×4 the figures are set larger, beyond that the layer is scaled
  const z = zoom(f), s = Math.min(z, 4), extra = z / s;
  const px = (x: number) => ORIGIN.x + (x - ORIGIN.x) * s, py = (y: number) => ORIGIN.y + (y - ORIGIN.y) * s;
  const fs = FS * s, open = ramp(f, 30, 52, outExpo);
  const cellX = X0 + DW, stripH = CH / N;
  const morphing = f >= 56 && f < 86;
  return (
    <div style={{ position: "absolute", inset: 0, clipPath: open < 1 ? `inset(0 ${(540 * (1 - open)).toFixed(1)}px 0 ${(540 * (1 - open)).toFixed(1)}px)` : undefined, transformOrigin: `${ORIGIN.x}px ${ORIGIN.y}px`, transform: extra > 1 ? `scale(${extra.toFixed(4)})` : undefined }}>
      <Cap x={px(X0)} y={py(Y1)} size={fs} color={color}>20</Cap>
      <Cap x={px(X0)} y={py(Y2)} size={fs} color={color}>2</Cap>
      {!morphing && <Cap x={px(cellX)} y={py(Y2)} size={fs} color={color}>{f < 56 ? "6" : "7"}</Cap>}
      {morphing && Array.from({ length: N }, (_, i) => {
        // the 6 is cut into strips that are thrown out to the right; the strips of the 7 are driven in from the left
        const t6 = ramp(f, 56 + i * 0.8, 65 + i * 0.8, inExpo), t7 = ramp(f, 60 + i * 0.8, 78 + i * 0.8, outBack);
        const x6 = 1500 * t6, x7 = -1500 * (1 - t7);
        const top = py(Y2 + i * stripH), hh = stripH * s + 0.6;
        const v6 = 1500 * (ramp(f + 0.5, 56 + i * 0.8, 65 + i * 0.8, inExpo) - ramp(f - 0.5, 56 + i * 0.8, 65 + i * 0.8, inExpo));
        const v7 = 1500 * (ramp(f + 0.5, 60 + i * 0.8, 78 + i * 0.8, outBack) - ramp(f - 0.5, 60 + i * 0.8, 78 + i * 0.8, outBack));
        return (
          <div key={i} style={{ position: "absolute", left: 0, top, width: W, height: hh, overflow: "hidden" }}>
            {t6 < 1 && <Cap x={px(cellX) + x6} y={py(Y2) - top} size={fs} color={color} style={{ filter: smear("h", v6) }}>6</Cap>}
            {t7 > 0 && <Cap x={px(cellX) + x7} y={py(Y2) - top} size={fs} color={color} style={{ filter: smear("h", v7) }}>7</Cap>}
          </div>
        );
      })}
    </div>
  );
};

/** colour of the figures: ivory, then charcoal behind the sentence, then — as a window — up to white */
export const figureColor = (f: number) => (f < RUSH ? tint(IVORY, "#242424", ramp(f, 72, 86)) : tint("#262626", "#FFFFFF", ramp(f, RUSH, RUSH + 9)));

export const S01: React.FC<{ f: number; figures?: boolean }> = ({ f, figures = true }) => {
  const line = ramp(f, 1, 22, outExpo), open = ramp(f, 30, 52, outExpo), edge = 540 * open;
  return (
    <>
      {/* the hairline of light, and the slit it opens into */}
      <Light x={540} y={960} r={520 * line} squash={1.9} color="rgba(244,244,240,0.16)" opacity={(0.6 + 0.4 * Math.sin(f * 0.9)) * (1 - open)} />
      {figures && <Figures f={f} color={figureColor(f)} />}
      {f >= 1 && open < 1 && [-1, 1].map((d) => <Rule key={d} x={540 + d * edge - 1.5} y={960 - 960 * line} w={3} h={1920 * line} glow={f < 30 ? 14 + 10 * Math.sin(f * 1.3) : 18} opacity={1 - ramp(f, 44, 52)} />)}
      {/* the impact of the 7 */}
      <Rule x={0} y={Y2 - GAP / 2 - 2} w={W} h={4} opacity={hit(f, 60, 16)} glow={30} />
      <div style={{ position: "absolute", inset: 0, background: IVORY, opacity: 0.2 * hit(f, 60, 7) }} />
      {/* 2027 IS COMING. */}
      <RiseLine f={f} at={76} out={136} x={BLOCK.x} line={LINES[0]} />
      <RiseLine f={f} at={80} out={138} x={BLOCK.x} line={LINES[1]} />
      <SubIn f={f} at={90} out={134} x={BLOCK.x} y={LINES[1].y + LINES[1].cap + 44}>2027년이 다가온다.</SubIn>
    </>
  );
};
