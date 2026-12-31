import React from "react";
import { Cut, layer, tf } from "./Cut";

/** The thought bubble of panels 03–05 (the cloud and its two small circles), in panel coordinates. What he imagines
 *  is drawn inside it, cut to its shape; `k` pops it open from where the thought starts. */
export const INSIDE = { cx: 145, cy: 128, rx: 126, ry: 106 };
export const ThoughtBubble: React.FC<{ k?: number; dy?: number; children?: React.ReactNode }> = ({ k = 1, dy = 0, children }) => k <= 0.01 ? null : (
  <g transform={tf(92, 262, 0, k, k, 0, dy)}>
    <Cut panel="03" name="bubble" />
    <defs><clipPath id="inBubble"><path d={layer("03", "bubble").w ?? ""} /></clipPath></defs>
    <g clipPath="url(#inBubble)">{children}</g>
  </g>
);
