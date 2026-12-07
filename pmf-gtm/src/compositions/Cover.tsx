import React from "react";
import { AbsoluteFill } from "remotion";
import { Burst, K, Page, Panel, SpeedLines, Sticker } from "../components/Comic";
import { CREAM, INK, KEYS, ORANGE, PANEL, PAPER, TEAL } from "../theme";
import { Fonts } from "./PmfGtm";

// Reel cover (1080×1920) in the layout of the film: the first panel, the question in comic lettering underneath.
// Instagram shows the middle of the cover in the profile grid, so panel and title sit inside y 372–1560;
// nothing is written in the top 350 px or right of x 930.
export const Cover: React.FC = () => (
  <AbsoluteFill style={{ background: CREAM, overflow: "hidden" }}>
    <Fonts />
    <Page g={0} />
    <Panel n={1} box={{ ...PANEL, rot: -0.8 }} pose={{ z: 1.16, x: 0.52, y: 0.42 }} shadow={TEAL}
      fx={(p) => <SpeedLines cx={p.P(0.44, 0.4)[0]} cy={p.P(0.44, 0.4)[1]} w={p.w} h={p.h} g={3} alpha={0.28} />} />
    <div style={{ position: "absolute", left: 60, top: KEYS.top + 4 }}><Sticker bg={INK} color={PAPER} size={66} rot={-2} pad="10px 26px" shadow={ORANGE}>AI 시대,</Sticker></div>
    <div style={{ position: "absolute", left: 60, top: KEYS.top + 124 }}><K size={118} fill={TEAL}>무엇을 만들고</K></div>
    <div style={{ position: "absolute", left: 60, top: KEYS.top + 262 }}><K size={100} fill={ORANGE}>어떻게 팔 것인가?</K></div>
    <Burst cx={812} cy={KEYS.top + 62} r={122} fill={PAPER} points={14} inner={0.76} rot={8} />
    <div style={{ position: "absolute", left: 812, top: KEYS.top + 62, transform: "translate(-50%, -50%) rotate(-6deg)", fontFamily: "Pretendard, sans-serif", fontWeight: 800, fontSize: 36, lineHeight: 1.08, textAlign: "center", color: INK, whiteSpace: "pre" }}>{"PMF\n×\nGTM"}</div>
  </AbsoluteFill>
);
