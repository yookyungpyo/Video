import layers from "./layers.json";
import scenes from "./scenes.json";
import timeline from "./timeline.json";

export type Line = { text: string; at: number; step: number };
export type Scene = { n: number; title: string; from: number; to: number; size: number; caption: Line[]; cues: Record<string, number> };
export type Part = { file: string; x: number; y: number; w: number; h: number };
export type CrackDef = { x: number; y: number; angle: number; stages: number[][] };

export const TL = timeline as unknown as { fps: number; bpm: number; beat: number; totalFrames: number; freeze: number[]; scenes: Scene[]; cracks: CrackDef[] };
export const BEAT = TL.beat;
/** scene n (1–7) of the timeline */
export const S = (n: number) => TL.scenes[n - 1];
const L = layers as unknown as Record<string, Record<string, unknown>>;
/** a part of picture n: cracks (1), fg (1, 2, 6, 7) */
export const part = (n: number, name: string) => L[String(n)][name] as Part;
/** picture n with the figure in front painted out */
export const plate = (n: number) => L[String(n)].plate as string;
/** the windows of scene 7 with the light off, from the top of the building down */
export const LIGHTS = L["7"].lights as Part[];
/** the size of picture n as the film uses it (three times the storyboard cut) */
export const nat = (n: number) => { const s = scenes.scenes[n - 1]; return { w: s.srcW * scenes.up, h: s.srcH * scenes.up }; };
/** Scene 3 stands still for a moment: the time everything that moves by itself runs on (it stops between the two frames). */
export const warp = (g: number) => (g < TL.freeze[0] ? g : g < TL.freeze[1] ? TL.freeze[0] : g - (TL.freeze[1] - TL.freeze[0]));
