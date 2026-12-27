import * as THREE from "three";
import { TYPE } from "../config";
import { BOARD } from "../real/lounge";
import { random } from "../real/surface";

// 아이디어 벽: 붙임쪽지와 스케치가 채워졌다가 지워지고, 다시 채워지다가 마지막에는 모두의 쪽지가 비행기 하나가 된다
const W = 2048, H = 1024, w = BOARD.z1 - BOARD.z0, h = BOARD.y1 - BOARD.y0;
export const NOTE = ["#ffd54a", "#b79cf0", "#8fc4f2", "#f6a07a", "#9ddbb8", "#f7f4ec"];
export const WORDS = ["왜?", "될까?", "고객", "질문", "성장", "다시", "함께", "처음", "연결", "실험", "우리", "내일"];
type Stroke = { p: [number, number][]; w: number; c: string };
const ink = "#20242c", red = "#d13b2e", blue = "#2b62c9";
const arc = (x: number, y: number, rx: number, ry: number, a0 = -0.4, a1 = 6.1): [number, number][] => Array.from({ length: 26 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 25; return [x + Math.cos(a) * rx * (1 + 0.03 * Math.sin(a * 3)), y + Math.sin(a) * ry]; });
const rect = (x: number, y: number, a: number, b: number): [number, number][] => [[x, y], [x + a, y + 4], [x + a - 3, y + b], [x + 2, y + b - 3], [x - 2, y - 5]];
const arrow = (x: number, y: number, x1: number, y1: number): [number, number][] => { const a = Math.atan2(y1 - y, x1 - x), k = 26; return [[x, y], [(x + x1) / 2, (y + y1) / 2 - 12], [x1, y1], [x1 - Math.cos(a - 0.5) * k, y1 - Math.sin(a - 0.5) * k], [x1, y1], [x1 - Math.cos(a + 0.5) * k, y1 - Math.sin(a + 0.5) * k]]; };
const chart = (x: number, y: number, v: number[]): [number, number][][] => [[[x, y - 210], [x, y], [x + 300, y]], v.map((q, i): [number, number] => [x + 14 + i * (280 / (v.length - 1)), y - q])];
/** 한 판에 그리는 선들 */
const DRAW: Stroke[][] = [
  [...chart(1500, 850, [40, 60, 52, 90, 70, 120]).map((p) => ({ p, w: 8, c: ink })), { p: arc(1040, 300, 190, 120), w: 9, c: ink }, { p: arrow(1240, 330, 1440, 420), w: 9, c: ink }, { p: rect(1470, 330, 260, 170), w: 8, c: ink }, { p: arrow(900, 400, 760, 560), w: 9, c: blue }, { p: arc(620, 660, 150, 95), w: 8, c: blue }, { p: [[1480, 340], [1720, 490]], w: 13, c: red }, { p: [[1720, 345], [1485, 495]], w: 13, c: red }],
  [{ p: rect(860, 180, 360, 200), w: 9, c: ink }, { p: arrow(1040, 400, 1040, 560), w: 9, c: ink }, { p: arc(1040, 670, 210, 100), w: 9, c: ink }, { p: arrow(1260, 670, 1460, 560), w: 9, c: blue }, ...chart(1500, 520, [30, 44, 90, 84, 140, 190]).map((p) => ({ p, w: 8, c: blue })), { p: [[470, 760], [560, 800], [700, 640]], w: 12, c: red }, { p: arc(1640, 760, 170, 90), w: 9, c: ink }],
  [{ p: arc(1024, 850, 430, 60, 2.9, 0.2).map(([x, y]): [number, number] => [x, y - 10]), w: 7, c: "#8a93a3" }],
];
/** 쪽지 [x, y, 색, 낱말]. 0~1판은 흩어져 있고, 2판은 비행기 모양 */
const LAY = (() => {
  const r = random(8123), out: { x: number; y: number; c: number; t: string; a: number }[][] = [];
  for (const [k, n] of [[0, 17], [1, 21]]) { const l: (typeof out)[number] = []; for (let i = 0; i < n; i++) { const col = Math.floor(i / 3), x = (k ? 150 : 170) + (i % 3) * 150 + (r() - 0.5) * 44 + (col % 2 ? 1290 * (k ? 0.98 : 0) : 0) + (k ? 0 : col > 2 ? 1180 : 0), y = (k && col % 2 === 0 ? 300 : 170) + (k ? Math.floor(col / 2) : col % 3) * 158 + (r() - 0.5) * 36; l.push({ x: Math.min(W - 110, x), y: Math.min(H - 120, y), c: Math.floor(r() * 6), t: WORDS[(i * 5 + k * 3) % 12], a: (r() - 0.5) * 0.18 }); } out.push(l); }
  // 비행기: 코에서 양 날개와 용골로 퍼지는 줄
  const l: (typeof out)[number] = [], nose = [1560, 250], put = (tx: number, ty: number, n: number, c: number) => { for (let i = 0; i < n; i++) { const t = (i + 0.4) / n; l.push({ x: nose[0] + (tx - nose[0]) * t, y: 60 + nose[1] + (ty - nose[1]) * t, c: (c + i) % 6, t: i % 3 === 1 ? WORDS[(i * 7 + c) % 12] : "", a: -0.42 }); } };
  put(420, 330, 10, 0); put(560, 480, 8, 2); put(760, 600, 7, 4); put(930, 760, 7, 1); put(1140, 830, 6, 3); out.push(l); return out;
})();
const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return 1 - (1 - t) ** 3; };

