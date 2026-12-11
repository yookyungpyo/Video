// Data only — no animation here. timing.json is generated from the narration by scripts/build_audio.py;
// scenes.json (image facts, edge colours) by scripts/split_storyboard.py, layers.json by scripts/make_layers.py.
import timing from "./timing.json";
import scenes from "./scenes.json";
import layers from "./layers.json";

export type Enter = "cut" | "zoom" | "rise" | "iris" | "slide" | "glitch" | "order" | "light";
export type Line = { cue: string; text: string; join?: boolean };
export type SceneTiming = { n: number; title: string; enter: Enter; from: number; to: number; cues: Record<string, number>; voice: Record<string, [number, number]>; words: Record<string, number[]>; lines: Line[] };
export type SceneImage = { n: number; file: string; srcW: number; srcH: number; aspect: number; top: string[]; bottom: string[] };
export type Cut = { file: string; x: number; y: number; w: number; h: number; pw: number; ph: number };

export const TIMING = timing as unknown as { fps: number; totalFrames: number; scenes: SceneTiming[]; ending: string[] };
export const SCENE_T: Record<number, SceneTiming> = Object.fromEntries(TIMING.scenes.map((s) => [s.n, s]));
export const IMAGES: Record<number, SceneImage> = Object.fromEntries((scenes.scenes as SceneImage[]).map((s) => [s.n, s]));
export const LAYERS = layers as unknown as Record<string, { bg?: string; plate?: string; cuts: Record<string, Cut> }>;
/** absolute frame of a cue of scene n (a line's cue = the frame the narrator starts it) */
export const cue = (n: number, name: string) => { const s = SCENE_T[n]; if (!(name in s.cues)) throw new Error(`scene ${n} has no cue "${name}"`); return s.from + s.cues[name]; };
/** absolute frame at which the narrator starts word i (0 = first) of a line */
export const word = (n: number, line: string, i: number) => { const s = SCENE_T[n]; const w = s.words[line]; if (!w || i >= w.length) throw new Error(`scene ${n}, line ${line} has no word ${i}`); return s.from + w[i]; };
/** the scene on screen at frame g */
export const sceneAt = (g: number) => { let n = 1; for (const s of TIMING.scenes) if (g >= s.from) n = s.n; return n; };
/** the narration of a scene as subtitle pages: a line marked `join` is shown together with the one before */
export const pages = (n: number, hide: string[] = []) => {
  const s = SCENE_T[n];
  const out: { from: number; to: number; segs: { text: string; at: number }[] }[] = [];
  for (const l of s.lines) {
    if (hide.includes(l.cue)) { if (out.length) out[out.length - 1].to = Math.min(out[out.length - 1].to, s.from + s.cues[l.cue] - 4); continue; }
    const at = s.from + s.cues[l.cue];
    if (l.join && out.length) {
      const p = out[out.length - 1], last = p.segs[p.segs.length - 1].text;
      p.segs.push({ text: (last.endsWith("\n") ? "" : " ") + l.text, at });
    } else {
      if (out.length) out[out.length - 1].to = Math.min(out[out.length - 1].to, at);
      out.push({ from: at, to: s.to, segs: [{ text: l.text, at }] });
    }
  }
  return out;
};
/** mean of the colours along the top edge of a picture */
export const topTone = (n: number) => {
  const c = IMAGES[n].top.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const m = [0, 1, 2].map((k) => Math.round(c.reduce((a, b) => a + b[k], 0) / c.length));
  return `rgb(${m.join(",")})`;
};
