import React from "react";
import { SPAN } from "../config/cues";
import { dockAt } from "../config/layout";
import { sceneAt } from "../data";
import { CARD_BG, LABELS, ORANGE, QuadId, SANS, STAGE, WHITE, easeOut, ramp } from "../theme";
import { ActerScene } from "./ActerScene";
import { DoerScene } from "./DoerScene";
import { ThinkerScene } from "./ThinkerScene";
import { WatcherScene } from "./WatcherScene";

// The lower half while the matrix is docked: one card, in which a pictogram acts out the type being explained.
// The card clips — nothing on the stage reaches the matrix above or the subtitles below.
const ORDER: QuadId[] = ["WATCHERS", "THINKERS", "ACTERS", "DOERS"];
const SCENES: Record<QuadId, React.FC<{ g: number }>> = { WATCHERS: WatcherScene, THINKERS: ThinkerScene, ACTERS: ActerScene, DOERS: DoerScene };
export const StageCard: React.FC<{ g: number }> = ({ g }) => {
  const d = dockAt(g);
  if (d <= 0.01) return null;
  const n = sceneAt(g);
  const id = ORDER[Math.max(0, Math.min(3, n - 2))];
  const Scene = SCENES[id];
  const [from] = SPAN[id];
  const fresh = ramp(g, from, from + 7, easeOut);        // the new type arrives
  return (
    <div style={{ position: "absolute", left: STAGE.x, top: STAGE.y + (1 - d) * 60, width: STAGE.w, height: STAGE.h, borderRadius: STAGE.r, background: CARD_BG, overflow: "hidden", opacity: Math.min(1, d * 1.4) }}>
      <div style={{ position: "absolute", inset: 0, opacity: n >= 2 && n <= 5 ? fresh : 0 }}>
        <Scene g={g} />
      </div>
      {/* which type this is — the same two lines as in its quadrant */}
      {n >= 2 && n <= 5 && (
        <div style={{ position: "absolute", left: 44, top: 30, opacity: fresh, transform: `translateX(${((1 - fresh) * -18).toFixed(1)}px)`, fontFamily: SANS, whiteSpace: "pre" }}>
          <div style={{ fontWeight: 800, fontSize: 46, lineHeight: 1.1, letterSpacing: "0.02em", color: id === "DOERS" ? ORANGE : WHITE }}>{LABELS[id].title}</div>
          <div style={{ fontWeight: 700, fontSize: 27, lineHeight: 1.3, color: "#B4B8BC" }}>{LABELS[id].sub}</div>
        </div>
      )}
    </div>
  );
};
