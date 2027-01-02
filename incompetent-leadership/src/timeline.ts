import gsap from "gsap";
import { FPS, TOTAL } from "./config";
import { Renderer } from "./renderer";
import { scene01 } from "./scenes/Scene01";
import { scene02 } from "./scenes/Scene02";
import { scene03 } from "./scenes/Scene03";
import { scene04 } from "./scenes/Scene04";
import { scene05 } from "./scenes/Scene05";
import { scene06 } from "./scenes/Scene06";
import { scene07 } from "./scenes/Scene07";
import { scene08 } from "./scenes/Scene08";
import { World } from "./scenes/World";
import { CaptionRenderer } from "./typography/CaptionRenderer";

/** The master timeline. Time is a frame number divided by 30 and nothing else — not the clock, not
 *  requestAnimationFrame — so a frame is the same frame whenever and in whatever order it is asked for.
 *  GSAP supplies the eases inside the scenes and drives the playhead in the browser preview. */
export const SCENES: { n: number; name: string; from: number; to: number; act: (w: World, t: number) => void }[] = [
  { n: 1, name: "THE LEADER", from: 0, to: 3, act: scene01 },
  { n: 2, name: "CUT THE COST", from: 3, to: 7, act: scene02 },
  { n: 3, name: "CUT THE PEOPLE", from: 7, to: 11.5, act: scene03 },
  { n: 4, name: "EVEN THE SUPPLIES", from: 11.5, to: 16, act: scene04 },
  { n: 5, name: "FALSE VICTORY", from: 16, to: 20, act: scene05 },
  { n: 6, name: "THE REALITY", from: 20, to: 22, act: scene06 },
  { n: 7, name: "THE LAST TILE", from: 22, to: 26.5, act: scene07 },
  { n: 8, name: "WHAT WILL YOU GROW?", from: 26.5, to: 32, act: scene08 },
];
export class Film {
  world: World; captions: CaptionRenderer; frame = 0; private head = { f: 0 }; private tween: gsap.core.Tween | null = null; onFrame?: (f: number) => void;
  constructor(public R: Renderer, host: HTMLElement) { this.world = new World(R); this.captions = new CaptionRenderer(host); }
  renderFrame(i: number) { const f = Math.max(0, Math.min(TOTAL - 1, Math.round(i))), t = f / FPS, s = SCENES.find((x) => t >= x.from - 1e-6 && t < x.to - 1e-6) ?? SCENES[SCENES.length - 1]; this.frame = f; this.world.stage(t); s.act(this.world, t); this.captions.update(t); this.R.render(f); this.onFrame?.(f); return f; }
  seekToTime(seconds: number) { return this.renderFrame(seconds * FPS); }
  play() { this.pause(); this.head.f = this.frame >= TOTAL - 1 ? 0 : this.frame; this.tween = gsap.to(this.head, { f: TOTAL - 1, duration: (TOTAL - 1 - this.head.f) / FPS, ease: "none", onUpdate: () => { const f = Math.round(this.head.f); if (f !== this.frame) this.renderFrame(f); } }); }
  pause() { this.tween?.kill(); this.tween = null; }
  reset() { this.pause(); this.renderFrame(0); }
  get playing() { return !!this.tween; }
}
