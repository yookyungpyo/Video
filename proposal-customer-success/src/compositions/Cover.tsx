import React from "react";
import { AbsoluteFill } from "remotion";
import { Grain } from "../components/Grain";
import { Backdrop, Pose, Stage, panelOf } from "../components/Stage";
import { BLACK, GREY, H, ORANGE, SANS, W, WHITE, WORDS } from "../theme";
import { Fonts } from "./ProposalSuccess";

// Reel cover (1080×1920), in the layout of the film: scene 1 in the picture window, the question underneath.
// Instagram shows the middle of the cover in the profile grid (3:4, older views 1:1), so the picture and the
// title both sit inside y 420–1500; nothing is written in the top 350 px or right of x 930.
const POSE: Pose = { z: 1.22, x: 0.54, y: 0.42 };

export const Cover: React.FC = () => {
  const panel = panelOf(1, POSE);
  const line: React.CSSProperties = { fontFamily: SANS, letterSpacing: "-0.02em", lineHeight: 1.14, whiteSpace: "pre", textAlign: "center", width: 860, position: "absolute", left: WORDS.cx - 430, color: WHITE, textShadow: "0 2px 24px rgba(0,0,0,0.8)" };
  return (
    <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
      <Fonts />
      <Backdrop n={1} pose={POSE} panel={panel} />
      <Stage n={1} pose={POSE} panel={panel} look={{ filter: "brightness(1.08) saturate(1.12)",
        overlay: (p) => { const [cx, cy] = p.P(0.62, 0.4); const r = 0.36 * p.wi; return <div style={{ position: "absolute", left: cx - r, top: cy - r, width: 2 * r, height: 2 * r, borderRadius: "50%", mixBlendMode: "screen", opacity: 0.3, background: `radial-gradient(circle, ${ORANGE} 0%, ${ORANGE}66 35%, transparent 70%)` }} />; } }} />
      <div style={{ ...line, top: 1206, fontSize: 92, fontWeight: 700 }}>제안의 <span style={{ color: ORANGE, fontWeight: 800 }}>본질</span>은</div>
      <div style={{ ...line, top: 1312, fontSize: 140, fontWeight: 800 }}>무엇일까?</div>
      <div style={{ position: "absolute", left: WORDS.cx - 70, top: 1492, width: 140, height: 4, borderRadius: 2, background: ORANGE, boxShadow: `0 0 18px ${ORANGE}` }} />
      <div style={{ ...line, top: 1520, fontSize: 34, fontWeight: 700, color: GREY, letterSpacing: "0.22em", paddingLeft: "0.22em", textShadow: "none" }}>SELL THEIR SUCCESS.</div>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, background: "radial-gradient(ellipse 75% 60% at 50% 42%, transparent 55%, rgba(0,0,0,0.4) 100%)" }} />
      <Grain g={0} strength={0.12} />
    </AbsoluteFill>
  );
};
