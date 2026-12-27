import * as THREE from "three";
import { LIFT } from "./lounge";
import { random } from "./surface";

// 타고 오르는 엘리베이터: 칸 하나, 1층과 4층의 문. 칸 안쪽 좌표는 바닥 가운데가 0, 문이 -x 쪽
type Any = any;
export const CAB = { depth: 1.62, half: 0.84, height: 2.36 };
const std = (color: string, o: Record<string, unknown> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });

/** 스테인리스의 가는 세로 결 */
const hairline = (across = false) => {
  const c = document.createElement("canvas"), W = (c.width = 512), H = (c.height = 512), g = c.getContext("2d")!, r = random(3331), im = g.createImageData(W, H);
  const col = Array.from({ length: W }, () => r()), row = Array.from({ length: 16 }, () => r());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = across ? y : x, b = across ? x : y, v = 205 + (col[a] - 0.5) * 46 + (col[(a * 7 + (b >> 5)) % W] - 0.5) * 22 + (row[(b >> 5) % 16] - 0.5) * 3, i = (y * W + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};
/** 층 표시: 주황 점글자 */
const DOTS: Record<string, string[]> = { "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."], "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"], "3": [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."], "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."], up: ["..#..", ".###.", "#.#.#", "..#..", "..#..", "..#..", "..#.."] };
const board = () => {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, t = new THREE.CanvasTexture(c); c.width = 512; c.height = 256; t.encoding = THREE.sRGBEncoding; let last = "";
  const show = (floor: number, up: number) => { const key = floor + "," + up; if (key === last) return; last = key; g.fillStyle = "#050404"; g.fillRect(0, 0, 512, 256); const dots = (d: string[], x0: number, dy: number, on: string) => d.forEach((l, j) => [...l].forEach((ch, i) => { g.fillStyle = ch === "#" ? on : "#1d120b"; g.beginPath(); g.arc(x0 + i * 30, 38 + ((j + dy) % 7) * 30, 11.5, 0, 7); g.fill(); })); dots(DOTS[String(floor)], 300, 0, "#ff8a2a"); dots(up >= 0 ? DOTS.up : [".....", ".....", ".....", ".....", ".....", ".....", "....."], 90, up >= 0 ? up : 0, "#ff8a2a"); t.needsUpdate = true; };
  show(1, -1); return { t, show };
};
/** 쇠에 비칠 칸 안의 모습 */
const cabin = (gl: THREE.WebGLRenderer) => {
  const s = new THREE.Scene(), b = (c: number[], w: number, h: number, d: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(...(c as [number, number, number])), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  b([0.3, 0.29, 0.28], 0.1, 3, 4, 2, 0, 0); b([0.34, 0.33, 0.31], 0.1, 3, 4, -2, 0, 0); b([0.24, 0.235, 0.23], 4, 3, 0.1, 0, 0, 2); b([0.24, 0.235, 0.23], 4, 3, 0.1, 0, 0, -2); b([0.06, 0.055, 0.05], 4, 0.1, 4, 0, -1.4, 0); b([0.3, 0.3, 0.3], 4, 0.1, 4, 0, 1.4, 0); b([5.2, 4.9, 4.4], 2.2, 0.06, 2.2, 0, 1.33, 0); b([0.08, 0.08, 0.08], 0.05, 3, 0.05, -1.9, 0, 0.7); b([0.08, 0.08, 0.08], 0.05, 3, 0.05, -1.9, 0, -0.7);
  return new THREE.PMREMGenerator(gl).fromScene(s, 0.03).texture;
};

export const createLift = (gl: THREE.WebGLRenderer, scene: THREE.Scene, floors: { one: THREE.Group; four: THREE.Group; y4: number }) => {
  const env = cabin(gl), v = hairline(), h = hairline(true), steelOf = (map: THREE.Texture, w: number, y: number, color = "#c9cbcd", rough = 0.3) => { const m = map.clone(); m.needsUpdate = true; m.repeat.set(w, y); return std(color, { map: m, roughnessMap: m, roughness: rough * 1.25, metalness: 0.92, envMap: env, envMapIntensity: 1 }); };
  const door = steelOf(v, 1.1, 0.5, "#cfd1d3", 0.32), wall = steelOf(v, 2, 0.6, "#bfc1c3", 0.36), trim = steelOf(h, 0.4, 1, "#a9abad", 0.26), black = std("#101113", { roughness: 0.35 }), seam = std("#2a2b2d", { roughness: 0.8 }), stone = std("#4b4845", { roughness: 0.32, envMap: env, envMapIntensity: 0.5 }), lamp = std("#fff8ec", { emissive: "#fff1dc", emissiveIntensity: 2.6 }), lit = std("#ffb257", { emissive: "#ff9430", emissiveIntensity: 3 }), off = std("#d9d9d6", { roughness: 0.4 });
  const add = (g: THREE.Object3D, m: Any, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  const cab = new THREE.Group(), D = CAB.depth / 2, W = CAB.half, H = CAB.height, X = LIFT.x + 0.16 + D; cab.position.set(X, 0, LIFT.z); scene.add(cab); // 칸의 가운데
  add(cab, stone, -D, D, -0.05, 0.012, -W, W); add(cab, std("#d9d9d6"), -D, D, H, H + 0.04, -W, W); add(cab, lamp, -D + 0.3, D - 0.3, H - 0.012, H - 0.002, -W + 0.3, W - 0.3); for (const s of [-1, 1]) { add(cab, trim, -D + 0.24, D - 0.24, H - 0.03, H, s > 0 ? W - 0.3 : -W + 0.24, s > 0 ? W - 0.24 : -W + 0.3); }
  for (const s of [-1, 1]) {
    const z = s * W, a = (m: Any, x0: number, x1: number, y0: number, y1: number, t0: number, t1: number) => add(cab, m, x0, x1, y0, y1, Math.min(z - s * t0, z - s * t1), Math.max(z - s * t0, z - s * t1));
    a(seam, -D, D, 0, H, 0, 0.01); for (let i = 0; i < 3; i++) a(wall, -D + 0.006 + (i * CAB.depth) / 3, -D - 0.006 + ((i + 1) * CAB.depth) / 3, 0.1, H - 0.02, 0.008, 0.022); a(trim, -D, D, 0.012, 0.1, 0, 0.026);
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, CAB.depth - 0.3, 20), trim); rail.rotation.z = Math.PI / 2; rail.position.set(0, 0.9, z - s * 0.075); rail.castShadow = true; cab.add(rail); for (const x of [-0.5, 0.5]) a(trim, x - 0.012, x + 0.012, 0.888, 0.912, 0.02, 0.07);
    add(cab, wall, -D - 0.02, -D + 0.05, 0.012, H, s > 0 ? LIFT.half : -W, s > 0 ? W : -LIFT.half); // 문 옆 기둥
  }
  add(cab, wall, -D - 0.02, -D + 0.05, LIFT.h, H, -LIFT.half, LIFT.half); add(cab, wall, D, D + 0.03, 0, H, -W, W);
  // 층 표시와 단추
  const face = board(), show = (g: THREE.Object3D, x: number, y: number, z: number, ry: number, w: number) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2), std("#000000", { emissive: "#ffffff", emissiveMap: face.t, emissiveIntensity: 2.2, roughness: 0.15 })); f.position.set(x, y, z); f.rotation.y = ry; g.add(f); };
  add(cab, black, -D + 0.05, -D + 0.06, LIFT.h + 0.045, H - 0.035, -0.17, 0.17); show(cab, -D + 0.0615, (LIFT.h + H) / 2 + 0.005, 0, Math.PI / 2, 0.24);
  add(cab, black, -D + 0.05, -D + 0.058, 0.9, 1.66, 0.55, 0.79); show(cab, -D + 0.0595, 1.55, 0.67, Math.PI / 2, 0.22); const keys: THREE.Mesh[] = []; for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.01, 24), i === 3 ? lit : off); b.rotation.z = Math.PI / 2; b.position.set(-D + 0.062, 1.0 + Math.floor(i / 2) * 0.085, i % 2 ? 0.64 : 0.7); cab.add(b); keys.push(b); }
  // 문: 칸의 두 짝과 층마다 두 짝. 사이로 바깥 빛이 가늘게 샌다
  const leaf = (g: THREE.Object3D, x: number, m: Any) => [-1, 1].map((s) => { const b = add(g, m, x - 0.018, x + 0.018, 0.014, LIFT.h + 0.03, s > 0 ? 0.0018 : -LIFT.half - 0.03, s > 0 ? LIFT.half + 0.03 : -0.0018), e = add(b, seam, -0.0185, 0.0185, -LIFT.h / 2, LIFT.h / 2, s > 0 ? -0.268 : 0.262, s > 0 ? -0.262 : 0.268); e.castShadow = false; return { b, z: b.position.z, s }; });
  const inner = leaf(cab, -D - 0.045, door), land: Record<string, ReturnType<typeof leaf>> = {};
  for (const [k, g, y] of [["1", floors.one, 0], ["4", floors.four, floors.y4]] as [string, THREE.Group, number][]) {
    const p = new THREE.Group(); p.position.set(LIFT.x, y, LIFT.z); g.add(p); land[k] = leaf(p, 0.03, door);
    for (const s of [-1, 1]) add(p, trim, -0.13, 0.1, 0, LIFT.h + 0.1, s > 0 ? LIFT.half : -LIFT.half - 0.1, s > 0 ? LIFT.half + 0.1 : -LIFT.half); add(p, trim, -0.13, 0.1, LIFT.h, LIFT.h + 0.1, -LIFT.half, LIFT.half); add(p, black, -0.125, -0.11, LIFT.h + 0.14, LIFT.h + 0.3, -0.2, 0.2); show(p, -0.127, LIFT.h + 0.22, 0, -Math.PI / 2, 0.26);
    for (const s of [-1, 1]) { add(p, seam, -0.05, 0.1, 0, 2.5, s > 0 ? LIFT.half + 0.1 : -0.84, s > 0 ? 0.84 : -LIFT.half - 0.1); add(p, wall, -0.11, -0.05, 0, 2.47, s > 0 ? LIFT.half + 0.1 : -0.84, s > 0 ? 0.84 : -LIFT.half - 0.1); } add(p, wall, -0.108, -0.05, LIFT.h + 0.1, 2.47, -LIFT.half - 0.1, LIFT.half + 0.1);
    add(p, black, -0.13, -0.11, 1.0, 1.18, LIFT.half + 0.16, LIFT.half + 0.24); add(p, k === "1" ? lit : off, -0.138, -0.13, 1.09, 1.12, LIFT.half + 0.185, LIFT.half + 0.215); add(p, stone, -0.12, 0.16, -0.05, 0.014, -LIFT.half, LIFT.half);
  }
  // 오르는 동안 문틈으로 지나가는 층의 불빛
  const shaft = new THREE.Group(); scene.add(shaft); const gleam = std("#000000", { emissive: "#ffe2b4", emissiveIntensity: 3 }); for (let y = 1.4; y < floors.y4; y += 1.2) if (Math.abs((y % 3.6) - 1.2) > 0.8) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.55, 0.5), gleam); m.position.set(LIFT.x - 0.02, y + 0.6, LIFT.z); shaft.add(m); }
  const light = new THREE.PointLight("#fff0dc", 9, 4.5, 1.7); light.position.set(0.05, H - 0.16, 0); cab.add(light);
  return {
    cab, shaft, light, x: X,
    /** y 칸 높이, open 문이 열린 정도(0~1), floor 표시할 층, step 화살표가 흐르는 자리(-1이면 끔), ride 층 사이를 오르는 중 */
    set: ({ y, open, floor, step, ride }: { y: number; open: number; floor: number; step: number; ride: boolean }) => {
      cab.position.y = y; shaft.visible = ride; face.show(floor, step); const at = Math.abs(y) < 0.01 ? "1" : Math.abs(y - floors.y4) < 0.01 ? "4" : "";
      for (const d of inner) d.b.position.z = d.z + d.s * open * LIFT.half * 0.98; for (const k in land) for (const d of land[k]) d.b.position.z = d.z + d.s * (k === at ? open : 0) * LIFT.half * 0.98; cab.updateMatrixWorld();
    },
  };
};
export type Lift = ReturnType<typeof createLift>;
