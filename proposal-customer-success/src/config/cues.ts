import { END, SCENE_T } from "../data";

// Frames the picture and the sound share (scripts/build_audio.py computes the same moments, in seconds).
// hit = the frame the narrator starts the key sentence of a scene — riser, impact and brass are on it.
const T = SCENE_T;
export const HIT: Record<number, number> = Object.fromEntries(Object.values(T).map((s) => [s.n, s.hit]));
/** a moment between the cut into scene n and its hit (0 = the cut, 1 = the hit) */
const part = (n: number, f: number) => Math.round(T[n].from + (T[n].hit - T[n].from) * f);
export const CUE = {
  ask1: T[1].hit,                                              // "무엇일까?"
  blocks2: [0.14, 0.36, 0.58].map((f) => part(2, f)),          // the three blocks light up
  checks3: [0.14, 0.36, 0.58].map((f) => part(3, f)),          // the three boxes are ticked
  road4: T[4].hit - 24,                                        // the camera sets off along the road
  snap5: part(5, 0.55),                                        // the puzzle piece goes in
  end: END,                                                    // from · line ("우리의 역량이 아니라,") · hit ("고객의 성공을 팔아라.") · english
};
