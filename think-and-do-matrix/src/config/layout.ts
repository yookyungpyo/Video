import { spring } from "remotion";
import { SCENE_T } from "../data";
import { CARD, DOCK, FPS } from "../theme";

const MOVE = 20;        // frames a move takes — the spring is fitted to end exactly then, so there is no drifting tail
/** 0 = the matrix in the middle of the screen (hook, ending) · 1 = docked in the upper half (the four types) */
export const dockAt = (g: number) => {
  const cfg = { damping: 18, stiffness: 120, mass: 0.9 };
  const up = spring({ frame: g - (SCENE_T[2].from - 4), fps: FPS, config: cfg, durationInFrames: MOVE });
  const down = spring({ frame: g - (SCENE_T[6].from - 4), fps: FPS, config: cfg, durationInFrames: MOVE });
  const d = up - down;
  return d > 0.9995 ? 1 : d < 0.0005 ? 0 : d;
};
/** CSS transform of the whole matrix (origin: top-left of the frame) for a dock value */
export const matrixTransform = (d: number) => {
  const s = 1 + (DOCK.s - 1) * d;
  const x = CARD.x + (DOCK.x - CARD.x) * d - CARD.x * s;
  const y = CARD.y + (DOCK.y - CARD.y) * d - CARD.y * s;
  return `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(5)})`;
};
/** frames in which the matrix is fully docked and nothing about its place changes */
export const DOCKED: [number, number] = [SCENE_T[2].from - 4 + MOVE + 2, SCENE_T[6].from - 6];
