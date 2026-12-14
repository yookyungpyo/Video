import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { StageBar, Subtitle } from "./components/Chrome";
import type { CutProps } from "./components/Kit";
import { Backdrop } from "./components/Space";
import { C } from "./data";
import * as S1 from "./scenes/SC01";
import * as S2 from "./scenes/SC02";
import * as S3 from "./scenes/SC03";
import * as S4 from "./scenes/SC04";
import * as S5 from "./scenes/SC05";
import * as S6 from "./scenes/SC06";
import * as S7 from "./scenes/SC07";
import * as S8 from "./scenes/SC08";
import * as S9 from "./scenes/SC09";
import { WHITE, easeExpo, fontCss, mix, ramp } from "./theme";

const ALL = { ...S1, ...S2, ...S3, ...S4, ...S5, ...S6, ...S7, ...S8, ...S9 } as unknown as Record<string, React.FC<CutProps>>;
type Kind = "fade" | "rise" | "push" | "zoom" | "match";
/** how each cut comes in: [kind, frames]. "match" = the same screen simply goes on (no transition at all). */
const IN: Record<number, [Kind, number]> = {
  1: ["fade", 0], 2: ["rise", 9], 3: ["fade", 9], 4: ["zoom", 9], 5: ["fade", 10],
  6: ["push", 12], 7: ["zoom", 9], 8: ["match", 0], 9: ["match", 0],
  10: ["push", 12], 11: ["fade", 8], 12: ["rise", 9], 13: ["zoom", 9],
  14: ["push", 12], 15: ["fade", 9], 16: ["rise", 9], 17: ["zoom", 9], 18: ["fade", 10], 19: ["match", 0], 20: ["zoom", 9], 21: ["rise", 9],
  22: ["push", 12], 23: ["zoom", 9], 24: ["fade", 9], 25: ["rise", 9],
  26: ["push", 12], 27: ["fade", 9], 28: ["zoom", 9], 29: ["rise", 9], 30: ["fade", 9], 31: ["zoom", 9],
  32: ["push", 12], 33: ["zoom", 9], 34: ["rise", 8], 35: ["fade", 8],
  36: ["push", 12], 37: ["match", 0], 38: ["fade", 8], 39: ["rise", 9],
  40: ["fade", 10], 41: ["zoom", 10], 42: ["fade", 10],
};

export const Film: React.FC = () => {
  const g = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#F0F7FC", overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Backdrop g={g} />
      {Array.from({ length: 42 }, (_, i) => {
        const n = i + 1, c = C(n), f = g - c.start, [kind, len] = IN[n], [nk, nl] = IN[n + 1] ?? ["fade", 0];
        if (f < 0 || f >= c.dur + nl) return null;
        const a = len ? ramp(f, 0, len) : 1, b = nl ? ramp(f, c.dur, c.dur + nl) : 0, e = easeExpo(a), o = easeExpo(b);
        const tin = kind === "rise" ? `translateY(${(1 - e) * 36}px)` : kind === "push" ? `translateX(${(1 - e) * 150}px)` : kind === "zoom" ? `scale(${mix(1.06, 1, e)})` : "";
        const tout = nk === "rise" ? `translateY(${-o * 28}px)` : nk === "push" ? `translateX(${-o * 150}px)` : nk === "zoom" ? `scale(${1 - 0.05 * o})` : "";
        const Cut = ALL[`C${n}`];
        return <div key={n} style={{ position: "absolute", inset: 0, opacity: a * (1 - b), transform: `${tin} ${tout}`.trim() || undefined }}><Cut f={f} g={g} d={c.dur} /></div>;
      })}
      <StageBar g={g} />
      <Subtitle g={g} />
      <AbsoluteFill style={{ background: WHITE, opacity: 1 - ramp(g, 0, 14) }} />
    </AbsoluteFill>
  );
};
