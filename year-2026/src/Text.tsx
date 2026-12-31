import React from "react";
import { inCubic, outExpo, seg } from "./motion";

/** [ ] → the accent colour */
export const rich = (s: string, accent: string, weight = 800, mark = -1): React.ReactNode =>
  s.split(/\[([^\]]+)\]/).map((p, i) => (i % 2
    ? <span key={i} style={{ color: accent, fontWeight: weight, ...(mark >= 0 ? { backgroundImage: `linear-gradient(${accent}33, ${accent}33)`, backgroundRepeat: "no-repeat", backgroundSize: `${(mark * 100).toFixed(1)}% 36%`, backgroundPosition: "0 86%" } : {}) }}>{p}</span>
    : <React.Fragment key={i}>{p}</React.Fragment>));

/** One line of type that rises out of its own mask at frame `at` and leaves upward at `out`. */
export const Rise: React.FC<{ t: number; at: number; out?: number; h: number; dur?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ t, at, out = 1e9, h, dur = 18, children, style }) => {
  const a = outExpo(seg(t, at, at + dur)), b = inCubic(seg(t, out, out + 8));
  if (a <= 0 || b >= 1) return <div style={{ height: h }} />;
  return (
    <div style={{ height: h, overflow: "hidden", ...style }}>
      <div style={{ transform: `translateY(${((1 - a) * 105 - b * 105).toFixed(2)}%)`, height: h, lineHeight: `${h}px`, whiteSpace: "nowrap" }}>{children}</div>
    </div>
  );
};
