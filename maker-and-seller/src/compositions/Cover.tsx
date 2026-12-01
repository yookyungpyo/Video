import React from "react";
import { AbsoluteFill } from "remotion";
import { Grain } from "../components/Grain";
import { Stage, panelOf } from "../components/Stage";
import { ORANGE, SANS, W, WHITE } from "../theme";
import { Fonts, Room } from "./MakerSeller";

// Reel cover (1080×1920). Instagram shows the middle of it as a square in the profile grid, so the picture and the
// title both sit inside y 420–1500.
export const Cover: React.FC = () => {
  const line: React.CSSProperties = { fontFamily: SANS, fontWeight: 900, letterSpacing: "-0.02em", lineHeight: 1.12, whiteSpace: "pre", textAlign: "center", width: W, position: "absolute", left: 0 };
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Fonts />
      <Room />
      <div style={{ position: "absolute", left: 0, top: -205, width: W, height: 1100 }}>
        <Stage n={11} pose={{ z: 1.0, x: 0.5, y: 0.5 }} panel={panelOf(11, 552)} look={{ layers: { n: 11 }, filter: "brightness(1.06)" }} />
      </div>
      <div style={{ ...line, top: 884, fontSize: 60, color: "transparent", WebkitTextStroke: `2px ${ORANGE}`, letterSpacing: "0.14em" }}>MAKER  &  SELLER</div>
      <div style={{ ...line, top: 990, fontSize: 70, fontWeight: 800, color: WHITE }}>앞으로 기업에는</div>
      <div style={{ ...line, top: 1078, fontSize: 132, color: ORANGE }}>어떤 사람이</div>
      <div style={{ ...line, top: 1232, fontSize: 112, color: WHITE }}>중요해질까?</div>
      <Grain g={0} strength={0.16} />
    </AbsoluteFill>
  );
};
