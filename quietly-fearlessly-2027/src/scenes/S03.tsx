// SCENE 03 — NO NEED TO PROVE.  The line of scene 2 opens. Behind it: PROVE in outline, far too large, layer behind
// layer in depth. The camera drives through the O of one after the other — one layer on every eighth — then stops
// dead; the layers fall away into the distance and are gone. One of them comes to rest in the sentence. The space
// around the sentence widens. At the end only its full stop is left: the point of light scene 4 starts from.
import React from "react";
import { Cap, Light, RiseLine, Rule, lockup } from "../components/Kit";
import { BLOCK, CAP, CX, CY, H, IVORY, W, aw, inCubic, inExpo, inOutCubic, mix, outCubic, outExpo, per, pick, ramp } from "../theme";
import { lineY } from "./S02";

const PERSP = 1000, D = 900, FS = 700, STOP = 90;
// the camera goes through the counter of the O (measured in the font: 0.202–0.284 em of the letter)
const O_X = aw("PR") + 0.243;
const ROT = [0, 90, 0, -90, 0, 90, 0, -90, 0, 90, 0];
const geo = per(() => {
  const lines = lockup(["NO NEED", "TO PROVE."], pick(690, 318));
  const slot = { x: BLOCK.x + aw("TO ") * lines[1].size, y: lines[1].y, size: lines[1].size };
  return {
    lines, slot,
    c: { x: BLOCK.x + BLOCK.w / 2, y: (lines[0].y + lines[1].y + lines[1].cap) / 2 },       // the sentence breathes around this point
    // the full stop of the sentence, drawn as its own square (ink of the "." in the font: 0.027–0.201 em wide, 0.146 em high)
    dot: { x: BLOCK.x + (aw("TO PROVE") + 0.027) * slot.size, y: slot.y + (CAP - 0.146) * slot.size, w: 0.174 * slot.size, h: 0.146 * slot.size },
    frame: { top: lines[0].y - 54, h: lines[1].y + lines[1].cap + 54 - (lines[0].y - 54) },
  };
});

/** how far the camera has travelled: one layer on every eighth, never quite standing still */
const cam = (f: number) => { const g = Math.max(0, Math.min(f, STOP)); const n = Math.floor(g / 15), u = (g - n * 15) / 15; return D * (n + 0.35 * u + 0.65 * inOutCubic(u)); };

