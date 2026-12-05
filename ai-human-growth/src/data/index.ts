// Data only — no animation here. The schedule (timing.json) is written by hand; the narration is fitted into it by
// scripts/build_audio.py, which writes where every phrase and word ended up (voice.json).
// Image facts (scenes.json) come from scripts/split_storyboard.py.
import timing from "./timing.json";
import scenes from "./scenes.json";
import voice from "./voice.json";

export type SceneTiming = { n: number; title: string; from: number; to: number };
export type SceneImage = { n: number; file: string; accent: string | null; accentBox: number[] | null; srcW: number; srcH: number; aspect: number; magnification: number };

export const TIMING = timing as unknown as { fps: number; totalFrames: number; scenes: SceneTiming[] };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
export const IMAGES: Record<number, SceneImage> = Object.fromEntries((scenes.scenes as SceneImage[]).map((s) => [s.n, s]));
/** moments the picture and the sound share (frames); a few follow the voice (voice.json) */
export const CUE = { ...timing.cues, ...(voice.cues as Partial<typeof timing.cues>) } as typeof timing.cues;
/** frame the narrator says word i (0 = first) of phrase p (1 = first; see src/data/script.json) */
export const say = (p: number, i = 0) => { const w = voice.phrases[p - 1].words; return w[Math.min(i, w.length - 1)].frame; };
