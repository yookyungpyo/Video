import layers from "./layers.json";
import scenes from "./scenes.json";
import timing from "./timing.json";

export type SceneTiming = { n: number; title: string; enter: string; from: number; to: number; cues: Record<string, number>; voice: Record<string, number[]>; words: Record<string, number[]>; lines: { cue: string; text: string }[] };
export type Part = { file: string; x: number; y: number; w: number; h: number; base?: number[]; top?: number };

export const TIMING = timing as unknown as { fps: number; totalFrames: number; scenes: SceneTiming[] };
/** the timing of scene n (1–13) */
export const T = (n: number) => TIMING.scenes[n - 1];
/** a part cut out of picture n: flame, glow, smoke, q1, q2, bulb, worry */
export const part = (n: number, name: string) => (layers as unknown as Record<string, Record<string, Part>>)[String(n)][name];
export const DIVIDER = (layers as unknown as Record<string, Record<string, { top: number; bottom: number }>>)["2"].divider;
/** the size of picture n as the film uses it (three times the storyboard cut) */
export const nat = (n: number) => { const s = scenes.scenes[n - 1]; return { w: s.srcW * scenes.up, h: s.srcH * scenes.up }; };