export const createBoard = (scene: THREE.Object3D) => {
  const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.28, envMapIntensity: 0.25 })); m.rotation.y = -Math.PI / 2; m.position.set(BOARD.x + 0.015, (BOARD.y0 + BOARD.y1) / 2, (BOARD.z0 + BOARD.z1) / 2); m.receiveShadow = true; scene.add(m);
  // 붙임쪽지는 진짜 종이처럼 아래가 살짝 들려 그림자를 만든다
  const S = 0.235, notes = new THREE.Group(), geo = new THREE.PlaneGeometry(S, S, 1, 6), p = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const k = 0.5 - p.getY(i) / S; p.setZ(i, 0.003 + 0.03 * k * k); } geo.computeVertexNormals(); geo.translate(0, -S / 2, 0); scene.add(notes);
  const face = new Map<string, THREE.MeshStandardMaterial>(), stuff = (col: number, word: string) => { const id = col + word; let v = face.get(id); if (!v) { const q = document.createElement("canvas"), x = q.getContext("2d")!; q.width = q.height = 256; x.fillStyle = NOTE[col]; x.fillRect(0, 0, 256, 256); const s = x.createLinearGradient(0, 0, 0, 256); s.addColorStop(0, "rgba(0,0,0,.10)"); s.addColorStop(0.2, "rgba(0,0,0,0)"); s.addColorStop(1, "rgba(255,255,255,.14)"); x.fillStyle = s; x.fillRect(0, 0, 256, 256); x.fillStyle = "#26282e"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `700 ${word.length > 2 ? 76 : 92}px "${TYPE.fontFamily}"`; x.fillText(word, 128, 136); const T = new THREE.CanvasTexture(q); T.encoding = THREE.sRGBEncoding; T.anisotropy = 8; face.set(id, (v = new THREE.MeshStandardMaterial({ map: T, roughness: 0.9, side: THREE.DoubleSide }))); } return v; };
  const pool = LAY.map((l) => l.map((n) => { const q = new THREE.Mesh(geo, stuff(n.c, n.t)); q.castShadow = q.receiveShadow = true; notes.add(q); return { q, n }; }));
  let last = "";
  /** page 몇 번째 판, u 채워진 정도(0~1), wipe 지워진 정도(0~1) */
  return ({ page, u, wipe }: { page: number; u: number; wipe: number }) => {
    pool.forEach((l, k) => l.forEach(({ q, n }, i) => {
      const at = (i / l.length) * 0.82, a = ease((u - at) / 0.13), out = Math.max(0, wipe * 1.5 - ((i * 37) % 17) / 34); q.visible = k === page && u > at && out < 1; if (!q.visible) return;
      const fall = out * out; q.position.set(BOARD.x - 0.004 - (1 - a) * 0.85 - fall * 0.5, BOARD.y1 - (n.y / H) * h + S / 2 - fall * 2.2 + (1 - a) * 0.25, BOARD.z0 + (n.x / W) * w + Math.sin(out * 9 + i) * 0.16 * out); q.rotation.set(0, -Math.PI / 2, 0); q.rotateZ(n.a + (1 - a) * 0.9 + Math.sin(out * 7 + i) * out * 0.9); q.rotateX(-(1 - a) * 1.1 - out * 1.3); q.scale.setScalar(0.75 + 0.25 * a);
    }));
    const key = [page, u.toFixed(3), wipe.toFixed(3)].join(); if (key === last) return; last = key;
    g.globalCompositeOperation = "source-over"; g.fillStyle = "#f1f2f0"; g.fillRect(0, 0, W, H); g.lineCap = g.lineJoin = "round";
    // 지난번에 지운 자국이 희미하게 남아 있다
    const trace = (l: Stroke[], alpha: number, upto: number) => { const n = l.length; l.forEach((s, i) => { const k = Math.min(1, Math.max(0, upto * n - i)); if (k <= 0) return; g.globalAlpha = alpha; g.strokeStyle = s.c; g.lineWidth = s.w; g.beginPath(); const m = (s.p.length - 1) * k; s.p.forEach(([x, y], j) => { if (j <= m) j ? g.lineTo(x, y) : g.moveTo(x, y); else if (j - 1 < m) { const [a, b] = s.p[j - 1], f = m - (j - 1); g.lineTo(a + (x - a) * f, b + (y - b) * f); } }); g.stroke(); }); g.globalAlpha = 1; };
    for (let k = 0; k < page; k++) trace(DRAW[k], 0.075, 1); trace(DRAW[page], 1, ease(u * 0.6) * 1.02 * (u > 0 ? 1 : 0));
    if (wipe > 0) { // 지우개가 위에서 아래로 좌우로 훑는다
      g.lineWidth = 230; g.strokeStyle = "#eff0ee"; g.beginPath(); const n = 5, m = wipe * n; g.moveTo(-60, 90); for (let j = 0; j < n; j++) { const f = Math.min(1, Math.max(0, m - j)); if (f <= 0) break; const y = 90 + j * 205, a = j % 2 ? W + 60 : -60, b = j % 2 ? -60 : W + 60; g.lineTo(a, y); g.lineTo(a + (b - a) * f, y + 60 * f); } g.stroke(); g.globalAlpha = Math.min(1, wipe * 2) * 0.1; for (let k = 0; k <= page; k++) trace(DRAW[k], 0.07, 1); g.globalAlpha = 1;
    }
    t.needsUpdate = true;
  };
};
