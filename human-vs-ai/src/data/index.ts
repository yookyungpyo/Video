// Data only — no animation here. timing.json is generated from the narration by scripts/build_audio.py;
// scenes.json (image facts, edge colours) by scripts/split_storyboard.py, layers.json by scripts/make_layers.py.
import timing from "./timing.json";
import scenes from "./scenes.json";
import layers from "./layers.json";

export type Enter = "cut" | "slide" | "slideUp" | "match" | "zoom" | "light" | "scale";
export type Line = { cue: string; text: string };
export type SceneTiming = { n: number; title: string; enter: Enter; from: number; to: number; cues: Record<string, number>; voice: Record<string, [number, number]>; lines: Line[] };
export type SceneImage = { n: number; file: string; srcW: number; srcH: number; aspect: number; top: string[]; bottom: string[] };
export type Cut = { file: string; x: number; y: number; w: number; h: number };

export const TIMING = timing as unknown as { fps: number; totalFrames: number; scenes: SceneTiming[] };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
export const IMAGES: Record<number, SceneImage> = Object.fromEntries((scenes.scenes as SceneImage[]).map((s) => [s.n, s]));
export const LAYERS = layers as unknown as Record<string, { marks: Cut[]; plate: string }>;
/** absolute frame of a cue of scene n */
export const cue = (n: number, name: string) => { const s = SCENE_T[n]; if (!(name in s.cues)) throw new Error(`scene ${n} has no cue "${name}"`); return s.from + s.cues[name]; };
/** subtitle line i (0 = first) of scene n, in the approved wording (with its {…} markup) */
export const line = (n: number, i: number) => SCENE_T[n].lines[i].text;
/** a line with a key word: what comes before {…}, the key word, what comes after */
export const keyOf = (text: string) => { const m = text.match(/^(.*)\{(.*)\}(.*)$/s); return m ? { before: m[1], key: m[2], after: m[3] } : { before: text, key: "", after: "" }; };
/** the scene on screen at frame g */
export const sceneAt = (g: number) => { let n = 1; for (const s of TIMING.scenes) if (g >= s.from) n = s.n; return n; };
