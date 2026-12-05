import { BEAT, END, SCENE_T } from "../data";

// Frames the picture and the sound share (scripts/build_audio.py computes the same moments from timing.json,
// in seconds). hit = the frame the key sentence of a scene lands on — riser, impact and brass are on it.
const T = SCENE_T;
export const HIT: Record<number, number> = Object.fromEntries(Object.values(T).map((s) => [s.n, s.hit]));
export const CUE = {
  ask1: T[1].hit,                                              // "무엇일까?"
  blocks2: [1, 2, 3].map((k) => T[2].from + k * BEAT),         // the three blocks, one per beat
  checks3: [0, 1, 2].map((k) => T[3].from + 12 + k * BEAT),    // the three boxes are ticked
  road4: T[4].from + 51,                                       // the camera sets off along the road
  snap5: T[5].from + 3 * BEAT,                                 // the puzzle piece goes in
  end: END,                                                    // from · line ("우리의 역량이 아니라,") · hit ("고객의 성공을 팔아라.") · english
};
