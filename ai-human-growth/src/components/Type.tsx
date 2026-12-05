import React from "react";
import { INK, ORANGE, SANS, easeBack, easeExpo, easeInOut, easeOut, ramp } from "../theme";

// Kinetic typography. A word does not exist before its frame: `at` is the frame its animation starts on,
// `out` the frame it is gone by. Flat ink on paper: no shadows, no gradients.
export type Kind = "cut" | "rise" | "up" | "wipe" | "fade" | "slow" | "blur" | "pop" | "grow" | "slam" | "drop" | "fly" | "step";

const enter = (g: number, at: number, kind: Kind): React.CSSProperties => {
  const k = g - at;
  switch (kind) {
    case "rise": {
      const t = ramp(g, at, at + 8, easeOut);
      return { transform: `translateY(${((1 - t) * 30).toFixed(1)}px)`, opacity: t };
    }
    case "up": {            // rises from behind its own baseline (masked)
      const t = ramp(g, at, at + 10, easeExpo);
      const d = (1 - t) * 105;
      return { transform: `translateY(${d.toFixed(1)}%)`, clipPath: `inset(-20% -10% ${d.toFixed(1)}% -10%)` };
    }
    case "wipe": {          // written from left to right
      const t = ramp(g, at, at + 12, easeOut);
      return { clipPath: `inset(-30% ${((1 - t) * 104).toFixed(1)}% -30% -6%)` };
    }
    case "fade":
      return { opacity: ramp(g, at, at + 10, easeOut) };
    case "slow":
      return { opacity: ramp(g, at, at + 20, easeOut) };
    case "blur": {
      const t = ramp(g, at, at + 14, easeOut);
      return { opacity: t, filter: t < 1 ? `blur(${((1 - t) * 12).toFixed(1)}px)` : undefined, transform: `translateY(${((1 - t) * 8).toFixed(1)}px)` };
    }
    case "pop": {           // springs up from nothing
      const t = k / 30;
      const s = 1 - Math.exp(-9 * t) * Math.cos(16 * t);
      return { transform: `scale(${s.toFixed(3)})`, opacity: ramp(g, at, at + 2) };
    }
    case "grow": {          // grows from small, settles
      const t = ramp(g, at, at + 14, easeBack);
      return { transform: `scale(${(0.35 + 0.65 * t).toFixed(3)})`, opacity: ramp(g, at, at + 4) };
    }
    case "slam": {          // big → in place, like a hit
      const t = ramp(g, at, at + 6, easeExpo);
      return { transform: `scale(${(1.8 - 0.8 * t).toFixed(3)})`, opacity: ramp(g, at, at + 2), filter: t < 1 ? `blur(${((1 - t) * 6).toFixed(1)}px)` : undefined };
    }
    case "drop": {          // falls from above, hits, bounces, stays a little crooked
      const t = k / 30;
      const y = -260 * Math.max(0, 1 - t / 0.2) ** 2 - (t > 0.2 ? 46 * Math.exp(-9 * (t - 0.2)) * Math.abs(Math.sin(14 * (t - 0.2))) : 0);
      const r = -5 * Math.min(1, t / 0.2) + 3 * Math.exp(-8 * Math.max(0, t - 0.2)) * Math.sin(20 * (t - 0.2));
      return { transform: `translateY(${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg)`, opacity: ramp(g, at, at + 2) };
    }
    case "fly": {           // shoots up from below, overshoots, settles
      const t = k / 30;
      const y = 150 * Math.max(0, 1 - t / 0.13) ** 2 - 34 * (t > 0.13 ? Math.exp(-10 * (t - 0.13)) * Math.sin(16 * (t - 0.13)) : 0);
      const stretch = 1 + 0.5 * Math.max(0, 1 - t / 0.16);
      return { transform: `translateY(${y.toFixed(1)}px) scaleY(${stretch.toFixed(3)})`, opacity: ramp(g, at, at + 2), filter: t < 0.16 ? "url(#blur-y-text)" : undefined };
    }
    case "step": {          // steps up onto its place, like onto a stair
      const t = ramp(g, at, at + 7, easeBack);
      return { transform: `translate(${((1 - t) * -26).toFixed(1)}px, ${((1 - t) * 34).toFixed(1)}px)`, opacity: ramp(g, at, at + 3) };
    }
    default:
      return {};
  }
};

export const T: React.FC<{
  g: number; at: number; out?: number; outDur?: number; kind?: Kind; size: number; color?: string; weight?: number;
  inline?: boolean; origin?: string; dim?: number; dissolve?: [number, number]; style?: React.CSSProperties; children: React.ReactNode;
}> = ({ g, at, out, outDur = 5, kind = "rise", size, color = INK, weight = 700, inline, origin = "center center", dim = 1, dissolve, style, children }) => {
  const on = g >= at && (out === undefined || g < out);
  if (!on && !inline) return null;
  const a = on ? enter(g, at, kind) : { visibility: "hidden" as const };
  const fadeOut = on && out !== undefined ? 1 - ramp(g, out - outDur, out) : 1;
  const gone = dissolve ? ramp(g, dissolve[0], dissolve[1], easeInOut) : 0;
  const opacity = ((a.opacity as number | undefined) ?? 1) * fadeOut * dim * (1 - gone);
  return (
    <div style={{ display: inline ? "inline-block" : "block", width: inline ? undefined : "max-content", fontFamily: SANS, fontWeight: weight, fontSize: size, lineHeight: 1.16, color, whiteSpace: "pre",
      letterSpacing: "-0.02em", transformOrigin: origin, ...a, opacity, ...style }}>
      {children}
    </div>
  );
};

/** A block of lines at a fixed height, centred on x. */
export const Box: React.FC<{ x: number; y: number; width?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ x, y, width = 860, style, children }) => (
  <div style={{ position: "absolute", top: y, left: x - width / 2, width, display: "flex", flexDirection: "column", alignItems: "center", ...style }}>{children}</div>
);
export const Row: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div style={{ display: "flex", alignItems: "baseline", position: "relative", ...style }}>{children}</div>
);

/** A hand-drawn marker line under a word; it draws itself from frame `at`. Wrap the word: <Marked …><T … /></Marked> */
export const Marked: React.FC<{ g: number; at: number; dur?: number; color?: string; width?: number; drop?: number; children: React.ReactNode }> = ({ g, at, dur = 10, color = ORANGE, width = 8, drop = 2, children }) => {
  const t = ramp(g, at, at + dur, easeOut);
  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      {children}
      {t > 0 && (
        <svg viewBox="0 0 100 10" preserveAspectRatio="none" style={{ position: "absolute", left: "-2%", bottom: -drop - 8, width: "104%", height: 18, overflow: "visible" }}>
          <path d="M1,6 C22,2 41,8.5 62,4.5 S 88,3 99,5.5" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" vectorEffect="non-scaling-stroke" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - t} />
        </svg>
      )}
    </div>
  );
};

/** vertical motion blur for the "fly" entrance */
export const TypeDefs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <defs>
      <filter id="blur-y-text" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="0 9" /></filter>
    </defs>
  </svg>
);
