import React from "react";
import { CARD, CARD_BG, DO_AXIS, END, H, LINE, MID, PLOT, SANS, THINK_AXIS, W } from "../theme";

/**
 * The matrix: card, axes, dividers, axis arrows and axis labels.
 * It takes no props and reads no frame — it is the same in every frame of the film. Everything that moves is
 * drawn by other components inside the quadrants or along these lines.
 */
export const Matrix: React.FC = () => (
  <>
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
      <rect x={CARD.x} y={CARD.y} width={CARD.w} height={CARD.h} rx={CARD.r} fill={CARD_BG} />
      {/* dividers */}
      <line x1={MID.x} y1={PLOT.y} x2={MID.x} y2={END.y} stroke="#9A9A9A" strokeWidth={3} strokeDasharray="13 9" />
      <line x1={PLOT.x} y1={MID.y} x2={END.x} y2={MID.y} stroke="#9A9A9A" strokeWidth={3} strokeDasharray="13 9" />
      {/* axes */}
      <line x1={PLOT.x} y1={PLOT.y} x2={PLOT.x} y2={END.y + 1.5} stroke={LINE} strokeWidth={3} />
      <line x1={PLOT.x - 1.5} y1={END.y} x2={END.x} y2={END.y} stroke={LINE} strokeWidth={3} />
      {/* DO ↑ */}
      <line x1={DO_AXIS.x} y1={END.y} x2={DO_AXIS.x} y2={PLOT.y + 4} stroke={LINE} strokeWidth={3} />
      <polyline points={`${DO_AXIS.x - 15},${PLOT.y + 28} ${DO_AXIS.x},${PLOT.y + 2} ${DO_AXIS.x + 15},${PLOT.y + 28}`} fill="none" stroke={LINE} strokeWidth={3} />
      {/* THINK → */}
      <line x1={PLOT.x} y1={THINK_AXIS.y} x2={END.x - 4} y2={THINK_AXIS.y} stroke={LINE} strokeWidth={3} />
      <polyline points={`${END.x - 28},${THINK_AXIS.y - 15} ${END.x - 2},${THINK_AXIS.y} ${END.x - 28},${THINK_AXIS.y + 15}`} fill="none" stroke={LINE} strokeWidth={3} />
    </svg>
    <div style={{ position: "absolute", left: DO_AXIS.labelX - 150, top: MID.y - 24, width: 300, height: 48, transform: "rotate(-90deg)", fontFamily: SANS, fontWeight: 700, fontSize: 31, color: "#C4C4C4",
      textAlign: "center", lineHeight: "48px", whiteSpace: "pre", letterSpacing: "0.01em" }}>DO · 실행</div>
    <div style={{ position: "absolute", left: MID.x - 200, top: THINK_AXIS.labelY, width: 400, fontFamily: SANS, fontWeight: 700, fontSize: 31, color: "#C4C4C4", textAlign: "center", whiteSpace: "pre", letterSpacing: "0.01em" }}>THINK · 생각</div>
  </>
);
