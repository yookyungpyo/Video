import { BLUE, GREY, INK, ORANGE, RED, T, TOTAL, WHITE } from "./tokens";

/** Captions. `[…]` marks the word that carries the contrast (blue = "good at it").
 *  y is the baseline. Left-set over the character scenes, centred over the matrix scenes. */
export type Tag = { color: string; ink: string; on: number; line?: string };
export type Line = { text: string; at: number; size: number; y: number; tag?: Tag; late?: { from: number; at: number } };
export type Cap = { from: number; to: number; align: "left" | "center"; lines: Line[]; underline?: { at: number; y: number; w: number }; white?: boolean; keep?: boolean };

const S = T.scenes;
const two = (i: number, a: string, b: string, at2: number): Cap => ({
  from: S[i][0], to: S[i][1], align: "left",
  lines: [{ text: a, at: S[i][0] + 3, size: 80, y: 450 }, { text: b, at: at2, size: 80, y: 556 }],
});

export const CAPTIONS: Cap[] = [
  { from: S[0][0], to: 79, align: "center", underline: { at: S[0][0] + 22, y: 690, w: 500 },
    lines: [{ text: "AI 시대,", at: S[0][0] - 30, size: 88, y: 440 }, { text: "당신은", at: S[0][0] + 3, size: 88, y: 546 }, { text: "[어디]에 있는가?", at: S[0][0] + 9, size: 92, y: 656 }] },
  two(1, "업무는 [잘하는데]", "AI를 못한다.", T.s02.bubble[0] + 2),
  { from: S[2][0], to: S[2][1], align: "left",
    lines: [{ text: "NO LEVERAGE", at: S[2][0] + 3, size: 100, y: 470, tag: { color: ORANGE, ink: INK, on: T.s03.activate } }, { text: "자신의 역량을 증폭시키지 못한다.", at: 206, size: 50, y: 578 }] },
  two(3, "업무는 못하는데", "AI를 [잘한다.]", T.s04.up + 2),
  { from: S[4][0], to: S[4][1], align: "left",
    lines: [{ text: "AI SLOP", at: S[4][0] + 2, size: 116, y: 476, tag: { color: RED, ink: INK, on: T.s05.glitch[0] + 2 } }, { text: "그럴듯하지만 쓸모없는 결과물.", at: 372, size: 50, y: 578, late: { from: 1, at: T.s05.glitch[1] } }] },
  { from: S[5][0], to: S[5][1], align: "left",
    lines: [{ text: "업무도 못하고", at: S[5][0] + 3, size: 80, y: 450 }, { text: "AI도 못한다.", at: 478, size: 80, y: 556 }, { text: "LOW COMPETENCY", at: T.s06.tag, size: 44, y: 656, tag: { color: GREY, ink: INK, on: T.s06.tag + 3 } }] },
  { from: S[6][0], to: S[6][1], align: "center", underline: { at: 566, y: 604, w: 420 },
    lines: [{ text: "어느 한쪽만으로는", at: S[6][0] + 2, size: 80, y: 452 }, { text: "부족하다.", at: 555, size: 104, y: 572 }] },
  two(7, "업무도 [잘하고]", "AI도 [잘한다.]", T.s08.join[0] + 8),
  { from: T.s09.wave[0] + 10, to: S[8][1], align: "left", white: true,
    lines: [{ text: "AI LEVERAGE", at: T.s09.wave[0] + 10, size: 100, y: 470, tag: { color: WHITE, ink: BLUE, on: T.s09.wave[0] + 10 } }, { text: "자신의 역량을 증폭시킨다.", at: 716, size: 50, y: 578 }] },
  { from: T.s10.lines[0] - 2, to: TOTAL, align: "center", keep: true, underline: { at: 826, y: 734, w: 600 },
    lines: [{ text: "AI 시대,", at: T.s10.lines[0], size: 88, y: 440 }, { text: "결국", at: T.s10.lines[1], size: 88, y: 550 }, { text: "둘 다 잘해야 한다.", at: T.s10.lines[2], size: 90, y: 674, tag: { color: BLUE, ink: WHITE, on: T.s10.lines[2] } }] },
];
