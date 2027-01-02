import * as THREE from "three";
import gsap from "gsap";
import { CameraRig, V } from "../camera/CameraRig";
import { Leader } from "../characters/Leader";
import type { Pose } from "../characters/Character";
import { clamp, mix, ring } from "../config";
import { ENV, Lights, M, shadow } from "../effects/Lighting";
import { Confetti } from "../effects/Particles";
import { G, bend } from "../effects/Physics";
import { Coins } from "../objects/Coins";
import { Floor } from "../objects/FloorTiles";
import { Office } from "../objects/Office";
import { BLADE, Scissors } from "../objects/Scissors";
import { Sprout } from "../objects/Sprout";
import { Supplies } from "../objects/Supplies";
import { Renderer, defaultLook } from "../renderer";

/** Everything that exists in the film, built once — and `stage(t)`, which puts the floor and what stands on it into
 *  the state they are in at time t. A scene only adds its own acting and its own camera on top of that. */
export const CUT = { coins: 5.1, people: 9.6, supplies: 14.1 } as const;
export const HAND = 0.84, CUTTER = 2.5;
/** value of a keyframed track at time t: [time, value, ease-into-this-key?] — the eases are GSAP's */
export const kf = (t: number, keys: [number, number, string?][]) => { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, v0] = keys[i - 1], [t1, v1, e] = keys[i]; return mix(v0, v1, gsap.parseEase(e ?? "power2.inOut")((t - t0) / (t1 - t0))); } return keys[keys.length - 1][1]; };
export const blend = (a: Pose, b: Pose, k: number): Pose => { const n = (x?: number, y?: number) => mix(x ?? 0, y ?? 0, k), arm = (x?: (number | undefined)[], y?: (number | undefined)[]) => [0, 1, 2, 3].map((i) => mix((x ?? [0, 0.16, 0.15])[i] ?? 0, (y ?? [0, 0.16, 0.15])[i] ?? 0, k)) as [number, number, number, number], ft = (x: number[] | undefined, y: number[] | undefined, d: number) => [0, 1].map((i) => mix((x ?? [d, 0])[i], (y ?? [d, 0])[i], k)) as [number, number];
  return { drop: n(a.drop, b.drop), sway: n(a.sway, b.sway), lean: n(a.lean, b.lean), twist: n(a.twist, b.twist), chest: n(a.chest, b.chest), headX: n(a.headX, b.headX), headY: n(a.headY, b.headY), headZ: n(a.headZ, b.headZ), armL: arm(a.armL, b.armL), armR: arm(a.armR, b.armR), footL: ft(a.footL, b.footL, 0.27), footR: ft(a.footR, b.footR, -0.27) }; };
/** how he stands when he is sure of himself: feet apart, chest out, chin up, one hand on his hip, the other on the scissors */
export const CONFIDENT: Pose = { chest: -0.1, lean: -0.03, headX: 0.1, footL: [0.4, 0.02], footR: [-0.4, 0.02], armL: [0.3, 0.68, 0.2, 1.55], armR: [0.1, 2.62, 0.06] };

