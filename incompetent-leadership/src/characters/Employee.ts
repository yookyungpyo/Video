import { Character } from "./Character";

/** An employee: the same body a little smaller, grey suit, no tie, at a desk. */
export class Employee extends Character {
  constructor(private typing: boolean, private phase = 0) { super({ suit: "#5B5E66", tie: false, scale: 0.88 }); }
  work(t: number) {
    const k = this.typing ? 1 : 0, a = Math.sin(t * 19 + this.phase), b = Math.sin(t * 23 + 1.3 + this.phase);
    this.pose({ sit: true, drop: 0.02, lean: 0.16 + 0.012 * Math.sin(t * 1.7 + this.phase), headX: this.typing ? 0.28 : 0.02 + 0.05 * Math.sin(t * 0.9 + this.phase), headY: this.typing ? 0 : 0.1 * Math.sin(t * 0.6),
      armL: [0.82 + 0.05 * a * k, 0.12, 1.1 + 0.07 * a * k], armR: [0.82 + 0.05 * b * k, 0.12, 1.1 + 0.07 * b * k] });
  }
}
