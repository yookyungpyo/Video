import React from "react";
import { ORANGE, SANS, WHITE, easeExpo, easeOut, ramp } from "../theme";

// Kinetic typography. A word does not exist before its frame: `at` is the frame its animation starts on
// (taken from the narration), `out` the frame it is gone by.
export type Kind = "slam" | "rise" | "wipe" | "left" | "right" | "fade" | "cut" | "bounce" | "pop";

const enter = (g: number, at: number, kind: Kind): React.CSSProperties => {
  const k = g - at;
  switch (kind) {
    case "slam": {          // big → in place, like a hit
      const t = ramp(g, at, at + 5, easeExpo);
      return { transform: `scale(${(2.6 - 1.6 * t).toFixed(3)})`, opacity: ramp(g, at, at + 2), filter: t < 1 ? `blur(${((1 - t) * 9).toFixed(1)}px)` : undefined };
    }
    case "rise": {
      const t = ramp(g, at, at + 8, easeOut);
      return { transform: `translateY(${((1 - t) * 30).toFixed(1)}px)`, opacity: t };
    }
    case "wipe": {          // mask reveal, left to right
      const t = ramp(g, at, at + 10, easeOut);
      return { clipPath: `inset(-30% ${((1 - t) * 104).toFixed(1)}% -30% -6%)` };
    }
    case "left":
    case "right": {
      const t = ramp(g, at, at + 7, easeExpo);
      const d = kind === "left" ? -1 : 1;
      return { transform: `translateX(${(d * (1 - t) * 190).toFixed(1)}px) skewX(${(d * (1 - t) * 14).toFixed(1)}deg)`, opacity: ramp(g, at, at + 3) };
    }
    case "fade": {
      const t = ramp(g, at, at + 12, easeOut);
      return { opacity: t };
    }
    case "bounce": {        // drops in from above and bounces, rubber-hose style
      const t = k / 30;
      const y = -150 * Math.exp(-7 * t) * Math.cos(15 * t);
      const sq = 1 + 0.16 * Math.exp(-8 * t) * Math.sin(15 * t);
      return { transform: `translateY(${y.toFixed(1)}px) scale(${(2 - sq).toFixed(3)}, ${sq.toFixed(3)})`, opacity: ramp(g, at, at + 2) };
    }
    case "pop": {           // springs up from nothing
      const t = k / 30;
      const s = 1 - Math.exp(-9 * t) * Math.cos(16 * t);
      return { transform: `scale(${s.toFixed(3)})`, opacity: ramp(g, at, at + 2) };
    }
    default:
      return {};
  }
};

export const T: React.FC<{
  g: number; at: number; out?: number; outDur?: number; kind?: Kind; size: number; color?: string; weight?: number;
  inline?: boolean; origin?: string; dim?: number; style?: React.CSSProperties; children: React.ReactNode;
}> = ({ g, at, out, outDur = 5, kind = "rise", size, color = WHITE, weight = 900, inline, origin = "center", dim = 1, style, children }) => {
  const on = g >= at && (out === undefined || g < out);
  if (!on && !inline) return null;
  const a = on ? enter(g, at, kind) : { visibility: "hidden" as const };
  const fadeOut = on && out !== undefined ? 1 - ramp(g, out - outDur, out) : 1;
  const opacity = ((a.opacity as number | undefined) ?? 1) * fadeOut * dim;
  return (
    <div style={{ display: inline ? "inline-block" : "block", width: inline ? undefined : "max-content", fontFamily: SANS, fontWeight: weight, fontSize: size, lineHeight: 1.14, color, whiteSpace: "pre",
      letterSpacing: "-0.02em", transformOrigin: origin, ...a, opacity, ...style }}>
      {children}
    </div>
  );
};

/** Typewriter: one more letter every `per` frames, with a block caret. */
export const Typed: React.FC<{ g: number; at: number; text: string; per?: number; size: number; color?: string; weight?: number; dim?: number }> = ({ g, at, text, per = 2, size, color = WHITE, weight = 900, dim = 1 }) => {
  if (g < at) return null;
  const n = Math.min(text.length, Math.floor((g - at) / per) + 1);
  const typing = n < text.length || g - at < text.length * per + 10;
  return (
    <div style={{ fontFamily: SANS, fontWeight: weight, fontSize: size, lineHeight: 1.14, color, whiteSpace: "pre", letterSpacing: "-0.02em", opacity: dim }}>
      {text.slice(0, n)}
      <span style={{ display: "inline-block", width: 0, height: 0, position: "relative" }}>
        {typing && (n < text.length || Math.floor(g / 4) % 2 === 0) && <span style={{ position: "absolute", left: 6, bottom: -size * 0.06, width: size * 0.13, height: size * 0.92, background: ORANGE }} />}
      </span>
      <span style={{ visibility: "hidden" }}>{text.slice(n)}</span>
    </div>
  );
};

/** A block of lines at a fixed height, centred on x (or hung from the left / right of x). */
export const Box: React.FC<{ x: number; y: number; align?: "left" | "right" | "center"; style?: React.CSSProperties; children: React.ReactNode }> = ({ x, y, align = "center", style, children }) => (
  <div style={{ position: "absolute", top: y, ...(align === "left" ? { left: x } : align === "right" ? { right: 1080 - x } : { left: x - 500, width: 1000 }),
    display: "flex", flexDirection: "column", alignItems: align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center", ...style }}>
    {children}
  </div>
);
export const Row: React.FC<{ children: React.ReactNode; gap?: number; base?: boolean; style?: React.CSSProperties }> = ({ children, gap = 0, base = true, style }) => (
  <div style={{ display: "flex", alignItems: base ? "baseline" : "center", gap, position: "relative", ...style }}>{children}</div>
);
