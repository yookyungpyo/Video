import layers from "./layers.json";
import scenes from "./scenes.json";
import timeline from "./timeline.json";

export type Line = { text: string; at: number; step: number };
export type Block = { from: number; to: number; size: number; yc: number; lh?: number; cx?: number; dark?: boolean; own?: boolean; lines: Line[] };
export type Scene = { n: number; pic: number; title: string; from: number; to: number; caps: Block[]; cues: Record<string, number> };
export type Part = { file: string; x: number; y: number; w: number; h: number };
export type Clock = { x: number; y: number; r: number; face: number[] };

export const TL = timeline as unknown as { fps: number; bpm: number; beat: number; totalFrames: number; scenes: Scene[] };
export const BEAT = TL.beat;
/** scene n (1–9) of the timeline */
export const S = (n: number) => TL.scenes[n - 1];
const L = layers as unknown as Record<string, Record<string, unknown>>;
/** the question marks of picture 1 */
export const MARKS = L["1"].marks as Part[];
/** the beam of the scale (picture 7) and the point it turns about */
export const BEAM = L["7"].beam as Part;
export const PIVOT = L["7"].pivot as number[];
/** picture n without its moving part */
export const plate = (n: number) => L[String(n)].plate as string;
/** a clock in picture n: centre (fractions of the picture), radius of the face (fraction of its width), colour of the face */
export const clock = (n: number, name: string) => L[String(n)][name] as Clock;
/** picture n as the film uses it (three times the storyboard cut): size, and the colours of its upper and lower edge */
export const nat = (n: number) => { const s = scenes.scenes[n - 1]; return { w: s.srcW * scenes.up, h: s.srcH * scenes.up, top: s.top, bottom: s.bottom }; };
