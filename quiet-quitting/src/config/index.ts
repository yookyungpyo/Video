import raw from "./timeline.json";
import sizes from "./layers.json";
import voice from "./voice.json";
import { FPS } from "../theme";

export type Key = { t: number; z: number; x: number; y: number; ox?: number; oy?: number; bg?: number; fg?: number; rx?: number; ease?: string; cut?: boolean };
export type Line = {
  text: string; size: number; at: number; y: number; x?: number; align?: "left" | "center"; weight?: number; color?: "white" | "red" | "gray";
  anim?: "rise" | "slam" | "track" | "fade"; step?: number; font?: "en"; track?: number; emSize?: number; emColor?: "white" | "red" | "gray";
  spoken?: boolean; drift?: { dx: number; dy: number; t0: number; t1: number }; then?: { at: number; y: number; scale: number; color?: "white" | "red" | "gray" };
};
export type Captions = { align: "left" | "center"; x?: number; out: number; scrim?: { y0: number; y1: number; a: number; at?: number }; lines: Line[] };
export type Scene = { n: number; from: number; to: number; name: string; camera: Key[]; captions: Captions };

export const TL = raw as unknown as { fps: number; intensity: Record<string, number>; audio: { bgm: string; sfx: string; voice: string; bgmVolume: number; sfxVolume: number }; voice: { volume: number; duckBgm: number; duckSfx: number; attack: number; release: number }; cues: Record<string, number | number[]>; scenes: Scene[] };
export const INT = TL.intensity;
/** the narration: when every caption word is spoken (seconds from its scene start, per caption line) and the spans of speech (seconds of the film) — written by scripts/build_voice.py */
export const VOICE = voice as unknown as { spans: [number, number][]; scenes: Record<string, (number[] | null)[]> };
/** 0 … 1: how much somebody is speaking at second t (music and effects make room by this much) */
export const speaking = (t: number) => {
  let e = 0;
  for (const [a, b] of VOICE.spans) e = Math.max(e, Math.min(1, Math.max(0, (t - a) / TL.voice.attack)) * Math.min(1, Math.max(0, (b + TL.voice.release - t) / TL.voice.release)));
  return e;
};
export const SIZE = sizes as Record<string, { w: number; h: number }>;
export const S = (n: number) => TL.scenes[n - 1];
/** seconds → frames */
export const fr = (s: number) => Math.round(s * FPS);
export const START = (n: number) => fr(S(n).from);
export const END = (n: number) => fr(S(n).to);
/** seconds since the scene began (may be negative during a pre-roll) */
export const local = (n: number, f: number) => (f - START(n)) / FPS;
/** a cue of the timeline, in seconds */
export const cue = (name: string) => TL.cues[name] as number;
export const cues = (name: string) => TL.cues[name] as number[];
export const TOTAL = END(TL.scenes.length);
