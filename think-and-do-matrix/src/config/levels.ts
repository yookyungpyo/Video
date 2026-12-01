import { SCENE_T, sceneAt } from "../data";
import { QuadId, easeOut, ramp } from "../theme";
import { CUE, focusAt } from "./cues";

const DIM = 0.34;       // a quadrant that is not being explained: darker, never gone
const GHOST = 0.16;     // a name that has not arrived yet (hook)

/** Brightness (0–1) of a quadrant's label at frame g. */
export const levelOf = (id: QuadId, g: number): number => {
  const n = sceneAt(g);
  if (n === 1) return GHOST + (1 - GHOST) * ramp(g, CUE.names1[id], CUE.names1[id] + 8, easeOut);
  const now = focusAt(g) === id ? 1 : n === 6 ? 0.28 : DIM;
  const before = n === 2 ? 1 : focusAt(SCENE_T[n].from - 1) === id ? 1 : DIM;
  return before + (now - before) * ramp(g, SCENE_T[n].from, SCENE_T[n].from + 9, easeOut);
};
