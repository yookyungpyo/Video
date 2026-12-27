import * as THREE from "three";
import { bike } from "./bike";
import { Parts, bus, sedan, truck } from "./cars";
import { Piece, armchair, deskThings, officeChair, plyChair, screenMap, shellChair, soft, squareChair, tubChair } from "./furniture";
import { dressLounge } from "./lounge";
import { bush, leafMaterial, zelkova } from "./plants";
import { Look, PIT, glassy, random, surface } from "./surface";

// 모형(model.js)의 나무, 차, 사람, 재료를 실사 모드로 바꿔 끼운다.
type Any = any;
/** 4층 책상 윗면 높이 (바닥에서, m) */
export const DESK = 0.76;
const std = (color: string, o: Record<string, unknown> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, envMapIntensity: 1, ...o });

export const createKit = () => {
  const r = random(4711), once = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); }, by = <T,>(f: (k: string) => T) => { const m = new Map<string, T>(); return (k: string) => { if (!m.has(k)) m.set(k, f(k)); return m.get(k)!; }; };
  const leaf = once(() => leafMaterial("zelkova", "#dfe8cf")), box = once(() => leafMaterial("box", "#c4d2b4")), bark = once(() => surface(std("#6d6258"), { scale: 1.6, grain: 0.2, blot: 0.35, bump: 0.02, fiber: 0.2 }));
  const trees: { g: THREE.Group; x: number; z: number; s: number; a: number; k: number }[] = [], woods = once(() => [31, 77, 143].map(zelkova));
  // 자동차
  const paint = by((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.38, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.15 }));
  const carMat = once(() => ({ glass: std("#0c1114", { roughness: 0.04, envMapIntensity: 1.5 }), dark: std("#141416", { roughness: 0.6 }), rubber: std("#1a1a1b", { roughness: 0.95 }), metal: std("#b9bcc0", { roughness: 0.28, metalness: 0.9, envMapIntensity: 1.3 }), head: std("#e9eef2", { roughness: 0.08, envMapIntensity: 1.6, emissive: "#ffffff", emissiveIntensity: 0.25 }), tail: std("#8f1016", { roughness: 0.15, emissive: "#c0101a", emissiveIntensity: 0.35 }), plate: std("#e9ecee", { roughness: 0.5 }), band: std("#15120c", { emissive: "#ff9a2a", emissiveIntensity: 0.0 }) } as Record<string, THREE.Material>));
  const bodies = { sedan: once(() => sedan()), suv: once(() => sedan(true)), truck: once(truck), bus: once(bus) } as Record<string, () => Parts>;
  const vehicle = (kind: string, color: string) => { const g = new THREE.Group(), p = bodies[kind](); for (const k in p) { const m = new THREE.Mesh((p as Any)[k], k === "paint" ? paint(color) : carMat()[k]); m.castShadow = k !== "plate"; m.receiveShadow = true; g.add(m); } return g; };
  const COLORS = ["#e8e9ea", "#16171a", "#8d9297", "#e8e9ea", "#3a3d42", "#c9ccd0", "#22304a", "#16171a", "#e8e9ea", "#6a6e73"]; let nCar = 0;
  const car = (g: THREE.Group, x: number, y: number, z: number, rot: number, m?: Any, kind?: string, color?: string) => { const i = nCar++, v = vehicle(kind ?? (i % 5 === 3 ? "suv" : i % 3 === 1 ? "suv" : "sedan"), color ?? (m === "taxi" ? "#d9742a" : COLORS[i % COLORS.length])); v.position.set(x, y, z); v.rotation.y = rot; g.add(v); return v; };
  const pads = once(() => ["#c9c3b6", "#8f8aa3", "#b7793f"].map(fab)), screen = once(() => std("#0c1016", { emissive: "#ffffff", emissiveMap: screenMap(), emissiveIntensity: 0.5, roughness: 0.2 })), bulb = once(() => std("#fff1d8", { emissive: "#ffd9a0", emissiveIntensity: 1 }));
  const bikes = once(bike), tyre = std("#1a1b1d", { roughness: 0.8 }), mint = std("#2f8f60", { roughness: 0.45 }), chrome = std("#a9adb1", { roughness: 0.35, metalness: 0.7 });
  let M: Any = null; const north = new THREE.Group();
  // 가구: 같은 모양끼리 모아 한 번에 그린다
  const fab = (c: string) => surface(std(c, { roughness: 0.95 }), { scale: 3.4, grain: 0.13, blot: 0.09, bump: 0.0012, rough: 0.04 }), stuff = by((k) => ({ mesh: () => std("#1b1c1f", { roughness: 0.9 }), seat: () => fab("#26272b"), dark: () => std("#17181a", { roughness: 0.5 }), metal: () => std("#a4a7ab", { roughness: 0.3, metalness: 0.85 }), ply: () => surface(std("#b88a57", { roughness: 0.42 }), { scale: 1.3, fiber: 0.2, grain: 0.05, blot: 0.08, bump: 0.0002, local: true }), wood: () => std("#4b3225", { roughness: 0.5 }), alu: () => std("#b7babd", { roughness: 0.35, metalness: 0.7 }), white: () => std("#e6e4de", { roughness: 0.4 }), note: () => std("#30384a", { roughness: 0.8 }) } as Record<string, () => THREE.Material>)[k]());
  const shapes: Record<string, () => Piece> = { office: once(officeChair), ply: once(plyChair), arm: once(armchair), shell: once(shellChair), tub: once(tubChair), square: once(squareChair), thing0: once(() => things()[0]), thing1: once(() => things()[1]), thing2: once(() => things()[2]) }, things = once(deskThings);
  const placed: { k: string; g: THREE.Group; p: number[]; fabric?: THREE.Material }[] = [], place = (k: string, g: THREE.Group, x: number, y: number, z: number, ry: number, fabric?: THREE.Material) => { placed.push({ k, g, p: [x, y, z, ry], fabric }); };
  return {
    M: (m: Any) => { M = m; },
    tree: (g: THREE.Group, x: number, z: number, s: number) => { trees.push({ g, x, z, s, a: r() * 6.28, k: trees.length % 3 }); },
    car, vehicle,
    /** 대여소에 세워 둔 따릉이 */
    bike: (g: THREE.Group, x: number, z: number) => { const b = bikes(); for (const [k, m] of [["dark", tyre], ["green", mint], ["metal", chrome]] as ["dark" | "green" | "metal", THREE.Material][]) { const o = new THREE.Mesh(b[k], m); o.position.set(x, 0, z); o.rotation.set(0, (r() - 0.5) * 0.1, 0.07); o.castShadow = o.receiveShadow = true; g.add(o); } },
    chair: (g: THREE.Group, x: number, y: number, z: number, ry: number, ply: boolean) => place(ply ? "ply" : "office", g, x, y, z, ry + (ply ? (r() - 0.5) * 0.24 : 0)),
    wing: (g: THREE.Group, x: number, y: number, z: number, ry: number, m: THREE.Material) => place("arm", g, x, y, z, ry, m),
    /** 실제 라운지 */
    lounge(g: THREE.Group, api: Any) { dressLounge(g, api, { tree: this.tree, plant: this.plant, seat: (k: string, g: THREE.Group, x: number, z: number, ry: number, m: THREE.Material) => place(k, g, x, 0, z, ry, m) }); },
    /** 책상마다 자판과 마우스, 드문드문 컵과 공책 */
    desk: (g: THREE.Group, x: number, y: number, z: number, ry: number) => { const s = Math.sin(ry), c = Math.cos(ry), q = (dx: number, dz: number) => [x + dx * c + dz * s, y, z - dx * s + dz * c] as [number, number, number]; place("thing0", g, ...q(-0.04, 0.12), ry); if (r() < 0.5) place("thing1", g, ...q(-0.48, 0.02 + r() * 0.1), ry + r() * 6); if (r() < 0.45) place("thing2", g, ...q(0.5, 0.12), ry + (r() - 0.5) * 0.6); },
    /** 소파와 방석처럼 천으로 된 상자는 모서리를 둥글린다. 긴 것은 이음매를 두어 나눈다 */
    soft: (geo: string, g: THREE.Group, m: Any, x: number, y: number, z: number, sx: number, sy: number, sz: number, ry: number) => {
      const pad = M && m === M.white && sy === 0.28 && sz === 0.3; if (geo !== "box" || !M || !(m === M.orange || pad) || Math.min(sx, sy, sz) < 0.05) return false;
      const alongX = sx >= sz, long = Math.max(sx, sz), n = Math.max(1, Math.round(long / 1.0));
      for (let i = 0; i < n; i++) { const d = ((i + 0.5) / n - 0.5) * long, w = long / n - 0.006, b = new THREE.Mesh(soft(alongX ? w : sx, sy, alongX ? sz : w, pad ? 0.09 : 0.05, 5), pad ? pads()[placed.length % 3] : m); b.position.set(x + (alongX ? d : 0), y + sy / 2, z + (alongX ? 0 : d)); b.rotation.set(pad ? -0.18 : 0, ry + (pad ? (r() - 0.5) * 0.7 : 0), 0); b.castShadow = b.receiveShadow = true; g.add(b); } return true;
    },
    // 사람은 두지 않는다. 비행기가 혼자 날아오르고 내려앉는다
    person: () => {}, sit: () => {},
    /** 4층에서 비행기가 내려앉는 책상 (x, z: 가운데) */
    thrower: (g: THREE.Group, x: number, y: number, z: number, _r: number, name: string) => {
      if (name !== "desk") return;
      const add = (m: THREE.Material, sx: number, sy: number, sz: number, dx: number, dy: number, dz: number, ry = 0, rx = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x + dx, y + dy, z + dz); b.rotation.set(rx, ry, 0, "YXZ"); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
      const pole = (m: THREE.Material, r0: number, r1: number, h: number, dx: number, dy: number, dz: number, rx = 0, rz = 0) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 28), m); b.position.set(x + dx, y + dy, z + dz); b.rotation.set(rx, 0, rz); b.castShadow = b.receiveShadow = true; g.add(b); };
      const oak = surface(std("#b88d5c", { roughness: 0.42 }), { scale: 0.9, fiber: 0.3, grain: 0.07, blot: 0.1, bump: 0.0004, seed: 3 }), iron = std("#1c1d20", { roughness: 0.45, metalness: 0.6 }), alu = std("#aeb1b5", { roughness: 0.38, metalness: 0.45 }), paper = surface(std("#efece4", { roughness: 0.9 }), { scale: 4, grain: 0.03, blot: 0.03, bump: 0.0002 }), mug = std("#e9e6df", { roughness: 0.25 });
      add(oak, 1.3, 0.035, 2.2, 0, DESK - 0.0175, 0); for (const a of [-0.58, 0.58]) for (const b of [-1.02, 1.02]) add(iron, 0.045, DESK - 0.035, 0.045, a, (DESK - 0.035) / 2, b); for (const b of [-1.02, 1.02]) add(iron, 1.16, 0.045, 0.03, 0, DESK - 0.06, b);
      add(alu, 0.225, 0.014, 0.32, -0.42, DESK + 0.008, 0.5, 0.25); add(iron, 0.115, 0.002, 0.27, -0.39, DESK + 0.0155, 0.495, 0.25); { const p = new THREE.Group(); p.position.set(x - 0.527, y + DESK + 0.014, z + 0.528); p.rotation.set(0, Math.PI + 0.25, 0); const lid = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.215, 0.32), alu); lid.geometry.translate(0, 0.107, 0); lid.rotation.z = -0.3; lid.castShadow = lid.receiveShadow = true; const shine = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.19), screen()); shine.position.set(-0.0045, 0.108, 0); shine.rotation.y = -Math.PI / 2; lid.add(shine); p.add(lid); g.add(p); }
      add(std("#2a3447", { roughness: 0.8 }), 0.15, 0.012, 0.21, 0.44, DESK + 0.006, 0.42, -0.22); add(paper, 0.142, 0.002, 0.202, 0.44, DESK + 0.013, 0.42, -0.22); pole(iron, 0.004, 0.004, 0.14, 0.46, DESK + 0.018, 0.43, Math.PI / 2 - 0.02, 0.2);
      for (let i = 0; i < 5; i++) add(paper, 0.21, 0.0012, 0.297, 0.36 + i * 0.004, DESK + 0.001 + i * 0.0013, -0.62, 0.1 - i * 0.05);
      const cup = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.04, 0.008], [0.043, 0.09], [0.04, 0.09], [0.037, 0.012], [0, 0.01]].map(([a, b]) => new THREE.Vector2(a, b)), 40), mug); cup.position.set(x + 0.45, y + DESK, z + 0.82); cup.castShadow = cup.receiveShadow = true; g.add(cup); pole(std("#2b1a10", { roughness: 0.15 }), 0.038, 0.038, 0.002, 0.45, DESK + 0.072, 0.82); { const h = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0055, 10, 24), mug); h.position.set(x + 0.5, y + DESK + 0.048, z + 0.82); g.add(h); }
      // 책상 등
      pole(iron, 0.085, 0.085, 0.014, -0.56, DESK + 0.007, -0.86); pole(iron, 0.007, 0.007, 0.44, -0.56, DESK + 0.23, -0.86); pole(iron, 0.007, 0.007, 0.18, -0.47, DESK + 0.45, -0.86, 0, Math.PI / 2); pole(iron, 0.075, 0.04, 0.085, -0.39, DESK + 0.42, -0.86); pole(bulb(), 0.062, 0.05, 0.02, -0.39, DESK + 0.384, -0.86);
    },
    north,
    /** 어두워지면 켜지는 차의 불 */
    night: (n: number) => { const c = carMat() as Any; c.head.emissiveIntensity = 0.25 + n * 5; c.tail.emissiveIntensity = 0.35 + n * 3; c.band.emissiveIntensity = n * 1.6; bulb().emissiveIntensity = 0.3 + n * 9; screen().emissiveIntensity = 0.5; },
    /** 실제로 내려가는 지하철 계단 */
    stairs: (g: THREE.Group, { box, M }: Any) => {
      const step = surface(std("#a7a39c", { roughness: 0.7 }), { scale: 1.2, grain: 0.18, blot: 0.25, bump: 0.0012 }), wall = surface(std("#8f8c86", { roughness: 0.6 }), { scale: 1.2, grain: 0.1, blot: 0.15, joint: [0.6, 0.3, 0.006, 0.08, 0] }), nose = surface(std("#b98f2c"), { scale: 1.2, grain: 0.14, blot: 0.3 }), n = 34, L = PIT[1] - PIT[0], zc = (PIT[2] + PIT[3]) / 2, W = PIT[3] - PIT[2];
      for (let i = 0; i < n; i++) { const x = PIT[1] - ((i + 0.5) * L) / n, y = -(i + 1) * 0.16; box(g, step, x, y - 0.5, zc, L / n + 0.002, 0.5, W); box(g, nose, x + L / n / 2 - 0.03, y, zc, 0.05, 0.004, W - 0.2); }
      for (const z of [PIT[2] - 0.05, PIT[3] + 0.05]) box(g, wall, (PIT[0] + PIT[1]) / 2, -6, z, L + 0.2, 6.02, 0.1); box(g, wall, PIT[0] - 0.05, -6, zc, 0.1, 6.02, W);
      for (const z of [PIT[2] + 0.12, PIT[3] - 0.12]) for (const h of [0.75, 0.9]) { const a = Math.atan2(n * 0.16, L), m = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, Math.hypot(L, n * 0.16), 10), M.steel); m.position.set((PIT[0] + PIT[1]) / 2, h - (n * 0.16) / 2, z); m.rotation.z = a - Math.PI / 2; m.castShadow = true; g.add(m); }
    },
    /** 덤불과 원뿔 나무를 잎 뭉치로 바꾼다 */
    swap: (geo: string, m: Any): [THREE.BufferGeometry, THREE.Material] | null => (geo === "ico" ? [ball(), box()] : geo === "cone" && m === M.cypress ? [cone(), box()] : null),
    hedge: (g: THREE.Group, x0: number, x1: number, z: number, y: number, h: number, d: number) => { const n = Math.ceil((x1 - x0) / 1.6), im = new THREE.InstancedMesh(hedge(), box(), n), q = new THREE.Object3D(); for (let i = 0; i < n; i++) { q.position.set(x0 + ((i + 0.5) * (x1 - x0)) / n, y, z); q.scale.set((x1 - x0) / n, h, d); q.updateMatrix(); im.setMatrixAt(i, q.matrix); } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); },
    plant: (g: THREE.Group, x: number, y: number, z: number, s: number) => { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.27 * s, 0.2 * s, 0.5 * s, 24), std("#d8d5cf", { roughness: 0.6 })), m = new THREE.Mesh(potted(), box()); pot.position.set(x, y + 0.25 * s, z); m.position.set(x, y + 1.12 * s, z); m.scale.set(1.05 * s, 1.1 * s, 1.05 * s); m.rotation.y = r() * 6; for (const [a, b] of [[-0.05, 0.12], [0.05, -0.1], [0.01, 0.02]]) { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.009 * s, 0.016 * s, 0.75 * s, 8), bark()); k.position.set(x + a * s, y + 0.82 * s, z + a * 0.6 * s); k.rotation.set(b, 0, -a * 3); g.add(k); } pot.castShadow = m.castShadow = pot.receiveShadow = m.receiveShadow = true; g.add(pot, m); },
    done: () => {
      const o = new THREE.Object3D(), sets = new Map<string, typeof placed>(); for (const p of placed) { const id = [p.k, p.g.id, p.fabric?.id].join(); sets.set(id, [...(sets.get(id) ?? []), p]); }
      for (const l of sets.values()) for (const [part, geo] of Object.entries(shapes[l[0].k]())) { const im = new THREE.InstancedMesh(geo, part === "fabric" ? l[0].fabric! : stuff(part), l.length); l.forEach(({ p }, i) => { o.position.set(p[0], p[1], p[2]); o.rotation.set(0, p[3], 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; l[0].g.add(im); }
      const q = new THREE.Object3D(), list = woods();
      for (const g of new Set(trees.map((t) => t.g))) list.forEach((w, k) => { const l = trees.filter((t) => t.g === g && t.k === k); if (!l.length) return; for (const [geo, m] of [[w.wood, bark()], [w.leaves, leaf()]] as [THREE.BufferGeometry, THREE.Material][]) { const im = new THREE.InstancedMesh(geo, m, l.length); l.forEach((t, i) => { q.position.set(t.x, 0, t.z); q.rotation.set(0, t.a, 0); q.scale.setScalar(t.s); q.updateMatrix(); im.setMatrixAt(i, q.matrix); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); } });
    },
    paintAll: (m: Any) => paintAll(m),
    /** 가게 앞 유리: 안은 바깥보다 어둡고, 유리에는 거리가 비친다 */
    shopfront: (g: THREE.Group, b: THREE.Mesh, x0: number, x1: number, y: number, h: number, z: number) => { (b.material as Any).color.set("#8d8a84"); const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, h), front()); m.position.set((x0 + x1) / 2, y + h / 2, z + 0.03); m.renderOrder = 2; g.add(m); },
    /** 오가는 차: [종류, 차로 z, 속도, 방향, 처음 x, 색] */
    traffic: () => {
      const q = random(1234), out: Any[] = [], lanes: [number, number, number, number][] = [[23, 6.2, -1, 22], [26.2, 8, -1, 27], [29.7, 7.4, 1, 26], [33.2, 7.6, 1, 29], [36.5, 5.6, 1, 38]];
      for (const [z, v, s, gap] of lanes) for (let x = -190 + q() * 14, i = 0; x < 92; x += gap * (0.75 + q() * 0.6), i++) { const k = q(), big = z === 23 || z === 36.5, kind = big && i % 4 === 1 ? "bus" : k < 0.12 ? "truck" : k < 0.5 ? "suv" : "sedan"; out.push([kind, z + (q() - 0.5) * 0.3, v, s, x, kind === "bus" ? (i % 8 === 1 ? "#1f4f9e" : "#2f7a3d") : kind === "truck" ? "#e6e7e8" : k > 0.9 ? "#c9672a" : COLORS[Math.floor(q() * COLORS.length)]]); if (kind === "bus") x += 8; }
      return out;
    },
    /** 거리의 나머지: 점자블록, 울타리, 세워 둔 차, 맞은편과 먼 건물 */
    street: (g: THREE.Group, { box, cyl, paint, T, M, tree, PL, E0 }: Any) => {
      const own = (color: string, o: Look, p = {}) => surface(std(color, p), o), tact = own("#c9992f", { scale: 1.2, grain: 0.12, blot: 0.3, joint: [0.3, 0.3, 0.008, 0.16, 0], depth: 0.004 }), walk = M.pave, soil = own("#5b4d3f", { scale: 1.5, grain: 0.35, blot: 0.35, peb: 0.6, bump: 0.004 }), iron = own("#4a4a4b", { scale: 2, grain: 0.2, blot: 0.2 }, { metalness: 0.5, roughness: 0.6 }); M.soilBed = soil;
      for (const [a, b] of [[-101, -84], [-82, -70], [-68, -26], [-16, 43.5], [53, PL]]) box(g, tact, (a + b) / 2, 0.002, 15.0, b - a, 0.012, 0.3);
      for (const [x, z] of [[-93, 22.2], [-70, 25.4], [-31, 21.8], [-6, 24.5], [12, 22.4], [-128, 24]]) cyl(g, iron, x, -0.139, z, 0.66, 0.008, 0.66); for (const [x, z] of [[-88, 11.4], [-52, 13.6], [-31, 14.2], [-14.6, 13.6]]) box(g, iron, x, 0.001, z, 0.6, 0.008, 0.6);
      const fence = (a: number, b: number, z: number) => { for (let x = a; x <= b + 0.01; x += 2) cyl(g, M.steel, x, 0, z, 0.055, 0.86, 0.055); for (const y of [0.42, 0.84]) box(g, M.steel, (a + b) / 2, y, z, b - a, 0.045, 0.045); };
      fence(-122, -102, 17.75); fence(-96, -88, 17.75); fence(-66, -52, 17.75); fence(-14, -6, 17.75); fence(10, 24, 17.75);
      for (const x of [-25.4, -23.6, -21.8, -20, -18.2]) cyl(g, M.steel, x, x > -24.5 && x < -17.5 ? -0.06 : 0, 17.2, 0.12, 0.8, 0.12);
      box(g, M.spandrel, -36.4, 2.7, 15.9, 8.1, 0.02, 1.6); // 정류장 지붕
      // 표지판: 제한속도 50
      cyl(g, M.steel, -124, 0, 17.3, 0.08, 3.4, 0.08); paint(g, -123.93, 2.7, 17.3, 0.7, 0.7, (q: CanvasRenderingContext2D, W: number, H: number) => { q.fillStyle = "#c4252e"; q.beginPath(); q.arc(W / 2, H / 2, W * 0.49, 0, 7); q.fill(); q.fillStyle = "#fff"; q.beginPath(); q.arc(W / 2, H / 2, W * 0.38, 0, 7); q.fill(); T(q, "50", W / 2, H * 0.53, 34, "#17181c", { w: 900 }); }, { ry: Math.PI / 2, clear: true, day: 0.05 });
      // 세워 둔 차 (로드뷰처럼 건물 앞마당과 길가). 와일리 앞마당은 비행기가 도착하는 길이라 비워 둔다
      for (const [x, z, rot, kind, c] of [[23.4, 11, Math.PI / 2, "suv", "#e8e9ea"], [26.6, 11.2, -Math.PI / 2, "sedan", "#33363b"], [30.2, 11, Math.PI / 2, "suv", "#c9ccd0"], [-60.5, 19.6, Math.PI, "truck", "#e6e7e8"], [-53.6, 19.6, Math.PI, "truck", "#2a5aa8"], [-9, 19.5, Math.PI, "suv", "#8d9297"], [14, 19.5, Math.PI, "sedan", "#e8e9ea"], [20.4, 19.5, Math.PI, "suv", "#16171a"], [-128, 19.5, Math.PI, "sedan", "#c9ccd0"], [-21.2, -7, Math.PI / 2, "suv", "#d9dadb"]] as [number, number, number, string, string][]) car(g, x, z > 18 ? -0.14 : x === -21.2 ? -0.06 : 0, z, rot, null, kind, c);
      // 맞은편과 먼 거리: 분위기를 위한 건물. 실제 배치를 재현한 것은 아니다
      const walls = cityWalls(), q = random(777); g.add(north); const block = (g: THREE.Group, x0: number, x1: number, z0: number, z1: number, h: number) => { const m = walls[Math.floor(q() * walls.length)]; box(g, m, (x0 + x1) / 2, -0.1, (z0 + z1) / 2, x1 - x0, h, z1 - z0); box(g, M.concrete, (x0 + x1) / 2, h - 0.1, (z0 + z1) / 2, x1 - x0 - 0.8, 1.1, z1 - z0 - 0.8); box(g, M.concrete, x0 + (x1 - x0) * (0.3 + q() * 0.4), h, z0 + (z1 - z0) * 0.5, 4, 3.2, 4); };
      for (const [a, b] of [[E0 - 260, E0], [PL, PL + 260]]) { box(g, M.road, (a + b) / 2, -0.35, 28.1, b - a, 0.21, 20.2); box(g, walk, (a + b) / 2, -0.35, -1.5, b - a, 0.35, 39); box(g, walk, (a + b) / 2, -0.35, 58, b - a, 0.35, 39.6); for (const z of [27.95, 28.25]) box(g, M.yline, (a + b) / 2, -0.139, z, b - a, 0.012, 0.12); for (let x = a + 3; x < b; x += 6.2) for (const z of [21.4, 24.6, 31.6, 34.8]) box(g, M.line, x, -0.139, z, 3, 0.012, 0.13); }
      box(g, walk, (E0 + PL) / 2, -0.36, 62, PL - E0, 0.35, 34);
      for (let x = E0 - 250; x < PL + 250; ) { const w = 16 + q() * 16; if (Math.abs(x + w / 2 + 172) > 20) block(north, x, x + w - 1.5, 45.5, 64, x < -120 ? 9 + q() * 8 : 16 + q() * 34); x += w; }
      for (let x = E0 - 250; x < PL + 250; ) { const w = 18 + q() * 16; if (x > PL || x + w < E0) block(g, x, x + w - 1.5, -16, 8, x < 0 ? 9 + q() * 7 : 14 + q() * 20); if (Math.abs(x + w / 2 + 172) > 20) block(g, x, x + w - 1.5, -58, -30, x > 6 && x < 150 ? 7 + q() * 5 : x > -60 && x <= 6 ? 13 + q() * 7 : 14 + q() * 14); x += w; }
      // 인도의 느티나무 줄: 버스 정류장, 지하철 출구, 골목, 와일리 앞은 비운다
      const free = (x: number) => ![[-116, -84], [-50, -16.5], [-9, 6.4], [43, 54], [-160, -156]].some(([a, b]) => x > a && x < b);
      for (let x = -131; x > -156; x -= 7.2) tree(g, x, 16.3, x === -131 ? 0.69 : 0.78 + q() * 0.08); for (let x = -82; x < PL; x += 7.3) if (free(x)) tree(g, x, 16.3, 0.94 + q() * 0.16); for (const x of [-190, -197]) tree(g, x, 12, 0.9);
      for (let x = E0 - 160; x < PL + 170; x += 9.5) { if (x < E0 - 4 || x > PL + 4) { tree(g, x, 16.2, 0.8 + q() * 0.15); } if (Math.abs(x + 172) > 14 && Math.abs(x + 141) > 5) tree(north, x, 40.6, 0.85 + q() * 0.2); }
    },
  };
};
const front = () => FRONT(), FRONT = (() => { let m: THREE.MeshStandardMaterial | undefined; return () => (m ??= glassy(std("#10171a"), "#10171a", 0.22, 1.25, 0.001)); })();
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const ball = lazy(() => bush(5, "ball", 170, 0.3)), potted = lazy(() => bush(21, "pot", 640, 0.19)), cone = lazy(() => bush(8, "cone", 420, 0.2)), hedge = lazy(() => bush(13, "hedge", 420, 0.2));

