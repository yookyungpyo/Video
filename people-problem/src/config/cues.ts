import { SCENE_T, cue } from "../data";

// Frames the picture and the sound design share (scripts/build_audio.py computes the same moments from the
// narration, in seconds). Everything here follows the real voice — nothing is typed in by hand.
const T = SCENE_T;
export const CUE = {
  impact1: cue(1, 0),                      // "조직의 문제를" — the hit lands 6 frames later
  freeze2: T[2].voiceEnd + 2,              // freeze frame after "…사람의 문제가 있다."
  hits4: [cue(4, 0), cue(4, 1), cue(4, 2)],// 제도 / 원칙 / 기준
  ask4: cue(4, 3),                         // "해결될까?"
  freeze4: cue(4, 3) + 4,
  step5: 12,                               // one step of the machine, frames
  stop5: cue(5, 1) - 3,                    // the camera stops dead just before "마음까지"
  glitch7: cue(7, 2) - 13,                 // the gears jam in the pause between the two sentences
  leader7: cue(7, 2),                      // "그런데 리더는"
  solve7: cue(7, 4),                       // "이 문제를 해결해야 한다."
  word8: cue(8, 0),                        // "도대체" — after the silence
  ask8: cue(8, 1),
};
