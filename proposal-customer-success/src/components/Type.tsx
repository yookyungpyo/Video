import React from "react";
import { SANS, WHITE, easeBack, easeExpo, easeInOut, easeOut, ramp } from "../theme";

// Kinetic typography. A word does not exist before its frame: `at` is the frame its animation starts on
// (taken from the narration), `out` the frame it is gone by.
export type Kind = "slam" | "rise" | "wipe" | "left" | "right" | "fade" | "slow" | "cut" | "pop" | "blur" | "up" | "grow" | "track" | "streak";

const enter = (g: number, at: number, kind: Kind): React.CSSProperties => {
  const k = g - at;
  switch (kind) {
    case "slam": {          // big → in place, like a hit
      const t = ramp(g, at, at + 5, easeExpo);
      return { transform: `scale(${(1.9 - 0.9 * t).toFixed(3)})`, opacity: ramp(g, at, at + 2), filter: t < 1 ? `blur(${((1 - t) * 7).toFixed(1)}px)` : undefined };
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
    case "slow": {          // for the quiet scenes
      return { opacity: ramp(g, at, at + 20, easeOut) };
    }
    case "blur": {          // comes into focus
      const t = ramp(g, at, at + 14, easeOut);
      return { opacity: t, filter: t < 1 ? `blur(${((1 - t) * 14).toFixed(1)}px)` : undefined, transform: `translateY(${((1 - t) * 8).toFixed(1)}px)` };
    }
    case "up": {            // rises from behind its own baseline (masked)
      const t = ramp(g, at, at + 10, easeExpo);
      const d = (1 - t) * 105;
      return { transform: `translateY(${d.toFixed(1)}%)`, clipPath: `inset(-20% -10% ${d.toFixed(1)}% -10%)` };
    }
    case "grow": {          // grows from small, settles
      const t = ramp(g, at, at + 13, easeBack);
      return { transform: `scale(${(0.5 + 0.5 * t).toFixed(3)})`, opacity: ramp(g, at, at + 4) };
    }
    case "track": {         // tracking: the letters come together
      const t = ramp(g, at, at + 18, easeOut);
      return { letterSpacing: `${(0.46 * (1 - t) - 0.02).toFixed(3)}em`, opacity: ramp(g, at, at + 8), filter: t < 1 ? `blur(${((1 - t) * 5).toFixed(1)}px)` : undefined };
    }
    case "streak": {        // arrives fast from the left, smeared by its own speed
      const t = ramp(g, at, at + 9, easeExpo);
      return { transform: `translateX(${((t - 1) * 420).toFixed(1)}px) scaleX(${(1 + 0.5 * (1 - t)).toFixed(3)})`, opacity: ramp(g, at, at + 3), filter: t < 1 ? `blur(${((1 - t) * 16).toFixed(1)}px)` : undefined };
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
  inline?: boolean; origin?: string; dim?: number; sweep?: number; dissolve?: [number, number]; style?: React.CSSProperties; children: React.ReactNode;
}> = ({ g, at, out, outDur = 5, kind = "rise", size, color = WHITE, weight = 700, inline, origin = "center center", dim = 1, sweep, dissolve, style, children }) => {
  const on = g >= at && (out === undefined || g < out);
  if (!on && !inline) return null;
  const a = on ? enter(g, at, kind) : { visibility: "hidden" as const };
  const fadeOut = on && out !== undefined ? 1 - ramp(g, out - outDur, out) : 1;
  // text dissolve: the line loses focus and light between two frames
  const gone = dissolve ? ramp(g, dissolve[0], dissolve[1], easeInOut) : 0;
  const opacity = ((a.opacity as number | undefined) ?? 1) * fadeOut * dim * (1 - gone);
  const filters = [a.filter as string | undefined, gone > 0 ? `blur(${(gone * 12).toFixed(1)}px)` : undefined].filter(Boolean);
  // light sweep: a band of light crosses the letters once, starting on frame `sweep`
  const sw = sweep !== undefined && g >= sweep - 1 && g < sweep + 24 ? ramp(g, sweep, sweep + 22) : null;
  const shine: React.CSSProperties = sw === null ? {} : {
    backgroundImage: `linear-gradient(105deg, ${color} 0%, ${color} 38%, #FFF3E4 50%, ${color} 62%, ${color} 100%)`, backgroundSize: "300% 100%", backgroundPosition: `${(100 - sw * 100).toFixed(1)}% 0`,
    WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", textShadow: "none" };
  return (
    <div style={{ display: inline ? "inline-block" : "block", width: inline ? undefined : "max-content", fontFamily: SANS, fontWeight: weight, fontSize: size, lineHeight: 1.14, color, whiteSpace: "pre",
      letterSpacing: "-0.02em", textShadow: "0 2px 22px rgba(0,0,0,0.8)", transformOrigin: origin, ...a, filter: filters.length ? filters.join(" ") : undefined, opacity, ...shine, ...style }}>
      {children}
    </div>
  );
};

/** A block of lines at a fixed height, centred on x (or hung from the left / right of x). */
export const Box: React.FC<{ x: number; y: number; align?: "left" | "right" | "center"; style?: React.CSSProperties; children: React.ReactNode }> = ({ x, y, align = "left", style, children }) => (
  <div style={{ position: "absolute", top: y, ...(align === "left" ? { left: x } : align === "right" ? { right: 1080 - x } : { left: x - 430, width: 860 }),
    display: "flex", flexDirection: "column", alignItems: align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center", ...style }}>
    {children}
  </div>
);
export const Row: React.FC<{ children: React.ReactNode; gap?: number; base?: boolean; style?: React.CSSProperties }> = ({ children, gap = 0, base = true, style }) => (
  <div style={{ display: "flex", alignItems: base ? "baseline" : "center", gap, position: "relative", ...style }}>{children}</div>
);
