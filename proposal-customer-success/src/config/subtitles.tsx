import React from "react";
import { END, SCENE_T, word } from "../data";
import { Box, Row, T } from "../components/Type";
import { GREY, ORANGE, SANS, W, WHITE, WORDS, easeExpo, easeOut, ramp } from "../theme";
import { HIT } from "./cues";

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The words on screen, scene by scene — the file to edit for wording, size, colour and timing.
// The sentences are the approved script: change them only on purpose.
//
//   Every scene from 2 to 6 has two sentences:
//     NEG   "not this" — small, grey, at y 1196. It appears when the narrator starts the scene and steps back
//           (dimmer, smaller) the moment the key sentence begins.
//     POS   the key sentence — large, the keyword in orange ExtraBold, at y 1340. It lands on HIT[n], the frame
//           the narrator starts it (src/data/timing.json, generated from the voice), with the impact in the music.
//   at    frame a word appears on (30 frames = 1 second).  word(n, i) = the frame the narrator says word i of the
//         key sentence of scene n;  add or subtract frames to move a word.
//   kind  how it appears: up (mask reveal) · slam (scale impact) · track (tracking) · streak (motion blur) ·
//         pop / grow (kinetic) · wipe · blur · fade;
//   sweep frame a band of light crosses the word;  dissolve [from, to]  the line loses focus and disappears.
//
// Every word stays between y 1196 and y 1588 and left of x 930 (Instagram covers the rest).
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const S = SCENE_T;
const CX = WORDS.cx;
const NEG = 48;                                   // "not this" sentence
const SUB = 74;                                   // second line of the key sentence
const KEY = 110;                                  // keyword line
const K = { color: ORANGE, weight: 800 };
type NegKind = "stagger" | "wipe" | "track" | "blur";

/** The "not this" sentence: grey and small; when the key sentence lands it steps back. */
const Neg: React.FC<{ g: number; n: number; lines: string[]; kind: NegKind; dissolve?: boolean }> = ({ g, n, lines, kind, dissolve }) => {
  const at = S[n].voice - 2;                       // with the narrator's first word
  const back = ramp(g, HIT[n] - 3, HIT[n] + 7, easeOut);
  let w = 0;
  return (
    <Box x={CX} y={WORDS.neg} align="center" style={{ opacity: dissolve ? 1 : 1 - 0.45 * back, transform: `scale(${(1 - 0.06 * back).toFixed(4)})`, transformOrigin: "center bottom" }}>
      {lines.map((line, i) => {
        if (kind === "stagger") {
          return <Row key={i}>{line.split(" ").map((word, j, all) => <T key={j} g={g} at={at + 3 * w++} kind="rise" size={NEG} color={GREY} inline>{word + (j < all.length - 1 ? " " : "")}</T>)}</Row>;
        }
        const k = kind === "blur" ? "blur" : kind;
        return <T key={i} g={g} at={at + i * 8} kind={k} size={NEG} color={GREY} dissolve={dissolve ? [HIT[n] - 14, HIT[n] + 5] : undefined}>{line}</T>;
      })}
    </Box>
  );
};
/** a short orange rule that opens between the two sentences on the hit — the turn from "not this" to "this" */
const Turn: React.FC<{ g: number; n: number; y?: number }> = ({ g, n, y = WORDS.pos - 14 }) => {
  const t = ramp(g, HIT[n], HIT[n] + 10, easeExpo);
  if (t <= 0) return null;
  return <div style={{ position: "absolute", left: CX - 70 * t, top: y, width: 140 * t, height: 4, borderRadius: 2, background: ORANGE, boxShadow: `0 0 18px ${ORANGE}` }} />;
};

