import * as THREE from "three";
import { Look, Wall, glassy, surface } from "./surface";

// 학동로 맞은편(북쪽)의 실제 건물들. 카카오 로드뷰(2026년 7월)를 눈으로 보고 순서, 폭, 층수, 외벽을 옮겼다. 사진은 쓰지 않았다.
// x는 와일리 정면이 0, 역 쪽이 -. 앞면은 z = Z (남쪽을 본다)
type Any = any;
const Z = 45.5;
const std = (color: string, o: Record<string, unknown> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, envMapIntensity: 1, ...o });
/** 창이 줄지어 난 외벽 재료 */
export const facade = (color: string, wall: Wall, o: Look = {}, p: Record<string, unknown> = {}) => surface(std(color, p), { scale: 0.7, grain: 0.04, blot: 0.2, bump: 0.0008, dirt: 0.3, stuff: "concrete", relief: 0.0016, wall, ...o });

/** 멀리 보이는 서울의 건물들: 근린생활시설, 오피스, 커튼월, 벽돌 상가 */
export const cityWalls = () => [
  facade("#a5a097", { w: 3.3, h: 3.5, m: [0.35, 0.85, 0.5], deep: 0.16, split: 3, rail: 0.32, tint: "#8fa9ac", line: "#5a5d60", blinds: 0.5, y0: 0.6 }, { joint: [1.2, 0.6, 0.01, 0.06, 0], stuff: "granite" }),
  facade("#54575c", { w: 1.5, h: 3.7, m: [0, 0.0, 0.75], deep: 0.05, split: 1, bar: 0.035, tint: "#86a4ac", line: "#30343a", f0: 0.2, blinds: 0.4, room: 3 }, { joint: [1.5, 0.75, 0.01, 0.05, 0] }, { roughness: 0.4 }),
  facade("#bdb4a4", { w: 2.7, h: 3.3, m: [0.45, 0.95, 0.55], deep: 0.2, split: 2, rail: 0.34, tint: "#93aeb0", line: "#d2d2ce", blinds: 0.55 }, { joint: [0.9, 0.45, 0.01, 0.07, 0.5], stuff: "granite" }),
  facade("#7d5848", { w: 3.0, h: 3.3, m: [0.5, 0.9, 0.5], deep: 0.2, split: 2, rail: 0.3, tint: "#8aa2a4", line: "#3a3634", blinds: 0.5 }, { joint: [0.24, 0.075, 0.01, 0.2, 0.5], tint: 0.12 }),
  facade("#3b4953", { w: 1.45, h: 3.8, m: [0, 0, 0.0], deep: 0, split: 1, bar: 0.03, rail: 0.24, tint: "#7fa6b6", line: "#2a3138", f0: 0.26, blinds: 0.3, room: 4 }, {}, { roughness: 0.35 }),
  facade("#c9c6bf", { w: 6.2, h: 3.4, m: [0.3, 1.0, 0.45], deep: 0.14, split: 5, rail: 0.3, tint: "#9db7b8", line: "#e2e2de", blinds: 0.6, room: 1 }, { joint: [0.6, 0.3, 0.008, 0.05, 0] }),
];

