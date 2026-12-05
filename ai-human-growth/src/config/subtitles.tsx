import React from "react";
import { CUE, SCENE_T, say } from "../data";
import { Box, Marked, Row, T } from "../components/Type";
import { INK, ORANGE, STAGE, WORDS, easeInOut, ramp } from "../theme";

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The words on screen, scene by scene — the file to edit for wording, size, colour and timing.
// The sentences are the approved script; the ending (scene 9) must not be changed.
//
//   at    frame a word appears on (30 frames = 1 second). S[n].from = first frame of scene n; CUE.* = moments
//         shared with the sound (src/data/timing.json); say(p, i) = the frame the narrator says word i of phrase p
//         (src/data/script.json lists the phrases; add or subtract frames to move a word).
//   kind  how it appears: cut (simply there) · rise · up (from behind its baseline) · wipe (written) · pop ·
//         grow · slam (hit) · drop (falls and bounces) · fly (shoots up) · step (onto a stair) · blur · fade
//   size  px. BASE 64–82 for the sentence, 90–120 for the keyword.  K = keyword: orange, ExtraBold.
//
// Every word stays between y 1085 and y 1588 and left of x 930 (Instagram covers the rest); never on the drawing.
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const S = SCENE_T;
const CX = WORDS.cx;
const Y = WORDS.top;
const K = { color: ORANGE, weight: 800 };
const gap: React.CSSProperties = { marginTop: 8 };

