import { Character, type Pose } from "./Character";

/** The leader: black suit, white shirt, red tie. His tie hangs — and answers his body a few frames late. */
export class Leader extends Character {
  constructor() { super({ suit: "#121214", tie: true }); }
  /** `at(t)` gives his pose at a time; the tie takes its cue from three frames earlier and swings on fast moves */
  act(at: (t: number) => Pose, t: number) { const now = at(t), was = at(t - 0.1), l0 = (was.lean ?? 0) + (was.chest ?? 0), l1 = (now.lean ?? 0) + (now.chest ?? 0); this.pose({ ...now, tie: -Math.max(0, l0) * 0.95 - (l1 - l0) * 0.9 }); }
}
