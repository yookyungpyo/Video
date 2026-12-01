import { SCENE_T, cue, sceneAt } from "../data";
import { QuadId } from "../theme";

// Frames the picture and the sound share (scripts/build_audio.py computes the same moments from the narration,
// in seconds). Every effect below is tied to the real voice — nothing is typed in by hand.
const T = SCENE_T;
export const CUE = {
  // S1: the four names arrive one after another (in the order they are explained)
  names1: { WATCHERS: T[1].from + 8, THINKERS: T[1].from + 26, ACTERS: T[1].from + 44, DOERS: T[1].from + 62 } as Record<QuadId, number>,
  // S2: time stops in the middle of the sentence ("… 행동도 하지 않는")
  start2: T[2].from,
  freeze2: cue(2) + Math.round(0.6 * (T[2].voiceEnd - cue(2))),
  tick2: 8,                                  // frames between two ticks of the clock
  // S3: the progress climbs to 99 % in 46 frames, falls back, and starts again every 56 frames
  start3: T[3].from + 6,
  round3: 56,
  climb3: 46,
  // S4: collisions
  hits4: [18, 44, 70, 96, 122].map((k) => T[4].from + k).filter((f) => f < T[4].to - 14),
  // S5: everything locks together just after the sentence ends; a short slow motion follows
  start5: T[5].from,
  done5: T[5].voiceEnd + 5,
  slow5: 16,
  // S6: THINK flows, then DO, then both run into DOERS and meet
  think6: cue(6, 0),
  do6: cue(6, 1),
  in6: cue(6, 2),
  meet6: cue(6, 2) + 22,
};
/** the quadrant being explained at frame g ("ALL" during the hook) */
export const focusAt = (g: number): QuadId | "ALL" => (["ALL", "WATCHERS", "THINKERS", "ACTERS", "DOERS", "DOERS"] as const)[sceneAt(g) - 1];
/** frame at which a quadrant becomes / stops being the one explained */
export const SPAN: Record<QuadId, [number, number]> = {
  WATCHERS: [T[2].from, T[2].to], THINKERS: [T[3].from, T[3].to], ACTERS: [T[4].from, T[4].to], DOERS: [T[5].from, T[6].to + 1],
};
