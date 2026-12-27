import * as THREE from "three";
import { glassy, surface } from "./surface";

// 와일리 1층 라운지. 회사 인스타그램과 홈페이지에 공개된 사진을 보고 맞췄다:
// 회색 벽돌벽, 드러난 콘크리트 천장과 검은 레일 조명, 커피 바와 베이지 수납장, 큰 나무, 긴 원목 탁자와 갈색 의자, 노랑과 빨강 안락의자, 계단 좌석.
// 좌표(m): 바가 있는 벽이 x -10.6, 엘리베이터 벽이 x 6.8, 길 쪽 유리가 z 7, 계단 좌석이 z -8.2

type Any = any;
const std = (color: string, o: Record<string, unknown> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, envMapIntensity: 1, ...o });
/** 엘리베이터 문(가운데 z), 문 폭의 반, 문 높이 */
export const LIFT = { x: 6.8, z: -2.6, half: 0.5, h: 2.15 };
/** 아이디어 벽(엘리베이터 옆 흰 판) [z0, z1, 아래, 위] */
export const BOARD = { x: 6.66, z0: -7.55, z1: -3.55, y0: 0.72, y1: 2.72 };
/** 탁자 [x, z, 윗면 높이] */
export const TABLES = { long: [-7.6, 0.2, 0.75], round: [0.6, 2.7, 0.74], low: [-3.5, -1.8, 0.42], side: [-5.9, -3.2, 0.74] } as const;

const signMap = () => { // 비상구 표시: 초록 바탕에 달리는 사람
  const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = 256; c.height = 128; g.fillStyle = "#0d8f4f"; g.fillRect(0, 0, 256, 128); g.fillStyle = "#f2fff6"; g.fillRect(150, 18, 64, 92); g.strokeStyle = "#f2fff6"; g.lineWidth = 11; g.lineCap = "round"; for (const l of [[92, 48, 80, 76], [80, 76, 100, 92], [80, 76, 58, 98], [92, 50, 116, 62], [90, 50, 68, 60]]) { g.beginPath(); g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]); g.stroke(); } g.beginPath(); g.arc(98, 30, 10, 0, 7); g.fill();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
};
const machineMap = () => { const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = 128; c.height = 128; g.fillStyle = "#0e2a52"; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 6; i++) { g.fillStyle = ["#e9eef6", "#9cc3f2", "#e9b25f", "#7fb0ea", "#e9eef6", "#c98a4a"][i]; g.beginPath(); g.arc(28 + (i % 3) * 36, 46 + Math.floor(i / 3) * 40, 13, 0, 7); g.fill(); } const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };

