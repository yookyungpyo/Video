import * as THREE from "three";
import { M, shadow } from "../effects/Lighting";

/** The company's floor: 6 × 6 thick tiles hanging in the dark, in four pieces that leave one after another —
 *  twelve with the coins, twelve with the office, eight with the supplies — until four are left, and then one.
 *  The leader's tile is the origin of the world. Tiles are 2 apart; x runs right, z towards the first camera. */
export type Zone = "leader" | "block" | "coins" | "office" | "supplies";
export const TILE = 2, THICK = 0.46;
export const zoneOf = (c: number, r: number): Zone => (r >= 4 ? "coins" : r <= 1 ? "office" : c >= 2 ? "supplies" : c === 1 && r === 3 ? "leader" : "block");
export const tilePos = (c: number, r: number) => new THREE.Vector3((c - 1) * TILE, 0, (r - 3) * TILE);
export class Floor {
  root = new THREE.Group(); groups: Record<Zone, THREE.Group>; tiles: { mesh: THREE.Mesh; c: number; r: number; zone: Zone }[] = [];
  constructor() {
    const s = new THREE.Shape(), a = TILE / 2 - 0.035, rr = 0.07; s.moveTo(-a + rr, -a); s.lineTo(a - rr, -a); s.quadraticCurveTo(a, -a, a, -a + rr); s.lineTo(a, a - rr); s.quadraticCurveTo(a, a, a - rr, a); s.lineTo(-a + rr, a); s.quadraticCurveTo(-a, a, -a, a - rr); s.lineTo(-a, -a + rr); s.quadraticCurveTo(-a, -a, -a + rr, -a);
    const geo = new THREE.ExtrudeGeometry(s, { depth: THICK - 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 6 }).rotateX(Math.PI / 2).translate(0, -0.025, 0), mat = M.stone();
    const pivots: Record<Zone, THREE.Vector3> = { leader: new THREE.Vector3(), block: new THREE.Vector3(), coins: new THREE.Vector3(3, 0, 1), office: new THREE.Vector3(3, 0, -3), supplies: new THREE.Vector3(1, 0, -1) };
    this.groups = Object.fromEntries((Object.keys(pivots) as Zone[]).map((z) => { const g = new THREE.Group(); g.position.copy(pivots[z]); g.userData.home = pivots[z].clone(); this.root.add(g); return [z, g]; })) as Record<Zone, THREE.Group>;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) { const zone = zoneOf(c, r), mesh = new THREE.Mesh(geo, mat); mesh.position.copy(tilePos(c, r)).sub(pivots[zone]); mesh.userData.home = mesh.position.clone(); this.groups[zone].add(mesh); this.tiles.push({ mesh, c, r, zone }); }
    shadow(this.root);
  }
  /** put a zone back where it belongs (or hide it) before a scene moves it */
  rest(zone: Zone, visible = true) { const g = this.groups[zone]; g.visible = visible; g.position.copy(g.userData.home); g.rotation.set(0, 0, 0); g.children.forEach((m) => { if (m.userData.home) { m.position.copy(m.userData.home); m.rotation.set(0, 0, 0); m.visible = true; } }); }
}