/** 재료의 색과 질감을 실제 거리 재료로 */
const paintAll = (M: Any) => {
  const set = (k: string, color: string | null, o: Look = {}, p: Record<string, unknown> = {}) => { const m = M[k]; if (!m) return; if (color) m.color.set(color); Object.assign(m, { envMapIntensity: 1, flatShading: false }, p); surface(m, { joint: m.userData.joint, ...o }); };
  // 바닥
  set("road", "#4f5052", { scale: 0.9, grain: 0.16, blot: 0.3, peb: 0.8, bump: 0.0022, rough: 0.2, lane: true }, { roughness: 0.88 });
  set("alley", "#5d5d5e", { scale: 0.9, grain: 0.16, blot: 0.32, peb: 0.6, bump: 0.002, rough: 0.2 });
  for (const k of ["line", "yline"]) set(k, k === "line" ? "#d9d9d4" : "#d39a22", { scale: 0.9, grain: 0.18, blot: 0.4, peb: 0.35, bump: 0.001 }, { roughness: 0.75 });
  set("pave", "#a9a59d", { scale: 1.1, grain: 0.12, blot: 0.26, bump: 0.0014, joint: [0.3, 0.15, 0.007, 0.26, 0.5], depth: 0.003, tint: 0.1, hole: true });
  set("court", "#b7b0a4", { scale: 1.0, grain: 0.12, blot: 0.2, bump: 0.001, joint: [0.6, 0.6, 0.008, 0.14, 0], depth: 0.003, dirt: 0.2 });
  set("tile", "#b9ab98", { scale: 1.0, grain: 0.08, blot: 0.12, bump: 0.0008, joint: [0.6, 0.6, 0.0035, 0.07, 0], depth: 0.0008 }, { roughness: 0.26 });
  set("soil", "#5b4d3f", { scale: 1.5, grain: 0.3, blot: 0.3, hole: true });
  // 돌과 벽돌
  set("panel", "#cfcac0", { scale: 1.2, grain: 0.12, blot: 0.13, bump: 0.0009, joint: [0.9, 0.45, 0.009, 0.09, 0], dirt: 0.22, tint: 0.04 }, { roughness: 0.7 });
  set("stone", "#c4bdb1", { scale: 1.2, grain: 0.12, blot: 0.16, bump: 0.001, dirt: 0.25 });
  set("granite", "#45474c", { scale: 1.6, grain: 0.34, blot: 0.16, bump: 0.0004, joint: [1.2, 0.8, 0.008, 0.12, 0], dirt: 0.15 }, { roughness: 0.36 });
  set("spandrel", "#26282c", { scale: 1.2, grain: 0.1, blot: 0.12, bump: 0.0004 }, { roughness: 0.4 });
  set("brown", "#a9775f", { scale: 1.4, grain: 0.22, blot: 0.2, bump: 0.0009, joint: [1.1, 0.55, 0.01, 0.16, 0], dirt: 0.25, tint: 0.08 }, { roughness: 0.62 });
  set("brown2", "#cba78f", { scale: 1.4, grain: 0.18, blot: 0.16, bump: 0.0008, joint: [1.1, 0.55, 0.01, 0.1, 0], dirt: 0.1 });
  for (const k of ["redBrick", "darkBrick", "brick"]) set(k, null, { scale: 1.5, grain: 0.2, blot: 0.2, bump: 0.002, depth: 0.006, tint: 0.14, dirt: 0.2 });
  for (const k of ["tileW", "greyWall", "beige", "plaster", "concrete", "slab", "massTop"]) set(k, null, { scale: 1.1, grain: 0.1, blot: 0.2, bump: 0.0012, dirt: 0.25 });
  set("white", "#d8d6d0", { scale: 1.1, grain: 0.08, blot: 0.13, bump: 0.0007, dirt: 0.15 }, { roughness: 0.7 }); set("awning", "#b9bab8", { scale: 1.1, grain: 0.07, blot: 0.12, bump: 0.0005, dirt: 0.12 }, { roughness: 0.5 });
  // 쇠와 플라스틱
  for (const [k, c, rg, me] of [["frame", "#23252a", 0.4, 0.5], ["alum", "#8b9096", 0.38, 0.7], ["bar", "#5b7078", 0.4, 0.6], ["beam", "#56655f", 0.45, 0.4], ["steel", "#a8abaf", 0.32, 0.85], ["signBox", "#2b2d32", 0.5, 0.2], ["black", "#1d1d20", 0.55, 0.1], ["fin", "#b5ab93", 0.5, 0.2], ["pot", "#4b4c4e", 0.7, 0]] as [string, string, number, number][]) set(k, c, { scale: 1.4, grain: 0.05, blot: 0.1, bump: 0.0003, rough: 0.14 }, { roughness: rg, metalness: me });
  // 나무와 천
  set("wood", "#a8743f", { scale: 0.9, grain: 0.06, blot: 0.12, fiber: 0.2, bump: 0.0008, depth: 0.002, tint: 0.08 }, { roughness: 0.48 }); set("walnut", "#54382a", { scale: 0.9, fiber: 0.22, blot: 0.1 }, { roughness: 0.45 }); set("ash", "#b98a55", { scale: 0.9, fiber: 0.16 }, { roughness: 0.5 });
  set("yellow", "#b58a2c", { scale: 3, grain: 0.14, blot: 0.1, bump: 0.002 }, { roughness: 0.95 }); set("orange", "#a9502c", { scale: 3, grain: 0.14, blot: 0.1, bump: 0.002 }, { roughness: 0.95 }); set("carpet", "#6a6a6e", { scale: 2.4, grain: 0.24, blot: 0.12, bump: 0.002 }, { roughness: 1 });
  set("violet", "#756d92", { scale: 3, grain: 0.12, blot: 0.08, bump: 0.001 }, { roughness: 0.95 }); set("purple", "#4a2f8c", { scale: 3, grain: 0.06, blot: 0.08, bump: 0.0005 }, { roughness: 0.8 });
  const ui = screenMap(); for (const k of ["screen", "screen2"]) { M[k].color.set("#07080a"); M[k].emissive.set("#ffffff"); M[k].emissiveMap = ui; M[k].roughness = 0.25; M[k].needsUpdate = true; }
  set("trunk", "#6d6258", { scale: 1.6 }); set("hedge", "#2f4324", { scale: 1.5, grain: 0.4, blot: 0.3 });
  // 유리
  glassy(M.glass, "#1b2529", 0.3, 1.25); glassy(M.curtain, "#1a3a52", 0.84, 1.45, 0.0016); glassy(M.clear, "#cfdad8", 0.07, 1.0); glassy(M.exitGlass, "#1f4a40", 0.62, 1.2); M.exitGlass.side = THREE.DoubleSide;
  for (const [k, c] of [["mint", "#3a4c4c"], ["blue", "#27527e"]]) set(k, c, { scale: 0.5, grain: 0, blot: 0.25, bump: 0, rough: 0.02 }, { roughness: 0.06, metalness: 0.55, envMapIntensity: 1.5 });
  for (const [k, c] of [["mintLit", "#66726f"], ["blueLit", "#4f6d8c"]]) set(k, c, { scale: 0.5, grain: 0, blot: 0.35, bump: 0, rough: 0.05 }, { roughness: 0.09, metalness: 0.5, envMapIntensity: 1.5, emissiveIntensity: 0 });
};
export const colors = (M: Any) => { M.blue?.color.set("#5c6b79"); M.blueLit?.color.set("#75838e"); // 파란 유리는 하늘빛이 조금 도는 짙은 회색으로
  for (const m of Object.values(M) as Any[]) if (m?.isMaterial) m.userData.real = m.color?.clone(); };
/** 멀리 보이는 건물의 벽: 창이 줄지어 있다 */
export const cityWalls = () => [["#a7a49d", [3.1, 3.4, 0.2, 0.26]], ["#77797d", [1.6, 3.5, 0.08, 0.2]], ["#c3bdb0", [3.6, 3.3, 0.26, 0.28]], ["#8a5f4d", [3.2, 3.4, 0.22, 0.27]], ["#5d6f7e", [1.4, 3.6, 0.05, 0.14]], ["#d2cfc8", [2.6, 3.2, 0.2, 0.3]]].map(([c, g]) => surface(std(c as string, { roughness: 0.75 }), { scale: 0.4, grain: 0.08, blot: 0.2, bump: 0.0008, dirt: 0.15, grid: [...(g as number[]), 3.6] }));
export type Kit = ReturnType<typeof createKit>;
export { glassy, surface, std };
