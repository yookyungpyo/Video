import { SCENE_T, cue } from "../data";

// Frames the picture and the sound share (scripts/build_audio.py computes the same moments from the narration,
// in seconds). Everything follows the real voice.
const T = SCENE_T;
export const CUE = {
  who1: cue(1, 1),                         // "어떤 사람이"
  many2: cue(2, 2),                        // "수많은 사람을"
  jobs3: [0, 1, 2, 3].map((i) => cue(3, i)),   // 기획 / 정리 / 전달 / 관리
  icons4: [0, 1, 2, 3, 4].map((i) => T[4].from + Math.round((0.12 + i * 0.14) * 30)),   // the icons light up
  mid4: cue(4, 1),                         // "이러한 중간 과정을"
  squeeze4: cue(4, 2),                     // "점점 줄여가고 있다" — the words are pressed together
  more5: cue(5, 1),                        // "더 많은 것을"
  era5: cue(5, 2),
  core6: cue(6, 1),                        // "비즈니스의 본질"
  and7: cue(7, 1),                         // "그리고" — over to the seller
  sell7: cue(7, 2),
  connect7: T[7].voiceEnd - 10,            // the two halves click together
  split8: cue(8, 1),                       // "일을 나누기 위해 …"
  value8: cue(8, 2),                       // "가치를 만들기 위해"
  hire8: cue(8, 3),
  key9: cue(9, 1),                         // "만드는 사람."
  key10: cue(10, 1),                       // "선택하게 만드는 사람."
  two11: cue(11, 1),                       // "이 두 사람을 중심으로"
  last11: cue(11, 2),                      // "재편될 것이다."
};
