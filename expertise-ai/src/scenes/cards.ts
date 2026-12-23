import { rnd } from "../components/motion";

/** The field of generated cards that floods the end of scene 6 and is the stage of scene 7: 50 slots covering the
 *  whole screen (repeatable — the same card is in the same place in both scenes). */
export const FIELD = 50;
export const slot = (i: number) => {
  const col = i % 5, row = Math.floor(i / 5);
  const kinds = ["ok", "ok", "doc", "ok", "ok", "doc"] as const;
  return { x: 78 + col * 232 + (rnd(i * 5 + 1) - 0.5) * 70, y: 96 + row * 196 + (rnd(i * 5 + 2) - 0.5) * 60, r: (rnd(i * 5 + 3) - 0.5) * 26, w: 250 + 40 * rnd(i * 5 + 4), kind: kinds[i % 6] };
};
/** the order in which the slots fill: top first, a little shuffled */
export const order = (i: number) => Math.floor(i / 5) * 2.6 + rnd(i * 7 + 9) * 5;
