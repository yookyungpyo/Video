import { SCENES, T } from "./tokens";

/** The ten captions. A line is a list of words, a word a list of parts; `k` marks a key word (벌 / 책임 / 보상 / 유능),
 *  which is set larger and heavier. `at` is the frame the line comes in. */
export type Part = { t: string; k?: boolean };
export type Line = { at: number; words: Part[][] };
export type Caption = { from: number; to: number; size: number; key: number; lines: Line[] };
const w = (s: string): Part[][] => s.split(" ").map((word) => {
  const m = word.match(/^(.*)\[(.+)\](.*)$/);
  return m ? [...(m[1] ? [{ t: m[1] }] : []), { t: m[2], k: true }, ...(m[3] ? [{ t: m[3] }] : [])] : [{ t: word }];
});
const cap = (i: number, size: number, key: number, a: string, b: string, bAt: number): Caption => ({ from: SCENES[i][0], to: SCENES[i][1], size, key, lines: [{ at: SCENES[i][0], words: w(a) }, { at: bAt, words: w(b) }] });

export const CAPTIONS: Caption[] = [
  cap(0, 76, 118, "일 잘하는 사람에게", "[벌]을 주는 회사가 있다.", T.s01.slam),
  cap(1, 78, 112, "일을 잘하면", "일이 더 많아진다.", T.s02.worry - 1),
  cap(2, 76, 112, "[책임]감이 강하면", "[책임]을 더 맡긴다.", T.s03.checks[1]),
  cap(3, 68, 112, "문제를 잘 해결하면", "다른 사람의 문제까지 맡긴다.", T.s04.boxes[1] - 2),
  cap(4, 76, 112, "반대로 일을 못하면", "업무를 줄여준다.", T.s05.leave[0] - 4),
  cap(5, 76, 112, "[책임]을 회피하면", "[책임]을 덜어준다.", T.s06.lift[0] + 8),
  cap(6, 76, 112, "그런데 [보상]은", "크게 다르지 않다.", T.s07.freeze),
  cap(7, 68, 112, "이런 조직에서", "누가 더 열심히 일하고 싶을까?", T.s08.cuts[1]),
  cap(8, 72, 106, "우리는 [유능]한 사람에게", "[보상]하고 있는가?", T.s09.loadL),
  cap(9, 72, 120, "아니면 [유능]하다는 이유로", "[벌]을 주고 있는가?", 806),
];
