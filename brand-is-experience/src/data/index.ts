import layers from "./layers.json";
import scenes from "./scenes.json";
import timeline from "./timeline.json";

export type Line = { text: string; at: number; step: number };
export type Scene = { n: number; title: string; from: number; to: number; size: number; caption: Line[]; cues: Record<string, number>; word?: string; rows?: string[][] };
export type Part = { file: string; x: number; y: number; w: number; h: number };
export type Card = { file: string; scene: number; rect: number[]; aspect: number };

export const TL = timeline as unknown as { fps: number; bpm: number; beat: number; totalFrames: number; scenes: Scene[] };
export const BEAT = TL.beat;
/** scene n (1–10) of the timeline */
export const S = (n: number) => TL.scenes[n - 1];
const L = layers as unknown as Record<string, Record<string, unknown>>;
/** a part cut out of picture n: mark (1), edge (2), objects (3) */
export const part = (n: number, name: string) => L[String(n)][name] as Part;
export const TILE = L["2"].centre as number[];
/** the four moments as pictures of their own: phone, barista, agent, cup */
export const CARDS = L.cards as Record<string, Card>;
/** the size of picture n as the film uses it (three times the storyboard cut) */
export const nat = (n: number) => { const s = scenes.scenes[n - 1]; return { w: s.srcW * scenes.up, h: s.srcH * scenes.up }; };
