// Data only — no animation here. The schedule (timing.json) is written by hand: there is no narration.
// Image facts (scenes.json) come from scripts/split_storyboard.py.
import timing from "./timing.json";
import scenes from "./scenes.json";

export type SceneTiming = { n: number; title: string; from: number; to: number };
export type SceneImage = { n: number; file: string; accent: string | null; accentBox: number[] | null; srcW: number; srcH: number; aspect: number; magnification: number };

export const TIMING = timing as unknown as { fps: number; totalFrames: number; scenes: SceneTiming[] };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
export const IMAGES: Record<number, SceneImage> = Object.fromEntries((scenes.scenes as SceneImage[]).map((s) => [s.n, s]));
/** moments the picture and the sound share (frames) */
export const CUE = timing.cues;
