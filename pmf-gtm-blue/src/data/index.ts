// Data only — no animation here. The schedule (timing.json) and the subtitles are generated from the narration by
// scripts/build_audio.py; image facts (scenes.json) by scripts/split_storyboard.py.
import timing from "./timing.json";
import scenes from "./scenes.json";

export type Word = { text: string; frame: number };
export type Chunk = { text: string; from: number; to: number; word: number };
export type Enter = "cut" | "wipe" | "focus" | "sweep";
export type SceneTiming = { n: number; title: string; enter: Enter; from: number; to: number; voice: number; voiceEnd: number; words: Word[]; chunks: Chunk[] };
export type EndTiming = { from: number; lines: { text: string; frame: number }[]; clear: number; join: number };
export type SceneImage = { n: number; file: string; fg: string | null; plate: string | null; srcW: number; srcH: number; aspect: number };

export const TIMING = timing as unknown as { fps: number; bpm: number; totalFrames: number; scenes: SceneTiming[]; end: EndTiming };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
export const IMAGES: Record<number, SceneImage> = Object.fromEntries((scenes.scenes as SceneImage[]).map((s) => [s.n, s]));
export const END = TIMING.end;
export const LAST = TIMING.scenes.length;
/** frame the narrator says word i (0 = first) of scene n */
export const word = (n: number, i: number) => { const w = SCENE_T[n].words; return w[Math.min(i, w.length - 1)].frame; };
/** the scene on screen at frame g */
export const sceneAt = (g: number) => { let n = 1; for (const s of TIMING.scenes) if (g >= s.from) n = s.n; return n; };
