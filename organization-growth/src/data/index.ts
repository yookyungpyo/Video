// Data only — no animation here. Narration text and caption markup live in script.json, timings in timing.json
// (built by scripts/build_audio.py from the real narration), image facts in scenes.json (scripts/split-storyboard.mjs).
import script from "./script.json";
import timing from "./timing.json";
import scenes from "./scenes.json";

export type Chunk = { start: number; end: number; text: string };
export type SceneTiming = { n: number; from: number; to: number; voice: boolean; voiceEnd: number; chunks: Chunk[] };
export type SceneImage = { n: number; file: string; srcW: number; srcH: number; aspect: number; source: string; magnification: number; topEdge: string[]; bottomEdge: string[] };
export type ScriptChunk = { text: string; page?: number; join?: boolean };

export const SCRIPT = script as unknown as { title: string; scenes: { n: number; title: string; chunks: ScriptChunk[] }[] };
export const TIMING = timing as unknown as { totalFrames: number; targetFrames: number; scenes: SceneTiming[]; overflowSeconds: number; voiced: number[] };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
export const IMAGES: Record<number, SceneImage> = Object.fromEntries((scenes.scenes as SceneImage[]).map((s) => [s.n, s]));
export const LAST = TIMING.scenes[TIMING.scenes.length - 1].n;
/** the scene on screen at frame g */
export const sceneAt = (g: number) => { let n = 1; for (const s of TIMING.scenes) if (g >= s.from) n = s.n; return n; };
/**
 * Frame at which narration phrase i of scene n is spoken; `part` (0–1) moves on into that phrase
 * (0.5 = halfway to the next phrase, or to the end of the voice for the last one).
 */
export const cue = (n: number, i: number, part = 0) => {
  const t = SCENE_T[n];
  const a = t.chunks[i].start;
  const b = i + 1 < t.chunks.length ? t.chunks[i + 1].start : t.voiceEnd;
  return Math.round(a + (b - a) * part);
};
/** true when every scene has its narration — otherwise the timing is provisional and the film is not final */
export const VOICE_SYNCED = TIMING.voiced.length === TIMING.scenes.length;
