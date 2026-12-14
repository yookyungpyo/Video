import React from "react";
import { C, STAGES, cutAt, stageOf } from "../data";
import { LINE, MUTE, NAVY, NAVY_RGB, SHADOW_SOFT, T, VIOLET, VIOLET_RGB, WHITE, easeExpo, mix, ramp, spring } from "../theme";

/** The six steps of the work, shown from the end of scene 1 on: done steps are navy, the current one is violet. */
export const StageBar: React.FC<{ g: number }> = ({ g }) => {
  const born = C(5).start + 58, end = C(40).start;
  if (g < born) return null;
  const cut = cutAt(g), now = g < C(6).start ? -1 : stageOf(cut.scene), since = g - (TLstart(cut.scene));
  const hide = ramp(g, end - 4, end + 10);                    // in the last scene the bar becomes part of the picture
  const X0 = 300, STEP = 264, Y = 58;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, opacity: 1 - hide }}>
      <div style={{ position: "absolute", left: X0 - 150, top: Y - 34, width: STEP * 5 + 300, height: 68, borderRadius: 34, background: "rgba(255,255,255,0.72)", boxShadow: SHADOW_SOFT, border: "1.5px solid rgba(255,255,255,0.95)", opacity: ramp(g, born, born + 12), transform: `scaleX(${mix(0.6, 1, ramp(g, born, born + 16, easeExpo))})` }} />
      {STAGES.map((name, i) => {
        const v = spring(g, born + 12 + i * 6), done = i < now, on = i === now, k = on ? ramp(since, 0, 12, easeExpo) : 0, x = X0 + i * STEP;
        return (
          <React.Fragment key={i}>
            {i < 5 ? <div style={{ position: "absolute", left: x + 96, top: Y - 1.5, width: (STEP - 192) * Math.min(1, v), height: 3, borderRadius: 2, background: i < now ? NAVY : LINE }} /> : null}
            <div style={{ position: "absolute", left: x - 96, top: Y - 22, width: 192, height: 44, borderRadius: 22, background: on ? VIOLET : done ? NAVY : "transparent", opacity: Math.min(1, v * 1.6) * (on ? k : 1), boxShadow: on ? `0 8px 20px rgba(${VIOLET_RGB},0.35)` : undefined, transform: `scale(${on ? mix(0.8, 1, k) : 1})` }} />
            <div style={{ position: "absolute", left: x - 96, top: Y - 22, width: 192, height: 44, display: "flex", alignItems: "center", justifyContent: "center", gap: 9, opacity: Math.min(1, v * 1.6), ...T(21, on || done ? 700 : 600, on || done ? WHITE : MUTE) }}>
              <span style={{ ...T(16, 700, on || done ? "rgba(255,255,255,0.75)" : LINE), letterSpacing: "0.04em" }}>{`0${i + 1}`}</span>
              {name}
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};
const TLstart = (scene: string) => { for (let n = 1; n <= 42; n++) if (C(n).scene === scene) return C(n).start; return 0; };

/** The narration as a subtitle: the original wording, in the band under the pictures (never over a screen of the bank). */
export const Subtitle: React.FC<{ g: number }> = ({ g }) => {
  const cut = cutAt(g), f = g - cut.start_frame, v = ramp(f, 2, 9, easeExpo) * (1 - ramp(f, cut.duration_frames - 6, cut.duration_frames - 1));
  const lines = cut.narration.split("\n");
  return (
    <div style={{ position: "absolute", left: 0, top: lines.length > 1 ? 908 : 934, width: 1920, textAlign: "center", opacity: v, transform: `translateY(${(1 - Math.min(1, v)) * 10}px)` }}>
      <div style={{ display: "inline-block", padding: "16px 44px", borderRadius: 26, background: "rgba(255,255,255,0.86)", boxShadow: `0 10px 30px rgba(${NAVY_RGB},0.10)`, border: "1.5px solid rgba(255,255,255,0.95)" }}>
        {lines.map((l, i) => <div key={i} style={{ ...T(40, 700, NAVY), lineHeight: 1.36 }}>{l}</div>)}
      </div>
    </div>
  );
};
