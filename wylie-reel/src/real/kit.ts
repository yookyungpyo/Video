import * as THREE from "three";
import { Parts, bus, sedan, truck } from "./cars";
import { CLOTHES, Figure, Pose, armOf, figure, pick, random } from "./people";
import { bush, leafMaterial, zelkova } from "./plants";
import { Look, glassy, surface } from "./surface";

// 모형(model.js)의 나무, 차, 사람, 재료를 실사 모드로 바꿔 끼운다.
type Any = any;
const std = (color: string, o: Record<string, unknown> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, envMapIntensity: 1, ...o });
const cloth = (color: string, o: Look = {}) => surface(std(color, { roughness: 0.92 }), { scale: 3.2, grain: 0.06, blot: 0.12, bump: 0.0011, rough: 0.05, local: true, ...o });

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
  // 사람
  const wear = by((c) => cloth(c)), skin = by((c) => surface(std(c, { roughness: 0.58 }), { scale: 4, grain: 0.05, blot: 0.05, bump: 0.0006, rough: 0.05, local: true })), hairM = by((c) => surface(std(c, { roughness: 0.55 }), { scale: 3, grain: 0.3, blot: 0.2, bump: 0.006, local: true })), shoe = by((c) => std(c, { roughness: 0.7 })), ink = once(() => std("#1c1512", { roughness: 0.4 })), lip = once(() => std("#a8615a", { roughness: 0.6 }));
  const TOP: Record<string, string[]> = { purple: ["#4d3d7a", "#2c3549", "#e4e2dc", "#5d4f86", "#6f7680"], yellow: ["#b88a34"], orange: ["#a65a34"], white: ["#e4e2dc", "#cfd6dc"], steel: ["#8d949c"], black: ["#25262b"], denim: ["#34425c"], violet: ["#9a90b4"] };
  const dress = (g: THREE.Group, f: Figure, top: string, coat: boolean, seed = r) => {
    const mats = { top: wear(top), inner: wear(coat ? "#ecebe6" : top), pants: wear(pick(CLOTHES.pants, seed)), skin: skin(pick(CLOTHES.skin, seed)), hair: hairM(pick(CLOTHES.hair, seed)), shoes: shoe(pick(CLOTHES.shoes, seed)), dark: ink(), lip: lip() } as Record<string, THREE.Material>;
    for (const k in f) { const m = new THREE.Mesh((f as Any)[k], mats[k]); m.castShadow = k !== "dark" && k !== "lip" && k !== "inner"; m.receiveShadow = true; g.add(m); } return mats;
  };
  let M: Any = null; const topOf = (m: Any) => pick(TOP[Object.keys(TOP).find((k) => M?.[k] === m) ?? "steel"], r);
  const people = (g0: THREE.Group, x: number, y: number, z: number, rot: number, m: Any, pose: Pose, h = 0.024) => { const g = new THREE.Group(), coat = r() > 0.45; g.position.set(x, y, z); g.rotation.y = rot; g.scale.setScalar(0.95 + r() * 0.08); dress(g, figure(pose, r() > 0.55, coat, h), topOf(m), coat); g0.add(g); return g; };

  return {
    M: (m: Any) => { M = m; },
    tree: (g: THREE.Group, x: number, z: number, s: number) => { trees.push({ g, x, z, s, a: r() * 6.28, k: trees.length % 3 }); },
    car, vehicle, people,
    person: (g0: THREE.Group, x: number, y: number, z: number, rot: number, m: Any, crew: Any[]) => { const walking = y < 0.1 && Math.abs(Math.sin(rot)) > 0.9 && (z > 12 || x < -12), g = people(g0, x, y, z, rot, m, walking ? (crew.length % 2 ? "walk" : "walk2") : crew.length % 3 === 1 ? "talk" : "stand"); crew.push({ g, x, y, z, r: rot }); },
    sit: (g0: THREE.Group, x: number, y: number, z: number, rot: number, m: Any) => { people(g0, x, y, z, rot, m, "sit", 0.028); },
    /** 비행기를 던지고 받는 사람: 팔만 따로 움직인다 */
    thrower: (g0: THREE.Group, x: number, y: number, z: number, rot: number, name: string) => {
      const g = new THREE.Group(); g0.add(g); g.position.set(x, y, z); g.rotation.y = rot;
      const top = name === "start" ? "#3d3560" : "#a67c35", seed = random(name === "start" ? 9001 : 77), mats = dress(g, figure("still", false, true, 0.012), top, true, seed), SH = new THREE.Vector3(0.182, 1.392, 0);
      const arms = [1, -1].map((s) => { const p = new THREE.Group(), a = armOf(0.012, s); p.position.set(SH.x * s, SH.y, SH.z); for (const [q, m] of [[a.sleeve, mats.top], [a.hand, mats.skin]] as [THREE.BufferGeometry, THREE.Material][]) { const e = new THREE.Mesh(q, m); e.castShadow = e.receiveShadow = true; p.add(e); } g.add(p); return p; });
      const turn = (t: number, s: number) => new THREE.Euler(-t, 0, -s * (-0.07 + 0.29 * Math.min(1, Math.max(0, t / 1.3))));
      return { g, pose: (l: number, rt: number) => [l, rt].forEach((t, i) => arms[i].rotation.copy(turn(t, i ? -1 : 1))), hand: (a: number, t: number) => new THREE.Vector3(a * 0.004, -0.58, 0.04).applyEuler(turn(t, a)).add(new THREE.Vector3(SH.x * a, SH.y, SH.z)) };
    },
    /** 덤불과 원뿔 나무를 잎 뭉치로 바꾼다 */
    swap: (geo: string, m: Any): [THREE.BufferGeometry, THREE.Material] | null => (geo === "ico" ? [ball(), box()] : geo === "cone" && m === M.cypress ? [cone(), box()] : null),
    hedge: (g: THREE.Group, x0: number, x1: number, z: number, y: number, h: number, d: number) => { const n = Math.ceil((x1 - x0) / 1.6), im = new THREE.InstancedMesh(hedge(), box(), n), q = new THREE.Object3D(); for (let i = 0; i < n; i++) { q.position.set(x0 + ((i + 0.5) * (x1 - x0)) / n, y, z); q.scale.set((x1 - x0) / n, h, d); q.updateMatrix(); im.setMatrixAt(i, q.matrix); } im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); },
    plant: (g: THREE.Group, x: number, y: number, z: number, s: number) => { const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.27 * s, 0.2 * s, 0.5 * s, 24), std("#d8d5cf", { roughness: 0.6 })), m = new THREE.Mesh(potted(), box()); pot.position.set(x, y + 0.25 * s, z); m.position.set(x, y + 1.15 * s, z); m.scale.set(1.0 * s, 1.35 * s, 1.0 * s); pot.castShadow = m.castShadow = pot.receiveShadow = m.receiveShadow = true; g.add(pot, m); },
    done: () => {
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
    street: (g: THREE.Group, { box, cyl, paint, T, M, tree, person, PL, E0 }: Any) => {
      const own = (color: string, o: Look, p = {}) => surface(std(color, p), o), tact = own("#c9992f", { scale: 1.2, grain: 0.12, blot: 0.3, joint: [0.3, 0.3, 0.008, 0.16, 0], depth: 0.004 }), walk = M.pave, soil = own("#5b4d3f", { scale: 1.5, grain: 0.35, blot: 0.35, peb: 0.6, bump: 0.004 }), iron = own("#4a4a4b", { scale: 2, grain: 0.2, blot: 0.2 }, { metalness: 0.5, roughness: 0.6 }); M.soilBed = soil;
      for (const [a, b] of [[-101, -84], [-82, -70], [-68, -26], [-16, 43.5], [53, PL]]) box(g, tact, (a + b) / 2, 0.002, 15.0, b - a, 0.012, 0.3);
      for (const [x, z] of [[-93, 22.2], [-70, 25.4], [-31, 21.8], [-6, 24.5], [12, 22.4], [-128, 24]]) cyl(g, iron, x, -0.139, z, 0.66, 0.008, 0.66); for (const [x, z] of [[-88, 11.4], [-52, 13.6], [-31, 14.2], [-14.6, 13.6]]) box(g, iron, x, 0.001, z, 0.6, 0.008, 0.6);
      const fence = (a: number, b: number, z: number) => { for (let x = a; x <= b + 0.01; x += 2) cyl(g, M.steel, x, 0, z, 0.055, 0.86, 0.055); for (const y of [0.42, 0.84]) box(g, M.steel, (a + b) / 2, y, z, b - a, 0.045, 0.045); };
      fence(-122, -102, 17.75); fence(-96, -88, 17.75); fence(-66, -52, 17.75); fence(-14, -6, 17.75); fence(10, 24, 17.75);
      for (const x of [-25.4, -23.6, -21.8, -20, -18.2]) cyl(g, M.steel, x, x > -24.5 && x < -17.5 ? -0.06 : 0, 17.2, 0.12, 0.8, 0.12);
      box(g, M.spandrel, -36.4, 2.7, 15.9, 8.1, 0.02, 1.6); // 정류장 지붕
      // 표지판: 제한속도 50
      cyl(g, M.steel, -124, 0, 17.3, 0.08, 3.4, 0.08); paint(g, -123.93, 2.7, 17.3, 0.7, 0.7, (q: CanvasRenderingContext2D, W: number, H: number) => { q.fillStyle = "#c4252e"; q.beginPath(); q.arc(W / 2, H / 2, W * 0.49, 0, 7); q.fill(); q.fillStyle = "#fff"; q.beginPath(); q.arc(W / 2, H / 2, W * 0.38, 0, 7); q.fill(); T(q, "50", W / 2, H * 0.53, 34, "#17181c", { w: 900 }); }, { ry: Math.PI / 2, clear: true, day: 0.05 });
      // 세워 둔 차 (로드뷰처럼 건물 앞마당과 길가)
      for (const [x, z, rot, kind, c] of [[-8.3, 10.5, 0, "suv", "#e8e9ea"], [10.6, 11.2, Math.PI, "sedan", "#17181a"], [23.4, 11, Math.PI / 2, "suv", "#e8e9ea"], [26.6, 11.2, -Math.PI / 2, "sedan", "#33363b"], [30.2, 11, Math.PI / 2, "suv", "#c9ccd0"], [-60.5, 19.6, Math.PI, "truck", "#e6e7e8"], [-53.6, 19.6, Math.PI, "truck", "#2a5aa8"], [-9, 19.5, Math.PI, "suv", "#8d9297"], [14, 19.5, Math.PI, "sedan", "#e8e9ea"], [20.4, 19.5, Math.PI, "suv", "#16171a"], [-128, 19.5, Math.PI, "sedan", "#c9ccd0"], [-21.2, -7, Math.PI / 2, "suv", "#d9dadb"]] as [number, number, number, string, string][]) car(g, x, z > 18 ? -0.14 : x === -21.2 ? -0.06 : 0, z, rot, null, kind, c);
      // 오가는 사람
      for (const [x, z, d, m] of [[-105, 11.6, -1, "steel"], [-112, 10.6, 1, "white"], [-113.2, 11.3, 1, "denim"], [-124, 11, -1, "black"], [-95.5, 10.4, 1, "white"], [-34, 11.6, 1, "denim"], [-29.5, 14.2, -1, "denim"], [-28.3, 13.4, -1, "orange"], [-20.4, 13.6, 1, "black"], [-14.5, 12.4, -1, "white"], [-13.4, 13.2, -1, "purple"], [15, 13.4, -1, "steel"], [22, 12.8, 1, "white"], [-61, 12.6, 1, "black"], [-74, 13, -1, "white"]] as [number, number, number, string][]) person(g, x, x > -24.5 && x < -17.5 ? -0.06 : 0.02, z, (d * Math.PI) / 2, M[m]);
      // 맞은편과 먼 거리: 분위기를 위한 건물. 실제 배치를 재현한 것은 아니다
      const walls = cityWalls(), q = random(777), block = (x0: number, x1: number, z0: number, z1: number, h: number) => { const m = walls[Math.floor(q() * walls.length)]; box(g, m, (x0 + x1) / 2, -0.1, (z0 + z1) / 2, x1 - x0, h, z1 - z0); box(g, M.concrete, (x0 + x1) / 2, h - 0.1, (z0 + z1) / 2, x1 - x0 - 0.8, 1.1, z1 - z0 - 0.8); box(g, M.concrete, x0 + (x1 - x0) * (0.3 + q() * 0.4), h, z0 + (z1 - z0) * 0.5, 4, 3.2, 4); };
      for (const [a, b] of [[E0 - 260, E0], [PL, PL + 260]]) { box(g, M.road, (a + b) / 2, -0.35, 28.1, b - a, 0.21, 20.2); box(g, walk, (a + b) / 2, -0.35, -1.5, b - a, 0.35, 39); box(g, walk, (a + b) / 2, -0.35, 58, b - a, 0.35, 39.6); for (const z of [27.95, 28.25]) box(g, M.yline, (a + b) / 2, -0.139, z, b - a, 0.012, 0.12); for (let x = a + 3; x < b; x += 6.2) for (const z of [21.4, 24.6, 31.6, 34.8]) box(g, M.line, x, -0.139, z, 3, 0.012, 0.13); }
      box(g, walk, (E0 + PL) / 2, -0.36, 62, PL - E0, 0.35, 34);
      for (let x = E0 - 250; x < PL + 250; ) { const w = 16 + q() * 16; if (Math.abs(x + w / 2 + 172) > 20) block(x, x + w - 1.5, 45.5, 64, x < -120 ? 9 + q() * 8 : 16 + q() * 34); x += w; }
      for (let x = E0 - 250; x < PL + 250; ) { const w = 18 + q() * 16; if (x > PL || x + w < E0) block(x, x + w - 1.5, -16, 8, x < 0 ? 9 + q() * 7 : 14 + q() * 20); if (Math.abs(x + w / 2 + 172) > 20) block(x, x + w - 1.5, -58, -30, x > -160 && x < PL ? 22 + q() * 26 : 12 + q() * 12); x += w; }
      // 인도의 느티나무 줄: 버스 정류장, 지하철 출구, 골목, 와일리 앞은 비운다
      const free = (x: number) => ![[-116, -84], [-50, -16.5], [-9, 6.4], [43, 54], [-160, -156]].some(([a, b]) => x > a && x < b);
      for (let x = -131; x > -156; x -= 7.2) tree(g, x, 16.3, x === -131 ? 0.69 : 0.78 + q() * 0.08); for (let x = -82; x < PL; x += 7.3) if (free(x)) tree(g, x, 16.3, 0.94 + q() * 0.16); for (const x of [-190, -197]) tree(g, x, 12, 0.9);
      for (let x = E0 - 160; x < PL + 170; x += 9.5) { if (x < E0 - 4 || x > PL + 4) { tree(g, x, 16.2, 0.8 + q() * 0.15); } if (Math.abs(x + 172) > 14 && Math.abs(x + 141) > 5) tree(g, x, 40.6, 0.85 + q() * 0.2); }
    },
  };
};
const front = () => FRONT(), FRONT = (() => { let m: THREE.MeshStandardMaterial | undefined; return () => (m ??= glassy(std("#10171a"), "#10171a", 0.22, 1.25, 0.001)); })();
const lazy = <T,>(f: () => T) => { let v: T | undefined; return () => (v ??= f()); };
const ball = lazy(() => bush(5, "ball", 170, 0.3)), potted = lazy(() => bush(21, "ball", 420, 0.2)), cone = lazy(() => bush(8, "cone", 420, 0.2)), hedge = lazy(() => bush(13, "hedge", 420, 0.2));

