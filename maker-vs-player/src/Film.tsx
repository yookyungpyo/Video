import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { T } from "./data";
import { Words } from "./components/Type";
import { Hook, Types } from "./shots/Opening";
import { Attitude, Fire10, Fire11, Fire6, Fire7, Fire8, Fire9 } from "./shots/Fires";
import { Finale } from "./shots/Finale";
import { CANVAS, WINDOW, fontCss, ramp, rnd } from "./theme";

/** Maker vs. Player — 13 scenes on one light stage. Every shot draws itself from the global frame, a little before
 *  and after its own scene, so that one scene leaves while the next arrives. */
export const Film: React.FC = () => {
  const g = useCurrentFrame();
  const flashAt = T(7).from, veilAt = T(10).from;
  const flash = g < flashAt ? ramp(g, flashAt - 4, flashAt) * 0.9 : 0.9 * (1 - ramp(g, flashAt, flashAt + 7));
  const veil = g < veilAt ? ramp(g, veilAt - 7, veilAt) : 1 - ramp(g, veilAt, veilAt + 10);
  const win = WINDOW;
  return (
    <AbsoluteFill style={{ background: CANVAS, overflow: "hidden" }}>
      <style>{fontCss}</style>
      <Hook g={g} />
      <Types g={g} />
      <Attitude g={g} />
      <Fire6 g={g} />
      <Fire7 g={g} />
      <Fire8 g={g} />
      <Fire9 g={g} />
      <Fire10 g={g} />
      <Fire11 g={g} />
      <Finale g={g} />
      {flash > 0.004 ? <div style={{ position: "absolute", inset: 0, WebkitMaskImage: win, maskImage: win, background: "radial-gradient(ellipse 66% 25% at 50% 60%, rgba(253,255,210,1) 0%, rgba(243,252,90,0.95) 40%, rgba(236,246,60,0.55) 70%, rgba(236,246,60,0) 100%)", opacity: flash }} /> : null}
      {veil > 0.004 ? (
        <div style={{ position: "absolute", inset: 0, WebkitMaskImage: win, maskImage: win }}>
          {Array.from({ length: 15 }, (_, i) => {
            const r = 190 + 130 * rnd(i + 3), x = (i % 5) * 270 + 150 * (rnd(i * 5 + 1) - 0.5), y = 840 + Math.floor(i / 5) * 290 + 140 * rnd(i * 7 + 2) - (g - veilAt) * (9 + 9 * rnd(i));
            return <div key={i} style={{ position: "absolute", left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: "50%", background: "radial-gradient(circle, rgba(178,173,178,0.85) 0%, rgba(188,183,187,0.55) 42%, rgba(198,193,197,0) 72%)", opacity: Math.min(1, veil * (0.75 + 0.4 * rnd(i + 11))) }} />;
          })}
        </div>
      ) : null}
      {Array.from({ length: 13 }, (_, i) => <Words key={i} n={i + 1} g={g} />)}
    </AbsoluteFill>
  );
};
