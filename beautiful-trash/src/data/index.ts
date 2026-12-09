// Data only — no animation here. timing.json is generated from the narration by scripts/build_audio.py (scenes, cues, subtitle lines);
// scenes.json (image facts) is written by scripts/split_storyboard.py.
import timing from "./timing.json";
import scenes from "./scenes.json";

export type Enter = "light" | "sweep" | "wipe" | "focus" | "cut";
export type Line = { cue: string; text: string };
export type SceneTiming = { n: number; title: string; enter: Enter; from: number; to: number; cues: Record<string, number>; voice?: Record<string, [number, number]>; lines: Line[] };
export type SceneImage = { n: number; file: string; fg: string | null; plate: string | null; srcW: number; srcH: number; aspect: number };

export const TIMING = timing as unknown as { fps: number; totalFrames: number; scenes: SceneTiming[] };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
export const IMAGES: Record<number, SceneImage> = Object.fromEntries((scenes.scenes as SceneImage[]).map((s) => [s.n, s]));
/** absolute frame of a cue of scene n */
export const cue = (n: number, name: string) => { const s = SCENE_T[n]; if (!(name in s.cues)) throw new Error(`scene ${n} has no cue "${name}"`); return s.from + s.cues[name]; };
/** subtitle line i (0 = first) of scene n, in the approved wording */
export const line = (n: number, i: number) => SCENE_T[n].lines[i].text;
/** the scene on screen at frame g */
export const sceneAt = (g: number) => { let n = 1; for (const s of TIMING.scenes) if (g >= s.from) n = s.n; return n; };