export const northSide = (g: THREE.Group, { box, cyl, paint, T, R, M, roof }: Any) => {
  const span = (m: Any, x0: number, x1: number, y: number, h: number, z0: number, z1: number) => box(g, m, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, h, z1 - z0);
  const shape = (m: THREE.Material, pts: [number, number][], z: number, d: number) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), o = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m); o.position.z = z; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const sign = (x0: number, x1: number, y: number, h: number, z: number, words: string, bg: string | null, fg: string, k = 0.62) => paint(g, (x0 + x1) / 2, y, z, x1 - x0, h, (q: CanvasRenderingContext2D, W: number, H: number) => { if (bg) R(q, bg, 0, 0, W, H); T(q, words, W / 2, H / 2 + 1, H * k, fg, { w: 900, max: W * 0.92 }); }, { ry: Math.PI, px: 60, clear: !bg, day: 0.08, night: 1 });
  /** 1층 가게 줄: 유리와 간판 */
  const shops = (x0: number, x1: number, h: number, z: number, list: [string, string, string][]) => { const w = (x1 - x0) / list.length; list.forEach(([t, bg, fg], i) => { const a = x0 + i * w; span(store, a + 0.15, a + w - 0.15, 0.1, h - 1.1, z - 0.02, z + 0.3); span(M.signBox, a + 0.08, a + w - 0.08, h - 0.95, 0.85, z - 0.22, z); if (t) sign(a + 0.08, a + w - 0.08, h - 0.95, 0.85, z - 0.24, t, bg, fg); else span(M.spandrel, a + 0.08, a + w - 0.08, h - 0.95, 0.85, z - 0.24, z - 0.22); span(M.frame, a + w * 0.5 - 0.04, a + w * 0.5 + 0.04, 0.1, h - 1.1, z - 0.06, z); }); };
  const store = facade("#2a2c30", { w: 1.6, h: 3.4, deep: 0, split: 1, bar: 0.04, tint: "#d8cdb8", line: "#2b2d31", f0: 0.09, blinds: 0.08, room: 3 }, {}, { roughness: 0.5 });
  const metal = surface(std("#8d9195", { roughness: 0.42, metalness: 0.35 }), { scale: 0.6, grain: 0.03, blot: 0.14, bump: 0.0003, joint: [1.6, 1.0, 0.012, 0.04, 0], dirt: 0.2 }), dark = surface(std("#33363a", { roughness: 0.55 }), { scale: 0.8, grain: 0.05, blot: 0.2, joint: [1.2, 0.6, 0.01, 0.06, 0], dirt: 0.2 });
  const concrete = surface(std("#84827e", { roughness: 0.85 }), { scale: 0.5, grain: 0.05, blot: 0.34, bump: 0.001, joint: [2.4, 1.2, 0.012, 0.05, 0], depth: 0.006, dirt: 0.5, stuff: "concrete", relief: 0.003 }), cream = surface(std("#b9a688", { roughness: 0.8 }), { scale: 0.7, grain: 0.05, blot: 0.26, bump: 0.0008, joint: [0.9, 0.45, 0.01, 0.06, 0], dirt: 0.45, stuff: "granite" });
  const roofs = (x0: number, x1: number, y: number) => roof(g, x0, x1, Z + 0.4, 62, y, concrete);

  { // 모서리의 오피스: 흰 띠와 유리 띠가 층마다 번갈아 이어진다
    const band = facade("#c9cac8", { w: 1.35, h: 3.7, m: [0, 0.0, 1.35], deep: 0.12, split: 1, bar: 0.035, tint: "#86a8ae", line: "#5b6064", f0: 0.18, blinds: 0.45, room: 3, y0: 4.4 }, { joint: [2.7, 1.35, 0.01, 0.03, 0] }, { roughness: 0.45 });
    const o = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 26, 40, 1, false, Math.PI, Math.PI / 2), band); o.position.set(-131, 17.4, Z + 9); o.castShadow = o.receiveShadow = true; g.add(o); span(band, -131, -120.4, 4.4, 26, Z, 63); span(band, -140, -131, 4.4, 26, Z + 9, 63); span(dark, -138.6, -120.4, 0, 4.4, Z + 1.2, 63); shops(-131, -120.6, 4.3, Z + 1.1, [["", "", ""], ["", "", ""], ["", "", ""]]); roofs(-131, -120.4, 30.4);
  }
  { // 검은 틀에 청록 유리 띠가 층층이 감긴 건물
    const teal = facade("#23282f", { w: 1.5, h: 3.75, m: [0, 0.25, 0.8], deep: 0.1, split: 1, bar: 0.04, rail: 0.27, tint: "#6fb0b4", line: "#1f242a", f0: 0.2, blinds: 0.25, room: 3, y0: 4.6 }, { joint: [1.5, 0.8, 0.01, 0.05, 0] }, { roughness: 0.32 });
    span(teal, -118.6, -91.6, 4.6, 30, Z, 63); span(dark, -118.4, -91.8, 0, 4.6, Z + 0.6, 63); shops(-118, -92, 4.4, Z + 0.5, [["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""]]); roofs(-118.6, -91.6, 34.6); span(M.white, -118.6, -91.6, 4.5, 0.3, Z - 1.4, Z);
  }
  { // 베이지색 4층 상가: 층마다 간판이 달려 있다
    const a = -90.6, b = -72.4; span(cream, a, b, 0, 14.6, Z + 0.3, 62); span(cream, a - 0.12, b + 0.12, 14.4, 0.5, Z + 0.15, 62); const win = facade("#b9a688", { w: 3.03, h: 3.3, m: [0.55, 1.05, 0.65], deep: 0.16, split: 2, tint: "#8fa3a2", line: "#4a4d50", blinds: 0.6, x0: a, y0: 4.4 }, { joint: [0.9, 0.45, 0.01, 0.06, 0], stuff: "granite", dirt: 0.45 }); span(win, a, b, 4.4, 10, Z, Z + 0.4); span(win, a - 0.02, a + 0.1, 4.4, 10, Z, 62);
    shops(a, b, 4.2, Z + 0.2, [["", "", ""], ["파리바게뜨", "#1d3f8a", "#ffffff"], ["", "", ""], ["", "", ""], ["", "", ""]]); for (let i = 0; i < 24; i++) span(M.redBrick, a + i * 0.76, a + i * 0.76 + 0.3, 4.3, 1.5, Z - 0.16, Z); sign(-81.6, -75, 14.9, 2.0, Z - 0.1, "철학원", "#e8b714", "#b0201c", 0.56); for (const [x0, x1, y, t, c] of [[-89.6, -85.2, 8, "한의원", "#f1efe8"], [-82, -77, 8, "학원", "#e8b714"], [-88, -83, 11.3, "치과", "#4f79c9"]] as [number, number, number, string, string][]) sign(x0, x1, y, 0.8, Z - 0.06, t, "#33353a", c); roofs(a, b, 14.6);
  }
  { // 높은 청록 유리 탑: 꼭대기가 비스듬히 잘리고, 한쪽은 밝은 유리
    const glass = facade("#1d3339", { w: 1.45, h: 3.9, deep: 0, split: 1, bar: 0.028, rail: 0.22, tint: "#5fa0a8", line: "#1c2b31", f0: 0.27, blinds: 0.14, room: 4 }, {}, { roughness: 0.3 }), pale = facade("#54737a", { w: 1.45, h: 3.9, deep: 0, split: 1, bar: 0.03, rail: 0.22, tint: "#9cc4c8", line: "#5d757b", f0: 0.34, blinds: 0.2, room: 4 }, {}, { roughness: 0.3 });
    shape(glass, [[-65.4, 0], [-38.4, 0], [-38.4, 74], [-65.4, 61]], Z, 19); shape(pale, [[-64.8, 34], [-53, 41], [-53, 66.6], [-64.8, 60.8]], Z - 0.12, 0.2); shape(M.white, [[-65.6, 61], [-38.2, 74.1], [-38.2, 75.3], [-65.6, 62.2]], Z - 0.2, 19.4); span(M.white, -54.4, -53.9, 0, 66, Z - 0.16, Z); shape(metal, [[-64.6, 10], [-59, 13], [-59, 24], [-64.6, 27]], Z - 0.3, 0.3); span(dark, -65, -38.6, 0, 4.4, Z - 0.1, Z + 1); shops(-64, -39, 4.3, Z - 0.14, [["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""]]);
  }
  { // 회색 노출 콘크리트 건물: 모서리를 비스듬히 깎은 긴 창
    const a = -33, b = -8.6; span(concrete, a, b, 0, 38, Z, 63); span(dark, b - 4.6, b, 3.2, 35.6, Z - 0.5, 60); const slot = facade("#26292d", { w: 1.6, h: 3, deep: 0, bar: 0.04, tint: "#7f979c", line: "#24272b", f0: 0.2, blinds: 0.35, room: 3 }, {}, { roughness: 0.35 });
    [[12, 0], [17, 3], [22, 0], [27, 4], [32, 0]].forEach(([y, d], i) => { shape(slot, [[a + 0.2 + d, y], [a + 13 - (i % 2) * 3, y], [a + 15.4 - (i % 2) * 3, y + 1.4], [a + 15.4 - (i % 2) * 3, y + 2.7], [a + 1.8 + d, y + 2.7], [a + 0.2 + d, y + 1.5]], Z - 0.02, 0.1); span(slot, a - 0.05, a + 0.05, y, 2.6, Z + 1 + d, Z + 13); }); shape(slot, [[a + 1, 0], [a + 12, 0], [a + 9, 8], [a + 3.4, 8]], Z - 0.03, 0.1); sign(-27.6, -23, 23.4, 1.2, Z - 0.06, "DS", null, "#eceae4", 0.9); roofs(a, b, 38);
  }
  { // 나무 뒤의 낮고 어두운 가게들과 빨간 차양
    span(dark, -7.4, 18.6, 0, 7.4, Z + 0.4, 62); shops(-7, 18.4, 4.2, Z + 0.3, [["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""]]); for (let i = 0; i < 5; i++) { const x = -4.4 + i * 5.1, o = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.06, 1.7), M.red); o.position.set(x, 3.3, Z - 0.5); o.rotation.x = -0.34; o.castShadow = o.receiveShadow = true; g.add(o); } span(M.steel, -7.4, 18.6, 7.4, 1.0, Z + 0.4, Z + 0.46);
  }
  { // 흰 세로살 유리 건물 두 채와 그 사이의 어두운 틈
    const fins = facade("#6c7780", { w: 1.35, h: 3.8, deep: 0, split: 1, bar: 0.045, rail: 0.0, tint: "#8fa6b0", line: "#d5d8d8", f0: 0.3, blinds: 0.3, room: 3 }, {}, { roughness: 0.32 });
    span(fins, 20.2, 31.6, 4.4, 24, Z, 62); span(fins, 34.4, 46.4, 4.4, 24, Z, 62); span(dark, 31.6, 34.4, 0, 27.4, Z + 2, 62); span(metal, 19.8, 20.2, 0, 28.9, Z - 0.1, 62.2); span(metal, 46.4, 46.8, 0, 28.9, Z - 0.1, 62.2); span(metal, 20.2, 46.4, 28.4, 0.5, Z - 0.1, 62); for (let x = 20.6; x < 46.4; x += 1.35) if (x < 31.6 || x > 34.4) span(M.white, x - 0.03, x + 0.03, 4.4, 24, Z - 0.2, Z); for (const y of [12, 20]) for (const [c, d] of [[20.2, 31.6], [34.4, 46.4]]) span(M.white, c, d, y, 0.14, Z - 0.16, Z); shops(20.4, 46.2, 4.4, Z + 0.4, [["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""]]); roofs(20.2, 46.4, 28.6);
  }
  { // 3층 벽돌 상가, 푸른 유리 건물, 세로 날개벽 건물
    const brick = facade("#a08a72", { w: 3.4, h: 3.4, m: [0.5, 1.0, 0.6], deep: 0.2, split: 2, tint: "#92a5a6", line: "#4a4744", blinds: 0.5, x0: 48.4, y0: 4.2 }, { joint: [0.24, 0.075, 0.01, 0.18, 0.5], dirt: 0.4 }); span(brick, 48.4, 62, 4.2, 7.4, Z + 0.3, 61); span(dark, 48.6, 61.8, 0, 4.2, Z + 0.7, 61); shops(48.6, 61.8, 4.1, Z + 0.5, [["영동한의원", "#ece8dc", "#2f5a3c"], ["", "", ""], ["", "", ""]]); roofs(48.4, 62, 11.6);
    const blue = facade("#4a5b6c", { w: 1.4, h: 3.6, m: [0, 0.2, 0.7], deep: 0.08, split: 1, bar: 0.04, tint: "#7ba0b8", line: "#39444f", f0: 0.24, blinds: 0.4, room: 3 }, {}, { roughness: 0.35 }); span(blue, 63.6, 79, 0, 21, Z, 62); sign(66, 77, 19, 1.6, Z - 0.06, "", "#f2f3f3", "#1c4f9e"); shops(63.8, 78.8, 4.2, Z - 0.1, [["", "", ""], ["", "", ""], ["", "", ""]]); roofs(63.6, 79, 21);
    span(metal, 80.6, 104, 0, 24, Z + 0.4, 62); for (let i = 0; i < 46; i++) span(M.white, 80.8 + i * 0.5, 80.94 + i * 0.5, 5, 18.6 + Math.sin(i * 0.32) * 1.4, Z - 0.2, Z + 0.4); shops(80.8, 103.8, 4.4, Z + 0.2, [["", "", ""], ["", "", ""], ["", "", ""], ["", "", ""]]); roofs(80.6, 104, 24);
  }
  for (const x of [-119.6, -91.1, -71, -36, -8, 19.2, 47.6, 62.8, 79.8]) cyl(g, M.steel, x, 0, 44.6, 0.1, 0.9, 0.1);
};
