import React from "react";
import { cue } from "../data";
import { Box, Row, T } from "../components/Type";
import { AMBER, SOFT, WORDS } from "../theme";
import { windowBottom } from "./camera";
import { CUE } from "./cues";

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// The words on screen, scene by scene. This is the file to edit for wording, size, colour and timing.
//
//   at    frame the word appears on.  cue(scene, phrase) = the frame the narrator starts that phrase
//         (src/data/timing.json, measured from the real voice);  cue(scene, phrase, 0.4) = 40 % into it;
//         add or subtract frames to move a word (30 frames = 1 second).
//   out   frame the word is gone by (for a line that makes room for the next page)
//   kind  how it appears: blur (comes into focus) · up (rises from behind its baseline) · wipe (mask, left to
//         right) · grow (scales up) · slam (hits) · pop · rise · fade · slow
//   size  px.  BASE for the sentence, KEY for the keyword of the scene.
//
// Every word stays between y 1150 and y 1588 and left of x 930 (Instagram covers the rest), at most three lines.
// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
const X = WORDS.x;
const Y = WORDS.top;
const BASE = 62;
const KEY = 96;
const K = { color: AMBER, weight: 800 };      // keyword: amber, ExtraBold
const gap: React.CSSProperties = { marginTop: 6 };

export const TEXT: Record<number, (g: number) => React.ReactNode> = {
  // 01  나는 조직에 기여하는 만큼, 보상받고 있을까?
  1: (g) => (
    <Box x={X} y={Y}>
      <T g={g} at={3} kind="blur" size={BASE}>나는 조직에</T>
      <Row style={gap}>
        <T g={g} at={cue(1, 0, 0.4)} kind="grow" size={KEY} {...K} inline origin="left bottom">기여</T>
        <T g={g} at={cue(1, 0, 0.4) + 5} kind="fade" size={BASE} inline>하는 만큼,</T>
      </Row>
      <Row style={gap}>
        <T g={g} at={CUE.reward1} kind="slam" size={KEY} {...K} inline origin="left bottom">보상</T>
        <T g={g} at={CUE.reward1 + 6} kind="fade" size={BASE} inline>받고 있을까?</T>
      </Row>
    </Box>
  ),
  // 02  생각해 보니, 난 이미, 조직에서 많은 혜택을 얻고 있다.
  2: (g) => (
    <>
      <Box x={X} y={Y}>
        <T g={g} at={cue(2, 0)} out={CUE.benefit2} kind="blur" size={BASE} color={SOFT}>생각해 보니,</T>
        <Row style={gap}>
          <T g={g} at={CUE.already2} out={CUE.benefit2} kind="fade" size={BASE} inline>난 </T>
          <T g={g} at={CUE.already2 + 4} out={CUE.benefit2} kind="grow" size={KEY} {...K} inline origin="left bottom">이미</T>
        </Row>
      </Box>
      <Box x={X} y={Y}>
        <T g={g} at={CUE.benefit2} kind="up" size={BASE}>조직에서</T>
        <Row style={gap}>
          <T g={g} at={cue(2, 2, 0.26)} kind="wipe" size={KEY} {...K} inline>많은 혜택</T>
          <T g={g} at={cue(2, 2, 0.26) + 9} kind="fade" size={BASE} inline>을</T>
        </Row>
        <T g={g} at={cue(2, 2, 0.6)} kind="up" size={BASE} style={gap}>얻고 있다.</T>
      </Box>
    </>
  ),
  // 03  혼자였다면 만나지 못했을, 사람들을 만나고,
  3: (g) => (
    <Box x={X} y={Y}>
      <T g={g} at={cue(3, 0)} kind="rise" size={BASE} color={SOFT}>혼자였다면</T>
      <T g={g} at={cue(3, 0, 0.42)} kind="rise" size={BASE} style={gap}>만나지 못했을</T>
      <Row style={gap}>
        <T g={g} at={CUE.people3} kind="pop" size={100} {...K} inline origin="left bottom">사람</T>
        <T g={g} at={CUE.people3 + 6} kind="fade" size={BASE} inline>들을 만나고,</T>
      </Row>
    </Box>
  ),
  // 04  내 능력만으로는 경험하지 못했을 일들을, 경험하고,
  4: (g) => (
    <Box x={X} y={Y}>
      <T g={g} at={cue(4, 0)} kind="wipe" size={BASE} color={SOFT}>내 능력만으로는</T>
      <T g={g} at={cue(4, 0, 0.36)} kind="wipe" size={BASE} style={gap}>경험하지 못했을 일들을</T>
      <Row style={gap}>
        <T g={g} at={CUE.exp4} kind="slam" size={100} {...K} inline origin="left bottom">경험</T>
        <T g={g} at={CUE.exp4 + 6} kind="fade" size={BASE} inline>하고,</T>
      </Row>
    </Box>
  ),
  // 05  다른 사람의 지식과 경험을 통해, 성장하고,
  5: (g) => (
    <Box x={X} y={Y}>
      <T g={g} at={cue(5, 0)} kind="blur" size={BASE} color={SOFT}>다른 사람의</T>
      <T g={g} at={cue(5, 0, 0.36)} kind="blur" size={BASE} style={gap}>지식과 경험을 통해</T>
      <Row style={gap}>
        <T g={g} at={CUE.grow5} kind="grow" size={100} {...K} inline origin="left bottom">성장</T>
        <T g={g} at={CUE.grow5 + 7} kind="fade" size={BASE} inline>하고,</T>
      </Row>
    </Box>
  ),
  // 06  조직이 쌓아온 신뢰 덕분에, 더 큰 기회를 얻는다.   — the lines climb like the stairs
  6: (g) => (
    <Box x={X} y={Y}>
      <T g={g} at={cue(6, 0)} kind="up" size={BASE}>조직이 쌓아온</T>
      <Row style={{ ...gap, marginLeft: 44 }}>
        <T g={g} at={CUE.trust6} kind="up" size={92} {...K} inline>신뢰</T>
        <T g={g} at={CUE.trust6 + 5} kind="fade" size={BASE} inline> 덕분에,</T>
      </Row>
      <Row style={{ ...gap, marginLeft: 88 }}>
        <T g={g} at={CUE.chance6} kind="up" size={BASE} inline>더 큰 </T>
        <T g={g} at={cue(6, 1, 0.26)} kind="grow" size={92} {...K} inline origin="left bottom">기회</T>
        <T g={g} at={cue(6, 1, 0.26) + 7} kind="fade" size={BASE} inline>를 얻는다.</T>
      </Row>
    </Box>
  ),
  // 07  그런데 나는, 내가 조직에 기여한 것만, 계산하고 있었다.   — slow
  7: (g) => (
    <>
      <Box x={X} y={Y}>
        <T g={g} at={cue(7, 0)} out={CUE.mine7} outDur={8} kind="slow" size={BASE} color={SOFT}>그런데 나는,</T>
      </Box>
      <Box x={X} y={Y}>
        <Row>
          <T g={g} at={CUE.mine7} kind="slow" size={BASE} {...K} inline>내가</T>
          <T g={g} at={CUE.mine7 + 6} kind="slow" size={BASE} inline> 조직에</T>
        </Row>
        <T g={g} at={cue(7, 1, 0.45)} kind="blur" size={92} {...K} style={gap}>기여한 것만</T>
        <T g={g} at={CUE.count7} kind="slow" size={BASE} color={SOFT} style={gap}>계산하고 있었다.</T>
      </Box>
    </>
  ),
  // 08  지금의 내 능력 중, 얼마나 많은 것이, 온전히 내 것이었을까?   — hangs from the window, which closes
  8: (g) => (
    <Box x={X} y={windowBottom(8, g) + WORDS.gap}>
      <T g={g} at={cue(8, 0)} kind="slow" size={BASE}>지금의 내 능력 중,</T>
      <T g={g} at={cue(8, 1)} kind="slow" size={BASE} style={gap}>얼마나 많은 것이</T>
      <Row style={gap}>
        <T g={g} at={CUE.whole8} kind="blur" size={90} {...K} inline>온전히 내 것</T>
        <T g={g} at={cue(8, 2, 0.5)} kind="slow" size={BASE} inline>이었을까?</T>
      </Row>
    </Box>
  ),
  // 09  조직은, 내가 능력을 제공하는 곳이기도 하지만, 내 능력을 만들어 준 곳이기도 하다.
  9: (g) => (
    <>
      <Box x={X} y={Y}>
        <T g={g} at={cue(9, 0)} out={CUE.made9} kind="rise" size={BASE} color={SOFT}>조직은</T>
        <T g={g} at={CUE.provide9} out={CUE.made9} kind="rise" size={BASE} style={gap}>내가 능력을</T>
        <T g={g} at={cue(9, 1, 0.28)} out={CUE.made9} kind="rise" size={BASE} style={gap}>제공하는 곳이기도 하지만,</T>
      </Box>
      <Box x={X} y={windowBottom(9, g) + WORDS.gap}>
        <T g={g} at={CUE.made9} kind="slam" size={104} {...K}>내 능력을</T>
        <T g={g} at={cue(9, 2, 0.26)} kind="slam" size={104} {...K} style={{ marginTop: 2 }}>만들어 준 곳</T>
        <T g={g} at={cue(9, 2, 0.66)} kind="fade" size={BASE} style={gap}>이기도 하다.</T>
      </Box>
    </>
  ),
  // 10  이제는, 내가 받은 기회만큼, / 누군가에게 기회를, 만들어 줄 차례다.   — two steps, centred
  10: (g) => (
    <>
      <Box x={WORDS.cx} y={Y + 10} align="center">
        <T g={g} at={CUE.now10} out={CUE.hands10} outDur={7} kind="blur" size={BASE} color={SOFT}>이제는</T>
        <Row style={gap}>
          <T g={g} at={CUE.got10} out={CUE.hands10} outDur={7} kind="up" size={70} inline>내가 받은 </T>
          <T g={g} at={CUE.got10} out={CUE.hands10} outDur={7} kind="up" size={70} {...K} inline>기회</T>
          <T g={g} at={CUE.got10} out={CUE.hands10} outDur={7} kind="up" size={70} inline>만큼,</T>
        </Row>
      </Box>
      <Box x={WORDS.cx} y={Y + 10} align="center">
        <Row>
          <T g={g} at={CUE.hands10} kind="blur" size={70} inline>누군가에게 </T>
          <T g={g} at={CUE.hands10 + 4} kind="blur" size={70} {...K} inline>기회</T>
          <T g={g} at={CUE.hands10 + 4} kind="blur" size={70} inline>를</T>
        </Row>
        <T g={g} at={CUE.turn10} kind="grow" size={98} {...K} origin="center bottom" style={{ marginTop: 10 }}>만들어 줄 차례다.</T>
      </Box>
    </>
  ),
};
