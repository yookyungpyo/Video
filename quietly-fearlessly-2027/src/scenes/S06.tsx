// SCENE 06 — I'M READY.  The end card. A hairline of light travels across the dark and leaves 2027 behind it, in
// champagne gold; a restrained light passes over the figures; "I'm ready," — the Korean line — and everything holds.
import React from "react";
import { Dust, Light, Rule, Sub } from "../components/Kit";
import { BODONI, CX, GOLD, IVORY, SERIF, W, inOutCubic, mix, outExpo, pick, ramp } from "../theme";

const SIZE = 300, TEXT = "2027.";
const WIDTH = TEXT.split("").reduce((a, c) => a + BODONI.adv[c], 0) * SIZE;
const TOP = (1 - (BODONI.ascent + BODONI.descent)) / 2 + BODONI.ascent - BODONI.digit;       // top of the figures in a line box of height 1, in em
const UP = 440;                                              // the wide film: the card sits this much higher

export const S06: React.FC<{ f: number }> = ({ f }) => {
  const X = CX - WIDTH / 2, dy = pick(0, -UP), Y = 850 + dy;      // Y = top of the figures
  const wipe = ramp(f, 22, 80, inOutCubic), sweep = f < 150 ? ramp(f, 84, 132, inOutCubic) : ramp(f, 176, 226, inOutCubic);
  const lx = X - 30 + (WIDTH + 60) * wipe;
  const rise = (at: number, len = 18) => (1 - ramp(f, at, at + len, outExpo));
  return (
    <div style={{ position: "absolute", inset: 0, transformOrigin: `${CX}px ${980 + dy}px`, transform: `scale(${(1 + 0.02 * ramp(f, 0, 240)).toFixed(4)})` }}>
      <Light x={CX} y={980 + dy} r={760} color="rgba(197,179,130,0.10)" opacity={ramp(f, 30, 110) * (0.85 + 0.15 * Math.sin(f * 0.04))} />
      <Dust f={f} n={30} opacity={0.6 * ramp(f, 40, 120)} seed={5} color={GOLD} />
      {/* 2027. — left behind by the travelling light */}
      <div style={{ position: "absolute", left: X - 40, top: Y - TOP * SIZE - 30, width: WIDTH + 80, height: SIZE + 60, clipPath: `inset(0 ${((1 - wipe) * 100).toFixed(2)}% 0 0)` }}>
        <div style={{ position: "absolute", left: 40, top: 30, fontFamily: SERIF, fontWeight: 500, fontSize: SIZE, lineHeight: 1, whiteSpace: "pre", color: "transparent", WebkitBackgroundClip: "text", backgroundClip: "text",
          backgroundImage: `linear-gradient(105deg, #A8966A 0%, ${GOLD} 22%, ${GOLD} 42%, #FFF8E2 50%, ${GOLD} 58%, ${GOLD} 80%, #A8966A 100%)`, backgroundSize: "340% 100%", backgroundPosition: `${mix(92, 8, sweep).toFixed(2)}% 0` }}>{TEXT}</div>
      </div>
      {wipe > 0 && wipe < 1 && (
        <>
          <Light x={lx} y={Y + 110} r={150} squash={1.6} color="rgba(255,246,220,0.55)" opacity={Math.sin(Math.PI * wipe) ** 0.5} />
          <Rule x={lx - 1.5} y={Y - 70} w={3} h={370} color="#FFF8E2" glow={22} opacity={Math.min(1, wipe * 8, (1 - wipe) * 8)} />
        </>
      )}
      {/* I'm ready, */}
      <div style={{ position: "absolute", left: 0, top: 690 + dy, width: W, height: 150, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: CX, top: 14, transform: `translateX(-50%) translateY(${(rise(92, 20) * 150).toFixed(1)}px)`, fontFamily: SERIF, fontStyle: "italic", fontWeight: 500, fontSize: 104, lineHeight: 1.1, whiteSpace: "pre", color: IVORY, opacity: f >= 92 ? 1 : 0 }}>I’m ready,</div>
      </div>
      <Rule x={CX - 70 * ramp(f, 116, 136, outExpo)} y={1166 + dy} w={140 * ramp(f, 116, 136, outExpo)} h={2} color={GOLD} />
      <Sub x={CX} y={1202 + dy + rise(124, 16) * 22} size={46} align="center" ls={0.06} opacity={0.92 * ramp(f, 124, 138)}>2027년, 나는 준비됐다.</Sub>
      <Sub x={CX} y={1352 + dy} size={24} align="center" ls={0.5} weight={500} opacity={0.5 * ramp(f, 134, 150)} style={{ marginLeft: "0.25em" }}>QUIETLY, FEARLESSLY.</Sub>
    </div>
  );
};
