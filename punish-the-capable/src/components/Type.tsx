import React from "react";
import { CAPTIONS } from "../config/captions";
import { INK, KR, SAFE, T, TOTAL, WHITE } from "../config/tokens";
import { inCubic, inOut, outExpo, seg, step } from "./motion";

/** Captions: two lines, set left, black. Every word rises out of its own mask; key words are larger and heavier.
 *  The first line of a scene comes in on its first frame, the block leaves in the last frames — no gap in between. */
const BASE = [462, 578];                 // the two baselines
const STRUT = 120;                       // every row is as tall as the largest key word, so the baselines never move

export const Captions: React.FC<{ frame: number; invert?: boolean }> = ({ frame: f, invert }) => {
  const color = invert ? WHITE : INK;
  // the last caption moves to the middle of the screen while the drawing disappears
  const centre = 400 * inOut(seg(f, T.s10.center[0], T.s10.center[1]));
  return (
    <div style={{ position: "absolute", inset: 0, fontFamily: KR, color, fontKerning: "normal" }}>
      {CAPTIONS.map((c, ci) => {
        if (f < c.from || f >= c.to) return null;
        const last = c.to >= TOTAL;
        const out = last ? 0 : inCubic(seg(f, c.to - 6, c.to));
        return c.lines.map((l, li) => {
          let n = 0;
          return (
            <div key={`${ci}-${li}`} style={{ position: "absolute", left: SAFE.left, top: BASE[li] - STRUT * 0.855 + (last ? centre : 0), display: "flex", alignItems: "baseline", whiteSpace: "nowrap", lineHeight: 1, fontSize: c.size, fontWeight: 700, letterSpacing: "-0.02em" }}>
              <span style={{ fontSize: STRUT, width: 0, visibility: "hidden" }}>가</span>
              {l.words.map((word, wi) => (
                <span key={wi} style={{ display: "inline-flex", alignItems: "baseline", marginRight: "0.25em" }}>
                  {word.map((p, pi) => {
                    const start = l.at + n * 2.2 - (ci === 0 && li === 0 ? 5 : 0); n += 1;
                    const slam = ci === 0 && p.k;                      // scene 1: 벌 hits first, large, then settles into the line
                    const up = outExpo(seg(f, start + (slam ? 0 : li === 1 && ci === 0 ? 8 : 0), start + (slam ? 4 : li === 1 && ci === 0 ? 18 : 10)));
                    const big = slam ? 1 + 0.95 * (1 - step(f, T.s01.freeze[1], 3.2)) : p.k ? 1 + 0.1 * (1 - step(f, start + 2, 3)) : 1;
                    return (
                      <span key={pi} style={{ display: "inline-block", overflow: slam ? "visible" : "hidden", padding: "0.14em 0.03em 0.24em", margin: "-0.14em -0.03em -0.24em", fontSize: p.k ? c.key : undefined, fontWeight: p.k ? 800 : undefined }}>
                        <span style={{ display: "inline-block", transformOrigin: slam ? "0% 12%" : "0% 85%", transform: `translateY(${(1 - up) * 150 + out * 150}%) scale(${big})`, opacity: slam ? seg(f, start, start + 2) * (1 - out) : up <= 0 || out >= 1 ? 0 : 1 }}>{p.t}</span>
                      </span>
                    );
                  })}
                </span>
              ))}
            </div>
          );
        });
      })}
    </div>
  );
};
