// Data only — no animation here. The schedule is in timing.json (written by hand: there is no narration),
// image facts in scenes.json (scripts/split-storyboard.mjs).
import timing from "./timing.json";
import scenes from "./scenes.json";

export type SceneTiming = { n: number; title: string; from: number; to: number; hit: number };
export type SceneImage = { n: number; file: string; srcW: number; srcH: number; aspect: number; source: string; magnification: number; topEdge: string[]; bottomEdge: string[] };

export const TIMING = timing as unknown as { fps: number; bpm: number; totalFrames: number; scenes: SceneTiming[]; end: { from: number; line: number; hit: number; english: number } };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
export const IMAGES: Record<number, SceneImage> = Object.fromEntries((scenes.scenes as SceneImage[]).map((s) => [s.n, s]));
export const END = TIMING.end;
/** one beat of the music, in frames */
export const BEAT = Math.round((60 / TIMING.bpm) * TIMING.fps);
/** the scene on screen at frame g */
export const sceneAt = (g: number) => { let n = 1; for (const s of TIMING.scenes) if (g >= s.from) n = s.n; return n; };
