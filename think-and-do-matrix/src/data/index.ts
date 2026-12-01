// Data only. Narration text lives in script.json, timings in timing.json (built by scripts/build_audio.py from
// the real narration).
import timing from "./timing.json";

export type Chunk = { start: number; end: number; text: string };
export type SceneTiming = { n: number; from: number; to: number; voice: boolean; voiceEnd: number; chunks: Chunk[] };
export const TIMING = timing as unknown as { totalFrames: number; targetFrames: number; scenes: SceneTiming[]; overflowSeconds: number; voiced: number[] };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
/** the scene on screen at frame g */
export const sceneAt = (g: number) => { let n = 1; for (const s of TIMING.scenes) if (g >= s.from) n = s.n; return n; };
/** frame at which narration phrase i of scene n starts */
export const cue = (n: number, i = 0) => SCENE_T[n].chunks[i].start;
