import { SCENE_T, cue } from "../data";

// Frames the picture and the sound share (scripts/build_audio.py computes the same moments from the narration,
// in seconds). Everything follows the real voice.
const T = SCENE_T;
const len = (n: number) => T[n].to - T[n].from;
export const CUE = {
  reward1: cue(1, 1),                               // "보상받고 있을까?"
  already2: cue(2, 1),                              // "난 이미"
  benefit2: cue(2, 2),                              // "조직에서 많은 혜택을 …"
  people3: cue(3, 1),                               // "사람들을 만나고"
  click3: [cue(3, 1) - 8, cue(3, 1) + 10],          // two puzzle pieces go in
  rooms4: [0, 1, 2, 3].map((k) => T[4].from + Math.round((len(4) * k) / 4)),   // room after room
  exp4: cue(4, 1),                                  // "경험하고"
  grow5: cue(5, 1),                                 // "성장하고"
  trust6: cue(6, 0, 0.5),                           // "신뢰 덕분에"
  chance6: cue(6, 1),                               // "더 큰 기회를 얻는다"
  mine7: cue(7, 1),                                 // "내가 조직에 기여한 것만"
  count7: cue(7, 2) + 6,                            // "계산하고 있었다" (no pause before it: placed on the dip in the voice)
  lights8: [cue(8, 0), cue(8, 1), cue(8, 1, 0.55)], // the rooms in the head light up
  whole8: cue(8, 2),                                // "온전히 내 것이었을까?" — the camera pulls away
  outline8: cue(8, 2) + 9,                          // the outline of the head is there
  quiet8: T[8].voiceEnd + 4,                        // the question is over: silence
  provide9: cue(9, 1) + 6,                          // "내가 능력을 제공하는 곳이기도 하지만" (placed on the dip in the voice)
  made9: cue(9, 2),                                 // "내 능력을 만들어 준 곳" — the camera pulls away, everyone appears
  now10: cue(10, 0),
  got10: cue(10, 1),                                // "내가 받은 기회만큼"
  hands10: cue(10, 2),                              // "누군가에게 기회를" — the hands
  turn10: cue(10, 3),                               // "만들어 줄 차례다."
  fade: [T[10].voiceEnd + 62, T[10].to - 4],        // the last line stays two seconds, then everything fades
};
