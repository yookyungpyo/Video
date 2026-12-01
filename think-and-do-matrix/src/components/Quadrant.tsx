import React from "react";
import { CELL, HALF, LABELS, ORANGE, QUAD, QuadId, SANS, WHITE } from "../theme";

export const Q = HALF - 4;            // inner size of a quadrant's box
export const C = Q / 2;               // its centre

/**
 * The box of one quadrant. Everything a quadrant animates is a child of this box, and the box clips: no effect can
 * reach into a neighbouring quadrant or over the axes. `fill` is the colour of the cell, `level` its brightness.
 */
export const Quadrant: React.FC<{ id: QuadId; fill?: string; children?: React.ReactNode }> = ({ id, fill = CELL, children }) => (
  <div style={{ position: "absolute", left: QUAD[id].x + 2, top: QUAD[id].y + 2, width: Q, height: Q, overflow: "hidden", background: fill }}>{children}</div>
);

/** The two lines of a quadrant, exactly as in the reference: English name, Korean description.
 *  The colour of the name is set by `titleColor` only (never through titleStyle). */
export const Label: React.FC<{ id: QuadId; level: number; titleColor?: string; titleStyle?: React.CSSProperties; style?: React.CSSProperties; children?: React.ReactNode }> = ({ id, level, titleColor, titleStyle, style, children }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: Q, height: Q, opacity: level, ...style }}>
    <div style={{ position: "absolute", left: 0, width: Q, top: C - 78, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 58, lineHeight: 1.1, letterSpacing: "0.02em", whiteSpace: "pre",
      ...titleStyle, color: titleColor ?? (id === "DOERS" ? ORANGE : WHITE) }}>{LABELS[id].title}{children}</div>
    <div style={{ position: "absolute", left: 0, width: Q, top: C + 10, textAlign: "center", fontFamily: SANS, fontWeight: 700, fontSize: 36, lineHeight: 1.2, color: WHITE, whiteSpace: "pre" }}>{LABELS[id].sub}</div>
  </div>
);