export class World {
  rig: CameraRig; lights: Lights; floor = new Floor(); leader = new Leader(); hand: Scissors; cutter: Scissors; coins: Coins; office: Office; supplies: Supplies; sprout = new Sprout(); confetti = new Confetti(); wipe: THREE.Mesh;
  constructor(public R: Renderer) {
    ENV.tex = R.scene.environment; this.rig = new CameraRig(R.camera); this.lights = new Lights(R.scene);
    this.hand = new Scissors(HAND); this.cutter = new Scissors(CUTTER); this.coins = new Coins(); this.office = new Office(); this.supplies = new Supplies();
    this.office.root.position.copy(this.floor.groups.office.position).negate(); this.floor.groups.office.add(this.office.root);
    this.wipe = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.66, 6, 8), new THREE.MeshBasicMaterial({ color: "#F4F1EB", side: THREE.DoubleSide })); this.wipe.visible = false;   // the sheet that takes the lens carries its own light
    this.sprout.root.position.set(-0.8, 0, 0.84); this.sprout.root.scale.setScalar(1.7); this.sprout.crack.position.copy(this.sprout.root.position); this.leader.root.add(this.hand.root);
    R.scene.add(this.floor.root, this.leader.root, this.cutter.root, this.coins.mesh, this.coins.hero, this.supplies.root, this.sprout.root, this.sprout.crack, this.confetti.mesh, this.wipe);
  }
  /** the scissors in his right hand: planted like a cane (lift 0) or held up over his head (lift 1) */
  carry(lift = 0) { const h = this.hand.root, L = this.leader.root.worldToLocal(this.leader.handPos(true)); h.rotation.set(0, 0, mix(-Math.PI / 2, Math.PI / 2, lift)); h.position.set(L.x - 0.34, lift < 0.5 ? mix(BLADE * HAND, L.y - 0.82, clamp(lift * 2)) : L.y + mix(-0.82, 0.8, clamp(lift * 2 - 1)), L.z - 0.02); h.visible = true; }
  /** the state of the world at time t, before any scene acts */
  stage(t: number) {
    const f = this.floor, g = f.groups; Object.assign(this.R.look, defaultLook());
    for (const z of ["leader", "block", "coins", "office", "supplies"] as const) f.rest(z);
    // twelve tiles and the coins
    g.coins.visible = this.coins.mesh.visible = t < 7.05; this.coins.hero.visible = false;
    if (t > CUT.coins) { const s = bend(t, CUT.coins), d = Math.max(0, s - 0.06); g.coins.rotation.x = Math.min(1.35, 1.5 * d * d) + 0.02 * ring(s, 9, 0.2); g.coins.position.y -= 0.5 * G * Math.max(0, s - 0.16) ** 2; this.coins.fall(s); } else this.coins.rest();
    // twelve tiles, the desks and the people: they do not fall, they are let go of
    g.office.visible = t < 11.5; if (t > CUT.people) { const s = Math.max(0, t - CUT.people - 0.1); g.office.position.z -= 1.5 * s + 1.9 * s * s; g.office.position.y -= 0.28 * s + 1.15 * s * s; g.office.rotation.x = -0.05 * s - 0.03 * ring(s, 1.1, 1.2); g.office.rotation.z = 0.018 * s; }
    this.office.work(t);
    // eight tiles and the supplies
    g.supplies.visible = this.supplies.root.visible = t < 16; if (t > CUT.supplies) { const s = bend(t, CUT.supplies, 3 / 30), d = Math.max(0, s - 0.04); g.supplies.rotation.z = -Math.min(1.3, 1.25 * d * d) - 0.02 * ring(s, 8, 0.2); g.supplies.position.y -= 0.5 * G * Math.max(0, s - 0.42) ** 2; this.supplies.fall(s); } else this.supplies.fall(-1);
    // three of the last four
    g.block.children.forEach((m, i) => { const s = t - (22.0 + i * 0.32); m.visible = t < 24.6; if (s > 0) { m.position.y -= 0.5 * G * s * s; m.rotation.set(0.5 * s * s * (i % 2 ? 1 : -1), 0, 0.7 * s * s * (i === 1 ? -1 : 1)); } });
    this.sprout.split(clamp((t - 21.6) / 0.35) * 0.55 + clamp((t - 27.6) / 0.8) * 0.45); this.sprout.grow(0);
    this.leader.root.position.set(0, 0, 0); this.leader.root.rotation.set(0, 0, 0); this.cutter.root.visible = false; this.cutter.root.scale.setScalar(CUTTER); this.confetti.mesh.visible = false; this.wipe.visible = false; this.lights.shaft(false); this.lights.kick.intensity = 0;
    this.lights.aim(V(1.5, 12, 4), V(0, 1, 0), 200, 0.42, V(-5, 7, -9), 2.2); this.lights.fill.intensity = 0.32;
  }
}
