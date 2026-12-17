import layers from "./layers.json";
import scenes from "./scenes.json";
import timeline from "./timeline.json";

export type Line = { text: string; at: number; size?: number; dim?: boolean };
export type Block = { from: number; to: number; size: number; lines: Line[] };
export type Scene = { n: number; num?: string; title: string; from: number; to: number; cues: Record<string, number>; caps: Block[] };
export type Part = { file: string; x: number; y: number; w: number; h: number; side?: number };

export const TL = timeline as unknown as { fps: number; totalFrames: number; scenes: Scene[] };
/** scene n (1–8) of the timeline */
export const S = (n: number) => TL.scenes[n - 1];
const L = layers as unknown as { "6": { plate: string; hands: Part[] }; "8": { plate: string; bars: number[][]; base: number } };
export const HANDS = L["6"].hands, PLATE6 = L["6"].plate, PLATE8 = L["8"].plate, BARS = L["8"].bars, BASE = L["8"].base;
/** the frames the four fingers come in (scene 6) */
export const FINGERS = (S(6).cues as unknown as { fingers: number[] }).fingers;
/** the size of picture n as the film uses it (three times the storyboard cut) */
export const nat = (n: number) => { const s = scenes.scenes[n - 1]; return { w: s.srcW * scenes.up, h: s.srcH * scenes.up }; };