export const S03: React.FC<{ f: number }> = ({ f }) => {
  const G = geo(), C = G.c, SLOT = G.slot, DOT = G.dot, LINES3 = G.lines;
  const open = ramp(f, 2, 26, outExpo), away = 14000 * ramp(f, STOP, STOP + 34, outCubic);
  const roll = 7 * Math.sin(f * 0.045) * (1 - ramp(f, 60, STOP)), sway = 34 * Math.sin(f * 0.06) * (1 - ramp(f, 60, STOP));
  const hero = ramp(f, STOP + 2, STOP + 28, outExpo);              // the layer that stays: from the tunnel into the sentence
  const heroSize = FS * (PERSP / D) * Math.pow(SLOT.size / (FS * (PERSP / D)), hero);
  const heroX = mix(CX - O_X * FS * (PERSP / D), SLOT.x, hero), heroY = mix(CY - (CAP * FS * (PERSP / D)) / 2, SLOT.y, hero);
  const breathe = 1 - 0.07 * ramp(f, STOP + 26, 180, outCubic), wide = ramp(f, STOP + 28, 158, inCubic);
  const leave = ramp(f, 160, 174, inExpo), go = ramp(f, 164, 180, inOutCubic);
  const dx = C.x + (DOT.x + DOT.w / 2 - C.x) * breathe, dy = C.y + (DOT.y + DOT.h / 2 - C.y) * breathe;
  const half = H / 2;
  return (
    <>
      {/* the tunnel, seen through the opening line */}
      {f < STOP + 36 && (
        <div style={{ position: "absolute", inset: 0, overflow: "hidden", clipPath: open < 1 ? `inset(${(half * (1 - open)).toFixed(1)}px 0 ${(half * (1 - open)).toFixed(1)}px 0)` : undefined }}>
          <div style={{ position: "absolute", inset: 0, transformOrigin: `${CX}px ${CY}px`, transform: `rotate(${roll.toFixed(3)}deg) translate(${sway.toFixed(1)}px, ${(sway * 0.6).toFixed(1)}px)` }}>
            {ROT.map((rot, i) => {
              if (f >= STOP && i === 6) return null;               // this one is the sentence's PROVE (below)
              const d = (i + 1) * D - cam(f) + (f >= STOP ? away : 0);
              if (d < 46 || d > 9000) return null;
              const s = PERSP / d, size = FS * s;
              const op = Math.min(1, ramp(d, 46, 260), 1 - ramp(d, 2600, 9000) * 0.85) * (f >= STOP ? 1 - ramp(d, 3000, 8500) : 1);
              const blur = d < 420 ? ((420 - d) / 420) * 10 : d > 2400 ? Math.min(3, (d - 2400) / 1500) : 0;
              return (
                <div key={i} style={{ position: "absolute", left: CX, top: CY, transform: `rotate(${rot}deg)`, opacity: op }}>
                  <Cap x={-O_X * size} y={(-CAP * size) / 2} size={size} outline={Math.max(1.4, 4.5 * s)} blur={blur}>PROVE</Cap>
                </div>
              );
            })}
          </div>
          <Light x={CX} y={CY} r={520} color="rgba(244,244,240,0.10)" opacity={1 - ramp(f, STOP, STOP + 20)} />
        </div>
      )}
      {/* the line of scene 2 parts into two */}
      {open < 1 && [-1, 1].map((s) => <Rule key={s} x={mix(BLOCK.x, 0, ramp(f, 0, 10, outExpo))} y={mix(lineY(), CY, ramp(f, 0, 8, outExpo)) + s * half * open - 1.5} w={mix(BLOCK.w, W, ramp(f, 0, 10, outExpo))} glow={10} opacity={1 - ramp(f, 20, 26)} />)}
      {/* NO NEED TO PROVE. — and the space around it */}
      {f >= STOP && (
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${C.x}px ${C.y}px`, transform: `scale(${breathe.toFixed(4)})`, clipPath: leave > 0 ? `inset(0 0 0 ${(leave * 100).toFixed(2)}%)` : undefined }}>
          <RiseLine f={f} at={STOP + 10} x={BLOCK.x} line={LINES3[0]} />
          <div style={{ position: "absolute", left: BLOCK.x, top: SLOT.y - 6, width: SLOT.x - BLOCK.x, height: LINES3[1].cap + 12, overflow: "hidden" }}>
            <Cap x={-(1 - ramp(f, STOP + 20, STOP + 34, outExpo)) * 260} y={6} size={SLOT.size}>TO</Cap>
          </div>
          <Cap x={heroX} y={heroY} size={heroSize} outline={mix(5, 2, hero)} opacity={1 - ramp(f, STOP + 24, STOP + 34)}>PROVE</Cap>
          <Cap x={heroX} y={heroY} size={heroSize} opacity={ramp(f, STOP + 18, STOP + 32)}>PROVE</Cap>
        </div>
      )}
      {/* the frame that hugs the sentence lets go and widens until it has left the screen */}
      {f >= STOP + 26 && wide < 1 && (
        <div style={{ position: "absolute", left: C.x - 440 - pick(900, 1300) * wide, top: G.frame.top - pick(1500, 900) * wide, width: 880 + pick(1800, 2600) * wide, height: G.frame.h + pick(3000, 1800) * wide, border: `2px solid ${IVORY}`, boxSizing: "border-box", opacity: 0.55 * ramp(f, STOP + 26, STOP + 36) * (1 - wide * 0.6) }} />
      )}
      {/* its full stop: at the end the only thing left — it moves to the middle and becomes a point of light */}
      {f >= STOP + 30 && (
        <>
          <Light x={mix(dx, CX, go)} y={mix(dy, CY, go)} r={90 * go} opacity={0.8 * go} />
          <div style={{ position: "absolute", left: mix(dx, CX, go) - mix(DOT.w * breathe, 16, go) / 2, top: mix(dy, CY, go) - mix(DOT.h * breathe, 16, go) / 2, width: mix(DOT.w * breathe, 16, go), height: mix(DOT.h * breathe, 16, go), borderRadius: `${(50 * go).toFixed(1)}%`, background: IVORY,
            transform: `scale(${ramp(f, STOP + 30, STOP + 40, outExpo).toFixed(3)})`, boxShadow: go > 0 ? `0 0 ${(26 * go).toFixed(0)}px ${(8 * go).toFixed(0)}px rgba(244,244,240,0.6)` : undefined }} />
        </>
      )}
    </>
  );
};