/** 재료의 색과 질감을 실제 거리 재료로 */
const paintAll = (M: Any) => {
  const set = (k: string, color: string | null, o: Look = {}, p: Record<string, unknown> = {}) => { const m = M[k]; if (!m) return; if (color) m.color.set(color); Object.assign(m, { envMapIntensity: 1, flatShading: false }, p); surface(m, { joint: m.userData.joint, ...o }); };
  // 바닥
  set("road", "#4f5052", { scale: 0.9, grain: 0.16, blot: 0.3, peb: 0.8, bump: 0.0022, rough: 0.2, lane: true }, { roughness: 0.88 });
  set("alley", "#5d5d5e", { scale: 0.9, grain: 0.16, blot: 0.32, peb: 0.6, bump: 0.002, rough: 0.2 });
  for (const k of ["line", "yline"]) set(k, k === "line" ? "#d9d9d4" : "#d39a22", { scale: 0.9, grain: 0.18, blot: 0.4, peb: 0.35, bump: 0.001 }, { roughness: 0.75 });
  set("pave", "#a9a59d", { scale: 1.1, grain: 0.12, blot: 0.26, bump: 0.0014, joint: [0.3, 0.15, 0.007, 0.26, 0.5], depth: 0.003, tint: 0.1 });
  set("court", "#b7b0a4", { scale: 1.0, grain: 0.12, blot: 0.2, bump: 0.001, joint: [0.6, 0.6, 0.008, 0.14, 0], depth: 0.003, dirt: 0.2 });
  set("tile", "#b9ab98", { scale: 1.0, grain: 0.08, blot: 0.12, bump: 0.0008, joint: [0.6, 0.6, 0.006, 0.08, 0] }, { roughness: 0.3 });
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
  set("trunk", "#6d6258", { scale: 1.6 }); set("hedge", "#2f4324", { scale: 1.5, grain: 0.4, blot: 0.3 });
  // 유리
  glassy(M.glass, "#1b2529", 0.3, 1.25); glassy(M.curtain, "#1a3a52", 0.84, 1.45, 0.0016); glassy(M.clear, "#cfdad8", 0.07, 1.0); glassy(M.exitGlass, "#1f4a40", 0.62, 1.2); M.exitGlass.side = THREE.DoubleSide;
  for (const [k, c] of [["mint", "#3a4c4c"], ["blue", "#27527e"]]) set(k, c, { scale: 0.5, grain: 0, blot: 0.25, bump: 0, rough: 0.02 }, { roughness: 0.06, metalness: 0.55, envMapIntensity: 1.5 });
  for (const [k, c] of [["mintLit", "#66726f"], ["blueLit", "#4f6d8c"]]) set(k, c, { scale: 0.5, grain: 0, blot: 0.35, bump: 0, rough: 0.05 }, { roughness: 0.09, metalness: 0.5, envMapIntensity: 1.5, emissiveIntensity: 0 });
};
/** 멀리 보이는 건물의 벽: 창이 줄지어 있다 */
export const cityWalls = () => [["#a7a49d", [3.1, 3.4, 0.2, 0.26]], ["#77797d", [1.6, 3.5, 0.08, 0.2]], ["#c3bdb0", [3.6, 3.3, 0.26, 0.28]], ["#8a5f4d", [3.2, 3.4, 0.22, 0.27]], ["#5d6f7e", [1.4, 3.6, 0.05, 0.14]], ["#d2cfc8", [2.6, 3.2, 0.2, 0.3]]].map(([c, g]) => surface(std(c as string, { roughness: 0.75 }), { scale: 0.4, grain: 0.08, blot: 0.2, bump: 0.0008, dirt: 0.15, grid: [...(g as number[]), 3.6] }));
export type Kit = ReturnType<typeof createKit>;
export { glassy, surface, std };