export const TEXT: Record<number, (g: number) => React.ReactNode> = {
  // 01  AI를 쓸수록 / 우리는 더 유능해지는 걸까?            — on screen from the very first frame
  1: (g) => (
    <Box x={CX} y={Y + 20}>
      <T g={g} at={0} kind="cut" size={82} weight={800}>AI를 쓸수록</T>
      <Row style={{ marginTop: 14 }}>
        <T g={g} at={say(2, 0) - 1} kind="rise" size={62} inline>우리는 </T>
        <Marked g={g} at={say(2, 2) + 4} dur={9}><T g={g} at={say(2, 1) - 1} kind="pop" size={62} {...K} inline origin="center bottom">더 유능해지는</T></Marked>
        <T g={g} at={CUE.ask1 - 1} kind="pop" size={62} inline origin="left bottom"> 걸까?</T>
      </Row>
    </Box>
  ),
  // 02  우리는 고민하고,                                    — the words step up like the stairs
  2: (g) => (
    <Box x={CX} y={Y + 40}>
      <Row>
        <T g={g} at={say(3, 0) - 1} kind="step" size={74} inline style={{ position: "relative", top: 18 }}>우리는 </T>
        <T g={g} at={say(3, 1) - 1} kind="step" size={108} {...K} inline>고민</T>
        <T g={g} at={say(3, 1) + 9} kind="step" size={74} inline style={{ position: "relative", top: -18 }}>하고,</T>
      </Row>
    </Box>
  ),
  // 03  실패하고,                                           — falls with him
  3: (g) => (
    <Box x={CX} y={Y + 40}>
      <Row>
        <T g={g} at={CUE.fall3 + 2} kind="drop" size={116} {...K} inline origin="left bottom">실패</T>
        <T g={g} at={CUE.fall3 + 6} kind="drop" size={74} inline origin="left bottom">하고,</T>
      </Row>
    </Box>
  ),
  // 04  다시 시도하면서 / 성장해 왔다.
  4: (g) => (
    <Box x={CX} y={Y + 10}>
      <T g={g} at={say(5, 0) - 1} kind="up" size={74}>다시 시도하면서</T>
      <Row style={gap}>
        <T g={g} at={CUE.grow4} kind="grow" size={124} {...K} inline origin="center bottom">성장</T>
        <T g={g} at={say(6, 1) - 4} kind="fade" size={78} inline>해 왔다.</T>
      </Row>
    </Box>
  ),
  // 05  그런데 AI는 / 그 과정을 / 건너뛰게 해준다.
  5: (g) => (
    <Box x={CX} y={Y}>
      <T g={g} at={say(7, 0) - 1} kind="up" size={72}>그런데 AI는</T>
      <T g={g} at={say(8, 0) - 1} kind="rise" size={72} style={gap}>그 과정을</T>
      <Row style={gap}>
        <T g={g} at={CUE.skip5} kind="fly" size={104} {...K} inline origin="center bottom">건너뛰게</T>
        <T g={g} at={say(8, 3) - 1} kind="fade" size={72} inline> 해준다.</T>
      </Row>
    </Box>
  ),
  // 06  같은 결과를 얻었다.
  6: (g) => (
    <Box x={CX} y={Y + 20}>
      <Row>
        <T g={g} at={CUE.arrive6 + 1} kind="slam" size={118} {...K} inline origin="center bottom">같은 결과</T>
        <T g={g} at={say(9, 1) + 6} kind="fade" size={78} inline>를</T>
      </Row>
      <T g={g} at={say(9, 2) - 1} kind="up" size={82} style={gap}>얻었다.</T>
    </Box>
  ),
  // 07  (경험과 성장 · 시간과 효율)  하지만, / 같은 성장을 했을까?
  7: (g) => (
    <>
      <Box x={270} y={STAGE.bottom - 52} width={420}><T g={g} at={CUE.bubbles7[0] + 6} kind="pop" size={56} weight={800} origin="center bottom">경험과 성장</T></Box>
      <Box x={740} y={STAGE.bottom - 52} width={380}><T g={g} at={CUE.bubbles7[1] + 6} kind="pop" size={56} weight={800} origin="center bottom">시간과 효율</T></Box>
      <Box x={CX} y={Y + 40}>
        <T g={g} at={say(10, 0) - 1} kind="rise" size={70}>하지만,</T>
        <Row style={gap}>
          <Marked g={g} at={CUE.ask7 + 10} dur={10}><T g={g} at={CUE.ask7} kind="slam" size={98} {...K} inline origin="center bottom">같은 성장</T></Marked>
          <T g={g} at={say(11, 2) - 3} kind="fade" size={68} inline>을 했을까?</T>
        </Row>
      </Box>
    </>
  ),
  // 08  반복은 AI에게 맡기되, / 고민과 판단까지 / 맡기지는 말자.      — two steps
  8: (g) => (
    <Box x={CX} y={Y}>
      <T g={g} at={say(12, 0) - 1} kind="wipe" size={66} dim={1 - 0.5 * ramp(g, CUE.judge8 - 4, CUE.judge8 + 6)}>반복은 AI에게 맡기되,</T>
      <Row style={{ marginTop: 14 }}>
        <T g={g} at={CUE.judge8} kind="grow" size={104} {...K} inline origin="center bottom">고민과 판단</T>
        <T g={g} at={say(13, 1) + 10} kind="fade" size={70} inline>까지</T>
      </Row>
      <T g={g} at={say(13, 2) - 1} kind="up" size={80} style={gap}>맡기지는 말자.</T>
    </Box>
  ),
  // 09  AI에게 일을 맡기는 것과 / 나의 성장을 맡기는 것은 / 다르다.     — do not change this wording
  9: (g) => {
    const up = ramp(g, CUE.fade9[1] - 3, CUE.last9, easeInOut);          // once the drawing has faded, the words move to the middle of the page
    return (
      <Box x={CX} y={Y + 10 - (Y + 10 - 770) * up}>
        <T g={g} at={say(14, 0) - 2} kind="blur" size={66}>AI에게 일을 맡기는 것과</T>
        <Row style={{ marginTop: 12 }}>
          <T g={g} at={say(15, 0) - 1} kind="rise" size={66} {...K} inline>나의 성장</T>
          <T g={g} at={say(15, 2) - 4} kind="rise" size={66} inline>을 맡기는 것은</T>
        </Row>
        <T g={g} at={CUE.last9} kind="slam" size={172} weight={800} color={INK} style={{ marginTop: 22 }}>다르다.</T>
      </Box>
    );
  },
};
