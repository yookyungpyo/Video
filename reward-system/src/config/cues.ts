import { SCENE_T, cue } from "../data";

// Frames the picture and the sound share (scripts/build_audio.py computes the same moments from the narration,
// in seconds). Everything follows the real voice.
const T = SCENE_T;
export const CUE = {
  why1: cue(1, 1),                         // "왜"
  again1: cue(1, 2),
  tip2: cue(2, 1),                         // "정확하지 않기" — the scale tips again
  pan3: cue(3, 1),                         // to the one who rests
  steps4: [0, 1, 2].map((k) => T[4].from + 3 + k * 18).filter((f) => f < cue(4, 1) - 7),   // heavy steps
  pan4: cue(4, 1),
  card5: cue(5, 1),                        // the first reward
  stop5: cue(5, 2) - 15,                   // the second, identical one: the music stops
  ask5: cue(5, 2),
  drop6: cue(6, 1) + 4,                    // the sentence falls
  land6: cue(6, 1) + 4 + 22,
  step7: 12,                               // one beat of the belt
  slam7: cue(7, 1) + 14,                   // "무엇에 보상하는지"
  staff8: cue(8, 1),
  system8: cue(8, 2),                      // "조직의 보상 체계"
  stamp9: cue(9, 0) + 33,                  // ✕ on "똑같이"
  fair9: cue(9, 1),
  check9: cue(9, 1) + 9,
  crack10: cue(10, 1),                     // "유능한 사람부터 무너지고"
  fall10: cue(10, 2),                      // "결국," — the building goes, the screen goes black
  last10: cue(10, 3),                      // "조직이 무너진다."
};
