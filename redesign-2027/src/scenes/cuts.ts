import { wipeAt } from "../components/Stage";

/** The cuts that are made by one travelling line (see Stage.tsx): the old scene stands ahead of it, the new one behind it. */
export const cut23 = (f: number) => wipeAt(f, 600, 44, -20);     // boxes → the rock: to the right, a little uphill
export const cut56 = (f: number) => wipeAt(f, 1500, 44, 8);      // the road behind them → their faces
export const cut78 = (f: number) => wipeAt(f, 2220, 44, 172);    // the fork → the telescope: back across, right to left
export const cut1112 = (f: number) => wipeAt(f, 3480, 50, -90);  // the walk → the last picture: from the ground up
