import React from "react";
import { AbsoluteFill } from "remotion";
import { Grain } from "../components/Grain";
import { Backdrop, Pose, Stage, fill, panelOf } from "../components/Stage";
import { AMBER, BLACK, H, IVORY, SANS, W } from "../theme";
import { Fonts } from "./OrganizationGrowth";

// Reel cover (1080×1920), in the layout of the film: scene 1 in the picture window, the question underneath.
// Instagram shows the middle of the cover in the profile grid (3:4, older views 1:1), so the picture and the
// title both sit inside y 420–1500; nothing is written in the top 350 px or right of x 930.
const POSE: Pose = { z: fill(1) * 1.04, x: 0.52, y: 0.42 };

export const Cover: React.FC = () => {
  const panel = panelOf(1, POSE);
  const line: React.CSSProperties = { fontFamily: SANS, letterSpacing: "-0.02em", lineHeight: 1.14, whiteSpace: "pre", textAlign: "center", width: W, position: "absolute", left: 0, color: IVORY, textShadow: "0 2px 24px rgba(0,0,0,0.8)" };
  const key: React.CSSProperties = { color: AMBER };
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      <Backdrop n={1} pose={POSE} panel={panel} />
      <Stage n={1} pose={POSE} panel={panel} look={{ filter: "brightness(1.06)",
        overlay: (p) => { const [cx, cy] = p.P(0.55, 0.38); const r = 0.3 * p.wi; return <div style={{ position: "absolute", left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, borderRadius: "50%", mixBlendMode: "screen", opacity: 0.34, background: `radial-gradient(circle, ${AMBER} 0%, ${AMBER}66 35%, transparent 70%)` }} />; } }} />
      <div style={{ ...line, top: 1146, fontSize: 64, fontWeight: 700 }}>나는 조직에</div>
      <div style={{ ...line, top: 1228, fontSize: 104, fontWeight: 800 }}><span style={key}>기여</span>하는 만큼,</div>
      <div style={{ ...line, top: 1352, fontSize: 104, fontWeight: 800 }}><span style={key}>보상</span>받고 있을까?</div>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: "radial-gradient(ellipse 75% 60% at 50% 42%, transparent 55%, rgba(0,0,0,0.42) 100%)" }} />
      <Grain g={0} strength={0.13} />
    </AbsoluteFill>
  );
};