export const dressLounge = (g: THREE.Group, { box, cyl, put, M, c }: Any, kit: { tree: Any; plant: Any; seat: Any }) => {
  const own = (color: string, o: Any, p = {}) => surface(std(color, p), o), glow = (color: string, k: number, p = {}) => std(color, { emissive: color, emissiveIntensity: k, ...p });
  const floor = own("#5f5950", { scale: 0.55, grain: 0.1, blot: 0.55, bump: 0.0004, rough: 0.16 }, { roughness: 0.42 });
  const brick = own("#7f807d", { scale: 1.5, grain: 0.16, blot: 0.14, bump: 0.0022, joint: [0.39, 0.068, 0.012, 0.26, 0.5], depth: 0.007 }, { roughness: 0.86 }), pale = own("#a6a39c", { scale: 1.5, grain: 0.16, blot: 0.12, bump: 0.0022, joint: [0.39, 0.068, 0.012, 0.22, 0.5], depth: 0.007 }, { roughness: 0.86 });
  const dark = own("#3d4042", { scale: 1.1, grain: 0.05, blot: 0.12 }), raw = own("#665f55", { scale: 0.8, grain: 0.14, blot: 0.42, fiber: 0.14, bump: 0.0024, joint: [1.8, 0.9, 0.01, 0.1, 0], depth: 0.002 }), beige = own("#a08f79", { scale: 1.2, grain: 0.03, blot: 0.05 }, { roughness: 0.62 }), terrazzo = own("#a5a29a", { scale: 2.2, grain: 0.2, blot: 0.12, peb: 0.35, bump: 0.0004 }, { roughness: 0.42 });
  const walnut = own("#7b4a2b", { scale: 0.8, fiber: 0.34, blot: 0.2, grain: 0.05, bump: 0.0004 }, { roughness: 0.3 }), oak = own("#b78f5e", { scale: 0.9, fiber: 0.24, blot: 0.12, joint: [2.2, 0.12, 0.004, 0.14, 0.5], depth: 0.001 }, { roughness: 0.5 }), iron = std("#17181a", { roughness: 0.5, metalness: 0.4 }), steel = std("#b4b7ba", { roughness: 0.34, metalness: 0.85 });
  const B = (m: Any, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => box(g, m, (x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
  const X = -10.6, CX = 6.7, Z = -8.0, FRONT = 6.9;
  // 바닥과 천장
  B(floor, X, CX, -0.004, 0.008, Z, FRONT); B(raw, X, CX, c - 0.04, c, Z, FRONT); for (const x of [-7.6, -1, 4.9]) B(raw, x - 0.28, x + 0.28, c - 0.42, c - 0.03, Z, FRONT); for (const z of [-4.2, 1.8]) B(raw, X, CX, c - 0.34, c - 0.03, z - 0.22, z + 0.22);
  // 검은 레일과 원통 조명: 바와 나란히 걸려 있다
  const lit = glow("#ffe9c8", 7), can = std("#101113", { roughness: 0.55 }), rail = 3.02;
  for (const [i, x] of [-9.9, -8.7, -7.3, -5.5, -3.4, -1.0, 1.6, 4.2].entries()) { const y = i < 3 ? rail - 0.02 * i : rail + 0.12; B(iron, x - 0.02, x + 0.02, y, y + 0.04, Z + 0.5, FRONT - 0.4); for (let z = -6.6 + (i % 2) * 0.6; z < 6.2; z += 1.45) { cyl(g, can, x, y - 0.25, z, 0.09, 0.2, 0.09); cyl(g, iron, x, y - 0.06, z, 0.02, 0.07, 0.02); cyl(g, lit, x, y - 0.253, z, 0.066, 0.004, 0.066); } for (let z = -6; z < 6.5; z += 3) cyl(g, iron, x, y + 0.03, z, 0.012, c - y, 0.012); }
  for (const z of [-3.6, 2.9]) B(iron, X + 0.5, CX - 0.6, rail + 0.04, rail + 0.08, z - 0.02, z + 0.02);
  for (const [z, d, y] of [[-1.6, 0.16, 0.46], [3.5, 0.11, 0.4], [0.7, 0.07, 0.5]]) put("cyl", g, steel, X + 0.2, c - y, z, d, CX - X - 0.4, d, 0, 0, -Math.PI / 2); put("cyl", g, steel, -3.2, c - 0.5, Z + 0.3, 0.26, 14, 0.26, 0, Math.PI / 2);
  // 천장형 에어컨
  const louver = own("#e7e7e4", { scale: 1, grain: 0.02, blot: 0.02, joint: [0.1, 0.028, 0.006, 0, 0], depth: 0.004 }), shell = std("#ecebe7", { roughness: 0.5 });
  for (const [x, z] of [[-7.9, 1.7], [-7.4, -3.0], [-1.8, 3.6], [2.4, -1.2]]) { B(steel, x - 0.36, x + 0.36, 3.22, 3.5, z - 0.36, z + 0.36); B(shell, x - 0.5, x + 0.5, 3.15, 3.22, z - 0.5, z + 0.5); B(louver, x - 0.3, x + 0.3, 3.144, 3.15, z - 0.3, z + 0.3); for (const a of [-0.4, 0.4]) cyl(g, iron, x + a, 3.4, z, 0.012, c - 3.4, 0.012); }
  // 바가 있는 벽: 왼쪽부터 회색 벽돌, 수납장, 기둥, 수납장, 커튼 문, 밝은 벽돌
  const top = 2.48; B(brick, X - 0.05, X + 0.1, 0, 2.72, 0.95, FRONT); B(dark, X - 0.05, X + 0.08, 2.72, c, 0.95, FRONT); B(dark, X - 0.05, X + 0.08, top, c, -4.3, 0.95); B(brick, X, X + 0.72, 0, 2.72, -1.05, -0.45); B(raw, X, X + 0.7, 2.72, c, -1.04, -0.46); B(pale, X, X + 0.5, 0, 2.72, -4.35, -2.98); B(dark, X, X + 0.48, 2.72, c, -4.35, -2.98); B(dark, X, X + 0.06, 0, c, -8, -4.3);
  const tall = (z0: number, z1: number) => B(beige, X, X + 0.6, 0, top, z0, z1), gap = (z: number, y0 = 0.02, y1 = top) => B(iron, X + 0.598, X + 0.602, y0, y1, z - 0.003, z + 0.003);
  tall(0.82, 0.95); B(beige, X, X + 0.6, 1.92, top, -0.45, 0.82); B(beige, X, X + 0.6, 0, 0.9, -0.45, 0.82); B(beige, X, X + 0.06, 0.9, 1.92, -0.45, 0.82); gap(0.2, 1.92); gap(0.2, 0.02, 0.9); // 냉장고와 잔이 놓인 칸
  tall(-2.45, -1.8); gap(-2.1); B(beige, X, X + 0.6, 1.92, top, -1.8, -1.05); B(beige, X, X + 0.6, 0, 0.62, -1.8, -1.05); B(glow("#ffe2ae", 0.55), X, X + 0.05, 0.62, 1.92, -1.8, -1.05); for (const y of [1.04, 1.46]) B(beige, X, X + 0.58, y, y + 0.025, -1.8, -1.05);
  B(iron, X, X + 0.62, 0, top + 0.03, -2.52, -2.45); B(iron, X, X + 0.62, 0, top + 0.03, -2.98, -2.92); B(iron, X, X + 0.62, top - 0.02, top + 0.03, -2.98, -2.45); { const cloth = std("#cfc6b7", { roughness: 0.95 }); for (let i = 0; i < 9; i++) cyl(g, cloth, X + 0.3 + (i % 2) * 0.03, 0.03, -2.9 + i * 0.047, 0.06, top - 0.06, 0.06); }
  // 냉장고, 커피 기계, 잔, 물건
  B(glow("#cfe8ff", 1.5), X + 0.1, X + 0.14, 0.94, 1.86, -0.38, 0.12); B(iron, X + 0.5, X + 0.58, 0.9, 1.9, -0.44, -0.38); B(iron, X + 0.5, X + 0.58, 0.9, 1.9, 0.12, 0.18); for (const y of [1.14, 1.38, 1.62]) { B(steel, X + 0.14, X + 0.5, y, y + 0.012, -0.38, 0.12); for (let i = 0; i < 6; i++) cyl(g, [M.white, M.orange, M.leaf2, M.yellow, M.white, M.denim][(i + Math.round(y * 10)) % 6], X + 0.36, y + 0.012, -0.33 + i * 0.08, 0.055, 0.13 + (i % 3) * 0.02, 0.055); }
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.98), glassy(std("#dfeefa"), "#dfeefa", 0.1, 0.8)); p.position.set(X + 0.55, 1.4, -0.13); p.rotation.y = Math.PI / 2; p.renderOrder = 2; g.add(p); }
  for (let i = 0; i < 4; i++) { cyl(g, i % 2 ? M.white : steel, X + 0.3, 0.9, 0.34 + i * 0.12, 0.09, 0.34, 0.09); } for (let i = 0; i < 10; i++) cyl(g, i % 3 ? M.white : M.ash, X + 0.2 + (i % 2) * 0.16, i < 5 ? 1.065 : 1.485, -1.72 + (i % 5) * 0.13, 0.075, 0.1, 0.075);
  B(beige, X, X + 0.6, 0, 0.9, 0.95, 2.6); B(terrazzo, X, X + 0.62, 0.9, 0.94, 0.95, 2.6); const ui = std("#0c1420", { emissive: "#ffffff", emissiveMap: machineMap(), emissiveIntensity: 0.9, roughness: 0.2 });
  for (const z of [1.12, 1.52]) { B(can, X + 0.08, X + 0.52, 0.94, 1.62, z - 0.15, z + 0.15); B(can, X + 0.12, X + 0.46, 1.62, 1.76, z - 0.12, z + 0.12); B(steel, X + 0.5, X + 0.56, 0.96, 0.99, z - 0.13, z + 0.13); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.17), ui); s.position.set(X + 0.522, 1.47, z); s.rotation.y = Math.PI / 2; g.add(s); }
  // 앞쪽 바: 테라초 상판, 수전, 유리컵
  B(terrazzo, -9.42, -8.88, 0, 1.0, -1.2, 2.9); B(terrazzo, -9.5, -8.8, 1.0, 1.06, -1.26, 2.96); cyl(g, iron, -9.36, 1.06, 1.66, 0.03, 0.28, 0.03); put("cyl", g, iron, -9.36, 1.33, 1.66, 0.026, 0.2, 0.026, 0, 0, -Math.PI / 2); for (let i = 0; i < 13; i++) cyl(g, i % 4 === 1 ? M.yellow : i % 5 === 2 ? M.leaf2 : M.white, -9.12 - (i % 3) * 0.1, 1.06, 1.2 - i * 0.16, 0.07, 0.1 + (i % 3) * 0.03, 0.07);
  // 벽등처럼 늘어진 둥근 등 넷
  { const dome = new THREE.SphereGeometry(0.13, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mm = std("#141517", { roughness: 0.35, side: THREE.DoubleSide }), bulb = glow("#fff0d8", 5); [[2.15, 0.35], [1.55, -0.3], [0.9, 0.12], [0.25, -0.35]].forEach(([z, a], i) => { const d = new THREE.Mesh(dome, mm), y = 2.2 + (i % 2) * 0.06; d.position.set(-7.75, y, z); d.rotation.set(a, 0, 0.5); d.castShadow = true; const b = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), bulb); b.rotation.x = Math.PI / 2; b.position.y = 0.012; d.add(b); g.add(d); cyl(g, iron, -7.75, y + 0.1, z, 0.012, c - y - 0.4, 0.012); }); }
  // 나무와 화분
  kit.tree(g, -9.75, 3.75, 0.36); box(g, walnut, -9.75, 0, 3.75, 0.85, 0.03, 0.85); kit.plant(g, -9.9, 1.06, -0.62, 0.42); kit.plant(g, -4.0, 0, -4.5, 1.15); kit.plant(g, 0.7, 0, -4.6, 1.3); kit.plant(g, 5.9, 0, 5.9, 1.3); kit.plant(g, -10, 0, 5.9, 1.2); kit.plant(g, 6.1, 0, 0.3, 1.1);
  // 계단 좌석: 밝은 원목 네 단, 흰 난간, 초록 화분. 두 좌석 사이에 비상구
  B(pale, X, CX, 0, c, Z - 0.05, Z + 0.1); for (const [a, b] of [[-10.1, -5.3], [-2.9, 2.6]]) { for (let i = 0; i < 4; i++) B(oak, a, b, i * 0.45, (i + 1) * 0.45, Z, Z + 3.55 - i * 0.86); B(M.white, b, b + 0.1, 0, 2.2, Z, Z + 1.4); B(M.white, b, b + 0.1, 0, 0.9, Z + 1.4, Z + 3.5); }
  B(iron, -4.9, -3.3, 0, 2.35, Z + 0.1, Z + 0.17); { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.23), std("#0b2417", { emissive: "#ffffff", emissiveMap: signMap(), emissiveIntensity: 1.1 })); s.position.set(-4.1, 2.62, Z + 0.13); g.add(s); }
  // 긴 원목 탁자와 갈색 의자
  B(walnut, -8.08, -7.12, 0.7, 0.75, -1.95, 2.35); for (const z of [-1.6, 2.0]) for (const x of [-7.98, -7.22]) B(iron, x - 0.03, x + 0.03, 0, 0.7, z - 0.03, z + 0.03); for (const z of [-1.6, 2.0]) B(iron, -7.98, -7.22, 0.02, 0.08, z - 0.03, z + 0.03);
  const hide = own("#54392b", { scale: 3, grain: 0.1, blot: 0.12, bump: 0.0006, local: true }, { roughness: 0.55 }), black = own("#1f2124", { scale: 3, grain: 0.06, blot: 0.06, bump: 0.0004, local: true }, { roughness: 0.6 });
  for (const [i, z] of [1.75, 1.02, 0.3, -0.42, -1.15].entries()) { kit.seat("shell", g, -6.78, z, -Math.PI / 2 + [0.12, -0.06, 0.1, -0.14, 0.04][i], hide); if (i !== 2) kit.seat("shell", g, -8.36, z - 0.1, Math.PI / 2 + [0.05, -0.1, 0, 0.1, -0.05][i], hide); }
  const round = (x: number, z: number, r: number, h: number, m: Any) => { cyl(g, m, x, h - 0.035, z, r * 2, 0.035, r * 2); cyl(g, iron, x, 0.02, z, 0.07, h - 0.05, 0.07); cyl(g, iron, x, 0, z, r * 1.1, 0.025, r * 1.1); };
  round(TABLES.round[0], TABLES.round[1], 0.8, 0.74, walnut); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; kit.seat("shell", g, TABLES.round[0] + Math.cos(a) * 1.12, TABLES.round[1] + Math.sin(a) * 1.12, Math.atan2(-Math.cos(a), -Math.sin(a)), black); }
  round(TABLES.side[0], TABLES.side[1], 0.5, 0.74, walnut); for (const a of [0.4, 2.3, 4.4]) { cyl(g, M.orange, TABLES.side[0] + Math.cos(a) * 0.85, 0.44, TABLES.side[1] + Math.sin(a) * 0.85, 0.34, 0.035, 0.34); for (let k = 0; k < 3; k++) cyl(g, M.orange, TABLES.side[0] + Math.cos(a) * 0.85 + Math.cos(k * 2.1) * 0.12, 0, TABLES.side[1] + Math.sin(a) * 0.85 + Math.sin(k * 2.1) * 0.12, 0.03, 0.44, 0.03); }
  // 안락의자와 주황 소파
  const fab = (color: string, o = {}) => own(color, { scale: 3.4, grain: 0.13, blot: 0.09, bump: 0.0012, rough: 0.04, ...o }, { roughness: 0.95 }), hound = fab("#8d8c88", { joint: [0.05, 0.05, 0.016, 0.9, 0.5], depth: 0 });
  for (const [k, x, z, a, m] of [["square", -4.75, -0.72, 2.2, fab("#5b6169")], ["tub", -3.35, -0.62, 3.05, fab("#a32c1e")], ["arm", -4.95, -2.25, 1.35, fab("#c28a10")], ["tub", -2.2, -1.35, -1.95, hound], ["tub", -5.9, -1.35, 0.7, fab("#8fa39b")], ["arm", 2.9, 0.9, -1.9, fab("#c28a10")]] as [string, number, number, number, Any][]) kit.seat(k, g, x, z, a, m);
  round(TABLES.low[0], TABLES.low[1], 0.42, 0.42, walnut);
  B(M.white, -4.5, -2.1, 0, 0.28, -3.72, -2.86); B(M.orange, -4.5, -2.1, 0.28, 0.46, -3.72, -2.86); B(M.orange, -4.5, -2.1, 0.46, 0.84, -3.75, -3.57);
  // 엘리베이터 옆 흰 판
  B(M.white, BOARD.x + 0.02, CX + 0.05, BOARD.y0 - 0.03, BOARD.y1 + 0.03, BOARD.z0 - 0.03, BOARD.z1 + 0.03); B(steel, BOARD.x - 0.05, BOARD.x + 0.03, BOARD.y0 - 0.05, BOARD.y0 - 0.03, BOARD.z0 + 0.3, BOARD.z1 - 0.3); for (let i = 0; i < 4; i++) put("cyl", g, [M.black, M.orange, M.denim, M.leaf][i], BOARD.x - 0.02, BOARD.y0 - 0.02, BOARD.z0 + 0.7 + i * 0.2, 0.022, 0.13, 0.022, 0, Math.PI / 2);
  B(brick, CX, CX + 0.1, 0, c, Z, LIFT.z - 0.82); B(brick, CX, CX + 0.1, 0, c, LIFT.z + 0.82, 2.5); B(brick, CX, CX + 0.1, LIFT.h + 0.32, c, LIFT.z - 0.82, LIFT.z + 0.82);
};
