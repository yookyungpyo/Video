// 2027_Cover.png — the lock-up of the film as a still: FEAR / LESS / LY. with QUIETLY set into it, and 2027 in blue.
import React from "react";
import { AbsoluteFill } from "remotion";
import { Cap, Light, Rule, Sub } from "./components/Kit";
import { BLACK, BLUE, BODONI, CAP, GOLD, KR, SERIF, aw, fit, fontCss } from "./theme";

const BX = 190, BW = 680, GAP = 24, TOP = 528;
const S1 = fit("FEAR", BW), S2 = fit("LESS", BW);
const Y2 = TOP + CAP * S1 + GAP, Y3 = Y2 + CAP * S2 + GAP, BOTTOM = Y3 + CAP * S2, SIDE = BX + aw("LY.") * S2 + 46;
const NUM = 130, NUM_TOP = (1 - (BODONI.ascent + BODONI.descent)) / 2 + BODONI.ascent - BODONI.digit;

export const Cover: React.FC = () => (
  <AbsoluteFill style={{ background: BLACK, overflow: "hidden" }}>
    <style>{fontCss}</style>
    <Light x={540} y={1000} r={900} color="rgba(43,102,255,0.10)" />
    <div style={{ position: "absolute", left: BX - 6, top: 374 - NUM_TOP * NUM, fontFamily: SERIF, fontWeight: 500, fontSize: NUM, lineHeight: 1, color: BLUE, whiteSpace: "pre" }}>2027</div>
    <Rule x={BX} y={TOP - 32} w={BW} h={2} opacity={0.7} />
    <Cap x={BX} y={TOP} size={S1}>FEAR</Cap>
    <Cap x={BX} y={Y2} size={S2}>LESS</Cap>
    <Cap x={BX} y={Y3} size={S2}>LY.</Cap>
    <Rule x={SIDE} y={BOTTOM - 176} w={930 - SIDE} h={2} opacity={0.7} />
    <div style={{ position: "absolute", left: SIDE, top: BOTTOM - 150, fontFamily: KR, fontWeight: 500, fontSize: 36, lineHeight: 1, letterSpacing: "0.42em", whiteSpace: "pre", color: GOLD }}>QUIETLY</div>
    <Sub x={SIDE} y={BOTTOM - 97} size={40} opacity={0.88}>조용하게.</Sub>
    <Sub x={SIDE} y={BOTTOM - 47} size={40} opacity={0.88}>그러나 담대하게.</Sub>
  </AbsoluteFill>
);
