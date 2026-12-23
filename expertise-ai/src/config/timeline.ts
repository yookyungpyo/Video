// 120 BPM: one beat = 15 frames. Every scene starts on a beat, and so do the hits inside the scenes.
export const BEAT = 15;
export const TOTAL = 1200;                                  // 40 s

/** scene n: first frame, first frame after it */
export const SCENES: Record<number, { from: number; to: number; name: string }> = {
  1: { from: 0, to: 90, name: "THE HOOK" },
  2: { from: 90, to: 195, name: "EXPERTISE" },
  3: { from: 195, to: 285, name: "SENIOR TRAP" },
  4: { from: 285, to: 390, name: "NO LEVERAGE" },
  5: { from: 390, to: 495, name: "AI SKILL" },
  6: { from: 495, to: 585, name: "JUNIOR TRAP" },
  7: { from: 585, to: 810, name: "THE JUDGMENT GAP" },
  8: { from: 810, to: 915, name: "AI SLOP" },
  9: { from: 915, to: 1035, name: "COMBINATION" },
  10: { from: 1035, to: 1200, name: "FINAL STATEMENT" },
};

/** Moments the picture and the sound share (frames of the film). */
export const CUE = {
  // 1
  enter: 0, divider: 8, two: 15, danger: 45, cover: 80,
  // 2
  books: [97, 105, 113], check: 120, robot2: 135, stop2: 150, zoom2: 187,
  // 3
  steps3: [200, 215, 230, 245, 260, 275], pass3: [226, 256], mask3: 276,
  // 4
  pushes: [300, 315, 330], slam4: 345, push4: 380,
  // 5
  pop5: 405, clicks5: [420, 428, 435, 443, 450, 458, 465, 473], zoom5: 487,
  // 6
  belt6: 500, flood6: 555,
  // 7
  burst7: 585, halt7: 630, look7: [645, 662], errors7: [705, 717, 729], tangle7: 750, dunno7: 795, freeze7: 800, black7: 806,
  // 8
  fall8: 840, slop8: 855, crumple8: 882, clear8: 906,
  // 9
  in9: 915, lack9: 990, join9: 1005, snap9: 1013, expand9: 1022,
  // 10
  slop10: 1050, collapse10: 1075, cut10: 1110, lever10: 1125, flip10: 1140, lose10: 1150, final10: 1164,
} as const;

export const at = (n: number) => SCENES[n].from;
