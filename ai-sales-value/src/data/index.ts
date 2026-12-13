import layers from "./layers.json";
import scenes from "./scenes.json";
import timeline from "./timeline.json";
import voice from "./voice.json";

export type Line = { text: string; at: number; step: number };
export type Scene = { n: number; title: string; from: number; to: number; size: number; caption: Line[]; cues: Record<string, number>; words?: string[] };
export type Part = { file: string; x: number; y: number; w: number; h: number };

export const TL = timeline as unknown as { fps: number; bpm: number; beat: number; totalFrames: number; scenes: Scene[] };
export const BEAT = TL.beat;
/** the frame the narrator starts each word of scene n, line by line (made by scripts/build_audio.py) */
export const spoken = (n: number) => (voice.lines as unknown as Record<string, number[][]>)[String(n)];
/** scene n (1–5) of the timeline */
export const S = (n: number) => TL.scenes[n - 1];
const L = layers as unknown as Record<string, Record<string, unknown>>;
/** a part cut out of picture n: rays, light */
export const part = (n: number, name: string) => L[String(n)][name] as Part;
/** points of picture n (fractions): the connection points of scenes 1 and 2, the bubbles of scene 5 */
export const points = (n: number, name = "points") => L[String(n)][name] as number[][];
/** the size of picture n as the film uses it (three times the storyboard cut) */
export const nat = (n: number) => { const s = scenes.scenes[n - 1]; return { w: s.srcW * scenes.up, h: s.srcH * scenes.up }; };