export const TEXT: Record<number, (g: number) => React.ReactNode> = {
  // 01  제안의 본질은 / 무엇일까?
  1: (g) => (
    <Box x={CX} y={1218} align="center">
      <Row>
        <T g={g} at={2} kind="up" size={84} inline>제안의 </T>
        <T g={g} at={6} kind="up" size={100} {...K} sweep={S[1].voice + 16} inline>본질</T>
        <T g={g} at={9} kind="up" size={84} inline>은</T>
      </Row>
      <T g={g} at={HIT[1]} kind="slam" size={128} weight={800} style={{ marginTop: 6 }}>무엇일까?</T>
    </Box>
  ),
  // 02  제안은 우리의 역량을 / 자랑하는 것이 아니라,  →  고객의 성공을 / 설계하는 것이다.
  2: (g) => (
    <>
      <Neg g={g} n={2} kind="stagger" lines={["제안은 우리의 역량을", "자랑하는 것이 아니라,"]} />
      <Turn g={g} n={2} />
      <Box x={CX} y={WORDS.pos} align="center">
        <T g={g} at={HIT[2]} kind="slam" size={KEY} {...K} sweep={HIT[2] + 12}>고객의 성공을</T>
        <T g={g} at={word(2, 2) - 2} kind="up" size={SUB}>설계하는 것이다.</T>
      </Box>
    </>
  ),
  // 03  제안은 우리가 / 무엇을 할 것인지가 아니라,  →  고객이 무엇을 / 얻게 될 것인지를 / 보여주는 것이다.
  3: (g) => (
    <>
      <Neg g={g} n={3} kind="wipe" lines={["제안은 우리가", "무엇을 할 것인지가 아니라,"]} />
      <Turn g={g} n={3} y={WORDS.pos - 25} />
      <Box x={CX} y={WORDS.pos - 16} align="center">
        <Row>
          <T g={g} at={HIT[3]} kind="pop" size={78} {...K} inline origin="center bottom">고객이</T>
          <T g={g} at={word(3, 1) - 1} kind="pop" size={78} {...K} inline origin="center bottom"> 무엇을</T>
        </Row>
        <Row>
          <T g={g} at={word(3, 2) - 1} kind="pop" size={78} {...K} inline origin="center bottom">얻게 될</T>
          <T g={g} at={word(3, 4) - 1} kind="pop" size={78} {...K} inline origin="center bottom"> 것인지를</T>
        </Row>
        <T g={g} at={word(3, 5) - 3} kind="blur" size={56} style={{ marginTop: 4 }}>보여주는 것이다.</T>
      </Box>
    </>
  ),
  // 04  제안은 수행 방법을 / 파는 것이 아니라,  →  변화된 미래를 / 파는 것이다.
  4: (g) => (
    <>
      <Neg g={g} n={4} kind="track" lines={["제안은 수행 방법을", "파는 것이 아니라,"]} />
      <Turn g={g} n={4} />
      <Box x={CX} y={WORDS.pos} align="center">
        <T g={g} at={HIT[4]} kind="streak" size={112} {...K} sweep={HIT[4] + 9}>변화된 미래를</T>
        <T g={g} at={word(4, 2) - 2} kind="up" size={SUB}>파는 것이다.</T>
      </Box>
    </>
  ),
  // 05  제안은 고객의 과업을 / 해결하는 것을 넘어,  →  고객의 성공을 / 약속하는 것이다.
  5: (g) => (
    <>
      <Neg g={g} n={5} kind="stagger" lines={["제안은 고객의 과업을", "해결하는 것을 넘어,"]} />
      <Turn g={g} n={5} />
      <Box x={CX} y={WORDS.pos} align="center">
        <T g={g} at={HIT[5]} kind="slam" size={114} {...K} sweep={HIT[5] + 12}>고객의 성공을</T>
        <Row>
          <T g={g} at={word(5, 2) - 1} kind="pop" size={84} {...K} inline origin="center bottom">약속</T>
          <T g={g} at={word(5, 2) + 5} kind="fade" size={SUB} inline>하는 것이다.</T>
        </Row>
      </Box>
    </>
  ),
  // 06  고객은 당신의 역량을 / 사고 싶은 것이 아니다.  (dissolves)  →  자신의 성공을 / 얻고 싶은 것이다.
  6: (g) => (
    <>
      <Neg g={g} n={6} kind="blur" dissolve lines={["고객은 당신의 역량을", "사고 싶은 것이 아니다."]} />
      <Box x={CX} y={1226} align="center" style={{ opacity: 1 - ramp(g, END.from - 3, END.from + 4) }}>
        <T g={g} at={HIT[6]} kind="grow" size={122} {...K} sweep={HIT[6] + 14} origin="center bottom">자신의 성공을</T>
        <T g={g} at={word(6, 2) - 2} kind="up" size={78} style={{ marginTop: 4 }}>얻고 싶은 것이다.</T>
      </Box>
    </>
  ),
};

/** The last card, on black:  우리의 역량이 아니라, / 고객의 성공을 팔아라. / SELL THEIR SUCCESS. */
export const EndCard: React.FC<{ g: number }> = ({ g }) => {
  if (g < END.from) return null;
  const hit = g >= END.hit ? 1 - ramp(g, END.hit, END.hit + 20, easeOut) : 0;
  const breathe = 0.5 + 0.5 * Math.sin((g - END.hit) / 9);
  const e = ramp(g, END.english, END.english + 20, easeOut);
  const rule = ramp(g, END.hit + 4, END.hit + 18, easeExpo);
  return (
    <>
      {g >= END.hit && <div style={{ position: "absolute", left: 0, top: 640, width: W, height: 640, opacity: 0.2 + 0.1 * breathe + 0.5 * hit, background: `radial-gradient(ellipse 56% 44% at ${(CX / W) * 100}% 50%, ${ORANGE}66 0%, ${ORANGE}22 45%, transparent 75%)` }} />}
      <Box x={CX} y={824} align="center">
        <T g={g} at={END.line} kind="up" size={58} color={GREY}>우리의 역량이 아니라,</T>
        <T g={g} at={END.hit} kind="slam" size={88} {...K} sweep={END.hit + 10} style={{ marginTop: 18 }}>고객의 성공을 팔아라.</T>
        <div style={{ width: 150 * rule, height: 4, borderRadius: 2, background: ORANGE, marginTop: 34, boxShadow: `0 0 18px ${ORANGE}`, opacity: rule > 0 ? 1 : 0 }} />
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 38, color: WHITE, whiteSpace: "pre", marginTop: 30, opacity: g >= END.english ? ramp(g, END.english, END.english + 8) : 0,
          letterSpacing: `${(0.2 + 0.5 * (1 - e)).toFixed(3)}em`, marginRight: `${(-(0.2 + 0.5 * (1 - e))).toFixed(3)}em`, filter: e < 1 ? `blur(${((1 - e) * 5).toFixed(1)}px)` : undefined }}>SELL THEIR SUCCESS.</div>
      </Box>
    </>
  );
};
