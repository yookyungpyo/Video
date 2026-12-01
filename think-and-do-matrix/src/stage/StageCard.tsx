import React from "react";
import { SPAN } from "../config/cues";
import { dockAt } from "../config/layout";
import { sceneAt } from "../data";
import { LABELS, ORANGE, QuadId, SANS, STAGE, WHITE, easeOut, ramp } from "../theme";
import { ActerScene } from "./ActerScene";
import { DoerScene } from "./DoerScene";
import { ThinkerScene } from "./ThinkerScene";
import { WatcherScene } from "./WatcherScene";

// The lower half while the matrix is docked: an open stage (no card, no frame) on which one large pictogram acts
// out the type being explained. The stage clips — nothing reaches the matrix above or the subtitles below.
const EDGE = "linear-gradient(to bottom, transparent 0, #000 44px, #000 calc(100% - 14px), transparent 100%)";
const ORDER: QuadId[] = ["WATCHERS", "THINKERS", "ACTERS", "DOERS"];
const SCENES: Record<QuadId, React.FC<{ g: number }>> = { WATCHERS: WatcherScene, THINKERS: ThinkerScene, ACTERS: ActerScene, DOERS: DoerScene };
export const StageCard: React.FC<{ g: number }> = ({ g }) => {
  const d = dockAt(g);
  if (d <= 0.01) return null;
  const n = sceneAt(g);
  if (n < 2 || n > 5) return null;
  const id = ORDER[n - 2];
  const Scene = SCENES[id];
  const [from] = SPAN[id];
  const fresh = ramp(g, from, from + 7, easeOut);        // the new type arrives
  return (
    <div style={{ position: "absolute", left: STAGE.x, top: STAGE.y, width: STAGE.w, height: STAGE.h, overflow: "hidden", opacity: Math.min(1, d * 1.4) * fresh }}>
      {/* the scene fades out towards the top and bottom edge of the stage, so nothing is cut off by a straight line */}
      <div style={{ position: "absolute", inset: 0, WebkitMaskImage: EDGE, maskImage: EDGE }}><Scene g={g} /></div>
      {/* which type this is — the same two lines as in its quadrant */}
      <div style={{ position: "absolute", left: 60, top: 4, transform: `translateX(${((1 - fresh) * -18).toFixed(1)}px)`, fontFamily: SANS, whiteSpace: "pre" }}>
        <div style={{ fontWeight: 800, fontSize: 52, lineHeight: 1.1, letterSpacing: "0.02em", color: id === "DOERS" ? ORANGE : WHITE }}>{LABELS[id].title}</div>
        <div style={{ fontWeight: 700, fontSize: 30, lineHeight: 1.3, color: "#B4B8BC" }}>{LABELS[id].sub}</div>
      </div>
    </div>
  );
};
