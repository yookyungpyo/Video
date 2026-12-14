import cues from "./cues.json";
import timeline from "./timeline.json";

export type CutData = { cut: number; scene: string; start_frame: number; duration_frames: number; narration: string; original_mapping: string[]; production_mode: string; status: string };
export const TL = timeline as unknown as CutData[];
export const TOTAL = TL.reduce((v, c) => Math.max(v, c.start_frame + c.duration_frames), 0);
/** cut n (1–42): where it starts, how long it is, its narration */
export const C = (n: number) => { const c = TL[n - 1]; return { start: c.start_frame, dur: c.duration_frames, end: c.start_frame + c.duration_frames, text: c.narration, scene: c.scene }; };
/** the cut on screen at frame g */
export const cutAt = (g: number) => TL.find((c) => g >= c.start_frame && g < c.start_frame + c.duration_frames) ?? TL[TL.length - 1];
/** the frames (inside cut n) of a shared moment */
export const K = (n: number, name: string): number[] => ((cues as unknown as Record<string, Record<string, number[]>>)[String(n)]?.[name] ?? []);

/** The six steps of the bar. The original flow page (A-5P) was not supplied; these names follow the six verbs of the
 *  closing scene (찾고 · 준비하고 · 제안하고 · 검토하고 · 챙기고 · 점검합니다) — to be confirmed. */
export const STAGES = ["고객 발굴", "상담 준비", "상담·제안", "심사·협의", "서류·실행", "사후관리"];
export const VERBS = ["찾고", "준비하고", "제안하고", "검토하고", "챙기고", "점검합니다"];
/** which step a scene belongs to (−1: none yet, 6: all done) */
export const stageOf = (scene: string) => ({ SC01: -1, SC02: 0, SC03: 1, SC04: 2, SC05: 3, SC06: 3, SC07: 4, SC08: 5, SC09: 6 } as Record<string, number>)[scene];
