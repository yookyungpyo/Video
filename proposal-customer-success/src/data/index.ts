// Data only — no animation here. The schedule (timing.json) is generated from the narration by
// scripts/build_audio.py; image facts (scenes.json) by scripts/split-storyboard.mjs.
import timing from "./timing.json";
import scenes from "./scenes.json";

export type Word = { text: string; frame: number };
/** voice = the narrator starts the scene · hit = the first word of the key sentence · words = the key sentence, word by word */
export type SceneTiming = { n: number; title: string; from: number; to: number; voice: number; hit: number; voiceEnd: number; words: Word[] };
export type EndTiming = { from: number; line: number; hit: number; english: number; voiceEnd: number; words: Word[] };
export type SceneImage = { n: number; file: string; srcW: number; srcH: number; aspect: number; source: string; magnification: number; topEdge: string[]; bottomEdge: string[] };

export const TIMING = timing as unknown as { fps: number; bpm: number; totalFrames: number; scenes: SceneTiming[]; end: EndTiming };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
export const IMAGES: Record<number, SceneImage> = Object.fromEntries((scenes.scenes as SceneImage[]).map((s) => [s.n, s]));
export const END = TIMING.end;
/** one beat of the music, in frames */
export const BEAT = Math.round((60 / TIMING.bpm) * TIMING.fps);
/** the scene on screen at frame g */
export const sceneAt = (g: number) => { let n = 1; for (const s of TIMING.scenes) if (g >= s.from) n = s.n; return n; };
/** frame the narrator says word i of the key sentence of scene n (0 = its first word, the hit) */
export const word = (n: number, i: number) => { const w = SCENE_T[n].words; return w[Math.min(i, w.length - 1)].frame; };
