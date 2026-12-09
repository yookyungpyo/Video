// Data only — no animation here. timing.json is the hand-written schedule (scenes, cues, subtitle pieces);
// scenes.json (image facts, edge colours) is written by scripts/split_storyboard.py, layers.json by scripts/make_layers.py.
import timing from "./timing.json";
import scenes from "./scenes.json";
import layers from "./layers.json";

export type Line = { cue: string; text: string };
export type SceneTiming = { n: number; title: string; from: number; to: number; cues: Record<string, number>; lines: Line[] };
export type SceneImage = { n: number; file: string; srcW: number; srcH: number; aspect: number; top: string; bottom: string };
export type Cut = { file: string; x: number; y: number; w: number; h: number };

export const TIMING = timing as unknown as { fps: number; totalFrames: number; scenes: SceneTiming[] };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
export const IMAGES: Record<number, SceneImage> = Object.fromEntries((scenes.scenes as SceneImage[]).map((s) => [s.n, s]));
export const LAYERS = layers as unknown as { "1": { clock: Cut; marks: Cut[]; plate: string }; "3": { marks: Cut[]; plate: string }; "4": { pencil: Cut; plate: string }; "5": { plate: string; ghosts: [number, number] }; "8": { sun: Cut; plate: string } };
/** absolute frame of a cue of scene n */
export const cue = (n: number, name: string) => { const s = SCENE_T[n]; if (!(name in s.cues)) throw new Error(`scene ${n} has no cue "${name}"`); return s.from + s.cues[name]; };
/** subtitle piece i (0 = first) of scene n, in the approved wording */
export const line = (n: number, i: number) => SCENE_T[n].lines[i].text;
/** the scene on screen at frame g */
export const sceneAt = (g: number) => { let n = 1; for (const s of TIMING.scenes) if (g >= s.from) n = s.n; return n; };
/** every frame a "해." lands on */
export const HITS: number[] = TIMING.scenes.flatMap((s) => Object.entries(s.cues).filter(([k]) => k.startsWith("hae")).map(([, v]) => s.from + v));
