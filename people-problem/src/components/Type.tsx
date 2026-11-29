import React from "react";
import { IVORY, SANS, easeExpo, easeOut, ramp } from "../theme";

// Kinetic typography. A word does not exist before its frame: `at` is the frame its animation starts on
// (taken from the narration), `out` the frame it is gone by.
export type Kind = "slam" | "rise" | "wipe" | "left" | "right" | "fade" | "cut";
const SHADOW = "0 0 3px rgba(16,16,16,0.95), 0 5px 0 rgba(16,16,16,0.5), 0 0 34px rgba(16,16,16,0.9)";

const enter = (g: number, at: number, kind: Kind): React.CSSProperties => {
  switch (kind) {
    case "slam": {          // big → in place, like a hit
      const t = ramp(g, at, at + 5, easeExpo);
      return { transform: `scale(${(2.7 - 1.7 * t).toFixed(3)})`, opacity: ramp(g, at, at + 2), filter: t < 1 ? `blur(${((1 - t) * 10).toFixed(1)}px)` : undefined };
    }
    case "rise": {
      const t = ramp(g, at, at + 8, easeOut);
      return { transform: `translateY(${((1 - t) * 28).toFixed(1)}px)`, opacity: t };
    }
    case "wipe": {
      const t = ramp(g, at, at + 9, easeOut);
      return { clipPath: `inset(-30% ${((1 - t) * 104).toFixed(1)}% -30% -6%)` };
    }
    case "left":
    case "right": {
      const t = ramp(g, at, at + 7, easeExpo);
      const d = kind === "left" ? -1 : 1;
      return { transform: `translateX(${(d * (1 - t) * 170).toFixed(1)}px) skewX(${(d * (1 - t) * 14).toFixed(1)}deg)`, opacity: ramp(g, at, at + 3), filter: t < 1 ? `blur(${((1 - t) * 8).toFixed(1)}px)` : undefined };
    }
    case "fade": {
      const t = ramp(g, at, at + 16, easeOut);
      return { opacity: t, transform: `translateY(${((1 - t) * 12).toFixed(1)}px)` };
    }
    default:
      return {};
  }
};

export const T: React.FC<{
  g: number; at: number; out?: number; outDur?: number; kind?: Kind; size: number; color?: string; weight?: number;
  inline?: boolean; origin?: string; style?: React.CSSProperties; children: React.ReactNode;
}> = ({ g, at, out, outDur = 5, kind = "rise", size, color = IVORY, weight = 800, inline, origin = "left center", style, children }) => {
  const on = g >= at && (out === undefined || g < out);
  if (!on && !inline) return null;
  const a = on ? enter(g, at, kind) : { visibility: "hidden" as const };
  const fadeOut = on && out !== undefined ? 1 - ramp(g, out - outDur, out) : 1;
  const opacity = ((a.opacity as number | undefined) ?? 1) * fadeOut;
  return (
    <div style={{ display: inline ? "inline-block" : "block", width: inline ? undefined : "max-content", fontFamily: SANS, fontWeight: weight, fontSize: size, lineHeight: 1.12, color, whiteSpace: "pre",
      letterSpacing: "-0.02em", textShadow: SHADOW, transformOrigin: origin, ...a, opacity, ...style }}>
      {children}
    </div>
  );
};

/** A block of lines at a fixed place (px). `align: "right"` hangs the lines from x. */
export const Box: React.FC<{ x: number; y: number; align?: "left" | "right" | "center"; children: React.ReactNode }> = ({ x, y, align = "left", children }) => (
  <div style={{ position: "absolute", top: y, ...(align === "left" ? { left: x } : align === "right" ? { right: 1080 - x } : { left: x - 500, width: 1000 }),
    display: "flex", flexDirection: "column", alignItems: align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center" }}>
    {children}
  </div>
);
