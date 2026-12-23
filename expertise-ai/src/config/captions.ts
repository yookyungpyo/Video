import { CUE, SCENES } from "./timeline";
import type { Tone } from "./designTokens";

/** One line of type.  text: {…} marks the key word(s) — drawn with emSize / emTone / emFont.
 *  at / out: frames of the film.  y: middle of the line.  x: left edge for left-aligned lines.
 *  anim: rise (masked slide, calm) · slam (scale impact) · pop (letters spring up one after the other) ·
 *        stop (arrives, judders and halts — a machine stopping) · type (letter by letter) · fade */
export type Line = {
  text: string; at: number; out: number; y: number; size: number; tone: Tone; anim?: "rise" | "slam" | "pop" | "stop" | "type" | "fade";
  align?: "left" | "center"; x?: number; weight?: number; emSize?: number; emTone?: Tone; emFont?: "en"; font?: "en"; step?: number; bar?: Tone; cut?: boolean;   // cut: leaves on a hard cut (no fade)
};

const s = (n: number) => SCENES[n];

/** The captions of the film, scene by scene.  (The giant words — NO LEVERAGE, AI SLOP, SLOP, LEVERAGE — are
 *  objects of their scenes: they fall, crumple and collapse there.) */
export const CAPTIONS: Line[] = [
  // 01 — AI 시대, 두 종류의 사람이 위험해지고 있다.
  { text: "AI 시대,", at: 13, out: 78, y: 425, size: 84, tone: "white", anim: "rise" },
  { text: "{두 종류}의 사람이", at: CUE.two, out: 78, y: 560, size: 84, emSize: 150, tone: "white", anim: "slam" },
  { text: "{위험}해지고 있다.", at: CUE.danger, out: 78, y: 715, size: 84, emSize: 150, tone: "white", anim: "slam" },
  // 02 — 업무는 잘하는데 AI를 못하는 사람.
  { text: "업무는 잘하는데", at: 98, out: s(2).to - 8, y: 420, size: 84, tone: "ink", anim: "rise", align: "left", step: 4 },
  { text: "{AI를 못하는} 사람.", at: CUE.stop2, out: s(2).to - 8, y: 545, size: 84, emSize: 114, emTone: "blue", tone: "ink", anim: "stop", align: "left" },
  // 03 — 주로 시니어가 빠지기 쉬운 함정이다.
  { text: "주로 {시니어}가", at: 200, out: s(3).to - 9, y: 415, size: 84, tone: "white", emTone: "ink", anim: "rise", align: "left", step: 4 },
  { text: "빠지기 쉬운", at: 215, out: s(3).to - 9, y: 520, size: 84, tone: "white", anim: "rise", align: "left", step: 4 },
  { text: "{함정}이다.", at: 230, out: s(3).to - 9, y: 660, size: 84, emSize: 150, tone: "white", anim: "slam", align: "left" },
  // 04 — 전문성은 있지만, 레버리지가 없다.
  { text: "{전문성}은 있지만,", at: 292, out: s(4).to - 9, y: 420, size: 84, tone: "ink", emTone: "blue", anim: "rise", step: 4 },
  { text: "레버리지가 {없다}.", at: 315, out: s(4).to - 9, y: 535, size: 84, emSize: 120, tone: "ink", anim: "slam" },
  // 05 — 반대로, 업무는 못하는데 AI를 잘하는 사람.
  { text: "반대로, 업무는 못하는데", at: 396, out: s(5).to - 9, y: 405, size: 72, tone: "white", anim: "rise", align: "left", step: 3 },
  { text: "{AI를 잘하는} 사람.", at: CUE.pop5, out: s(5).to - 9, y: 520, size: 84, emSize: 114, emTone: "ink", tone: "white", anim: "pop", align: "left" },
  // 06 — 주로 주니어가 빠지기 쉬운 함정이다.
  { text: "주로 {주니어}가", at: 500, out: s(6).to - 14, y: 415, size: 84, tone: "ink", emTone: "blue", anim: "rise", align: "left", step: 4 },
  { text: "빠지기 쉬운", at: 515, out: s(6).to - 14, y: 520, size: 84, tone: "ink", anim: "rise", align: "left", step: 4 },
  { text: "{함정}이다.", at: 530, out: s(6).to - 14, y: 660, size: 84, emSize: 150, emTone: "blue", tone: "ink", anim: "slam", align: "left" },
  // 07 — 만드는 속도는 빠르다. 하지만 무엇을 만들어야 하는지, 무엇이 잘못됐는지, 어떻게 개선해야 하는지 모른다.
  { text: "만드는 속도는 {빠르다}.", at: 590, out: CUE.halt7, y: 455, size: 80, emSize: 112, tone: "white", anim: "pop", bar: "ink" },
  { text: "하지만 {무엇을}", at: CUE.halt7 + 4, out: 688, y: 442, size: 84, emSize: 124, tone: "white", anim: "slam", bar: "ink" },
  { text: "만들어야 하는지,", at: CUE.halt7 + 16, out: 688, y: 567, size: 84, tone: "white", anim: "rise", step: 4, bar: "ink" },
  { text: "{무엇이}", at: 692, out: 748, y: 437, size: 84, emSize: 96, tone: "white", anim: "rise", bar: "ink" },
  { text: "{잘못}됐는지,", at: CUE.errors7[0], out: 748, y: 562, size: 84, emSize: 140, tone: "white", anim: "slam", bar: "ink" },
  { text: "어떻게 {개선}해야", at: 753, out: CUE.black7, y: 437, size: 84, emSize: 112, tone: "white", anim: "rise", step: 4, bar: "ink", cut: true },
  { text: "하는지 {모른다}.", at: 780, out: CUE.black7, y: 567, size: 84, emSize: 140, tone: "white", anim: "slam", bar: "ink", cut: true },
  // 08 — 결국 그럴듯하지만 쓸모없는 AI SLOP을 양산한다.
  { text: "결국 그럴듯하지만", at: 814, out: s(8).to - 9, y: 415, size: 84, tone: "white", anim: "rise", step: 4 },
  { text: "{쓸모없는}", at: 828, out: s(8).to - 9, y: 535, size: 84, emSize: 124, tone: "white", anim: "slam" },
  { text: "을 양산한다.", at: 870, out: s(8).to - 9, y: 1245, size: 84, tone: "white", anim: "rise" },
  // 09 — AI 시대에는 전문성만으로도, AI 활용 능력만으로도 부족하다.
  { text: "AI 시대에는", at: 920, out: CUE.join9 + 2, y: 410, size: 76, tone: "ink", anim: "rise", step: 4 },
  { text: "{전문성}만으로도,", at: 935, out: CUE.join9 + 2, y: 515, size: 84, emSize: 112, tone: "ink", anim: "slam" },
  { text: "{AI 활용 능력}만으로도", at: 962, out: CUE.join9 + 2, y: 635, size: 76, emSize: 98, emTone: "blue", tone: "ink", anim: "slam" },
  { text: "{부족}하다.", at: CUE.lack9, out: CUE.join9 + 2, y: 775, size: 84, emSize: 150, tone: "ink", anim: "slam" },
  // 10 — 전문성 없는 AI는 Slop을 만들고, AI 없는 전문성은 Leverage를 잃는다.
  { text: "전문성 없는 AI는", at: 1040, out: CUE.cut10, y: 500, size: 92, tone: "white", anim: "rise", step: 4 },
  { text: "을 만들고,", at: 1062, out: CUE.cut10, y: 1065, size: 84, tone: "white", anim: "rise" },
  { text: "AI 없는 전문성은", at: CUE.cut10, out: CUE.final10, y: 500, size: 92, tone: "white", anim: "slam" },
  { text: "를 잃는다.", at: CUE.lose10, out: CUE.final10, y: 1065, size: 84, tone: "white", anim: "slam" },
  // the last frame: the whole statement, held still
  { text: "전문성 없는 AI는", at: CUE.final10, out: 1200, y: 430, size: 90, tone: "white", anim: "fade", weight: 900, cut: true },
  { text: "{Slop}을 만들고,", at: CUE.final10, out: 1200, y: 550, size: 90, emTone: "ink", emFont: "en", tone: "white", anim: "fade", weight: 900, cut: true },
  { text: "AI 없는 전문성은", at: CUE.final10, out: 1200, y: 700, size: 90, tone: "white", anim: "fade", weight: 900, cut: true },
  { text: "{Leverage}를 잃는다.", at: CUE.final10, out: 1200, y: 820, size: 90, emTone: "ink", emFont: "en", tone: "white", anim: "fade", weight: 900, cut: true },
];
