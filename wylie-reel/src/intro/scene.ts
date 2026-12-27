import * as THREE from "three";
import { TYPE } from "../config";
import { DESK, Kit, colors, createKit } from "../real/kit";
import { Lift, createLift } from "../real/elevator";
import { createLook } from "../real/look";
import { LIFT, TABLES } from "../real/lounge";
import { Paper, paper, paperMap, paperStuff, wad } from "../real/paper";
import { createRain } from "../real/rain";
import { Hour, Now, between, makeSky } from "../real/sky";
import { FILL, LAMPS, surface } from "../real/surface";
import { Stage, createStage, glowSign } from "../stage";
import { createBoard } from "./board";
import { CAMS, CAM_START, CAM_STREET, Chase, FLOORS, FOLD, GUST, HERO, HOURS, INTRO, LIGHTS, LOOK, PATHS, RAIN, RIDE, SHEETS, Shot, Still, WADS, Way } from "./config";

type Any = any;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
export const smooth = (t: number) => { t = clamp01(t); return t * t * (3 - 2 * t); };
/** a~b 사이에서 0→1 */
const span = (f: number, a: number, b: number) => smooth((f - a) / (b - a));

/** 키프레임 사이를 속도까지 이어지게 잇는다. 값이 키프레임 바깥으로 튀지 않는다(단조 3차 곡선). start, end: 양 끝에서도 움직이고 있으면 true */
const curve = (keys: [number, number][], start = false, end = false) => {
  const n = keys.length, d = keys.slice(1).map(([f, v], i) => (v - keys[i][1]) / (f - keys[i][0]));
  const m = keys.map((_, i) => {
    if (i === 0) return start ? d[0] : 0; if (i === n - 1) return end ? d[n - 2] : 0;
    const a = d[i - 1], b = d[i], h = keys[i][0] - keys[i - 1][0], g = keys[i + 1][0] - keys[i][0];
    return a * b <= 0 ? 0 : (3 * (h + g)) / ((2 * g + h) / a + (g + 2 * h) / b);
  });
  return (f: number) => {
    if (n === 1 || f <= keys[0][0]) return keys[0][1] + (start && n > 1 ? (f - keys[0][0]) * m[0] : 0);
    if (f >= keys[n - 1][0]) return keys[n - 1][1] + (end ? (f - keys[n - 1][0]) * m[n - 1] : 0);
    let i = 0; while (f >= keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0], t = (f - keys[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * keys[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * keys[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
};
/** 비행 경로: 거리 s(m)로 위치를 찾고, 프레임으로 거리를 찾는다 */
const makePath = (way: Way[], moving: [boolean, boolean]) => {
  const c = new THREE.CatmullRomCurve3(way.map(([x, y, z]) => V(x, y, z)), false, "centripetal"), M = (way.length - 1) * 120; c.arcLengthDivisions = M;
  const L = c.getLengths(M), len = L[M], keys = way.map((w, i) => [w[3], L[i * 120]] as [number | undefined, number]).filter((k): k is [number, number] => k[0] !== undefined);
  return { len, s: curve(keys, ...moving), at: (s: number) => c.getPointAt(clamp01(s / len)), dir: (s: number) => c.getTangentAt(clamp01(s / len)), end: keys[keys.length - 1][0] };
};
type Path = ReturnType<typeof makePath>;
const paths = Object.fromEntries(Object.entries(PATHS).map(([k, p]) => [k, makePath(p.way, p.moving)])) as Record<string, Path>;
const hero = Object.fromEntries(Object.entries(HERO).map(([k, v]) => [k, curve(v)])) as Record<keyof typeof HERO, (f: number) => number>;
const lightAt = Object.fromEntries(Object.entries(LIGHTS).map(([k, v]) => [k, curve(v)])) as Record<keyof typeof LIGHTS, (f: number) => number>;
const gust = curve(GUST), rainAt = curve(RAIN), foldAt = curve(FOLD), openAt = curve(RIDE.open), liftY = curve(RIDE.y);
const step = (keys: [number, number][], f: number) => { let v = keys[0][1]; for (const [a, b] of keys) if (f >= a) v = b; return v; };
const hourAt = (keys: [number, Hour][], f: number): Now => { let i = 0; while (i < keys.length - 2 && f >= keys[i + 1][0]) i++; const [a, A] = keys[i], [b, B] = keys[i + 1]; return between(A, B, smooth((f - a) / (b - a))); };
const still = (keys: Still[]) => {
  const c = (g: (k: Still) => number) => curve(keys.map((k) => [k.f, g(k)]), true, false), p = [0, 1, 2].map((i) => c((k) => k.pos[i])), l = [0, 1, 2].map((i) => c((k) => k.look[i])), track = c((k) => k.track), fov = c((k) => k.fov);
  return (f: number, to: THREE.Vector3, y = 0) => ({ pos: V(p[0](f), p[1](f) + y, p[2](f)), look: V(l[0](f), l[1](f) + y, l[2](f)).lerp(to, track(f)), fov: fov(f) });
};
const follow = (keys: Chase[], path: Path) => {
  const c = (g: (k: Chase) => number) => curve(keys.map((k) => [k.f, g(k)]), false, true), lag = c((k) => k.lag), fov = c((k) => k.fov), off = [0, 1, 2].map((i) => c((k) => k.off[i])), look = [0, 1, 2].map((i) => c((k) => k.look[i]));
  return (f: number) => { const s = path.s(f), l = lag(f), P = s < l ? path.at(0).addScaledVector(path.dir(0), s - l) : path.at(s - l); return { pos: P.add(V(off[0](f), off[1](f), off[2](f))), look: path.at(s).add(V(look[0](f), look[1](f), look[2](f))), fov: fov(f) }; };
};
const cams = Object.fromEntries(Object.entries(CAMS).map(([k, v]) => [k, still(v)])), chaseStart = follow(CAM_START, paths.start), chaseStreet = follow(CAM_STREET, paths.street);
/** 끝에서 모든 움직임이 스르르 멈춘다. 마지막 화면이 첫 슬라이드와 자연스럽게 이어지게 */
const SLOW = 70, END = INTRO.durationInFrames - 1, clock = (f: number) => { const u = f - (END - SLOW); return u <= 0 ? f : END - SLOW + u - (u * u) / (2 * SLOW); };

/** 비행기 한 대의 자리. up: 기울기(rad) */
type Pose = { p: THREE.Vector3; dir: THREE.Vector3; bank: number; size: number };
const yaw = (a: number) => V(Math.sin(a), 0, Math.cos(a));
const CREW = ["#f3efe6", "#a88be2", "#7fb4e8", "#f08e63", "#8fd0b0", "#f3efe6", "#6f4fd0", "#eea9c0", "#f3efe6", "#7fb4e8", "#f08e63", "#a88be2"];

// 연필 스케치: 책상에 앉은 카메라에서 바로 보이게 옆으로 돌려 그린다
const sketch = (k: number) => (g: CanvasRenderingContext2D, W: number, H: number) => {
  g.save(); g.translate(W, 0); g.rotate(Math.PI / 2); g.lineCap = g.lineJoin = "round"; g.strokeStyle = "rgba(58,48,36,.82)"; g.fillStyle = "rgba(58,48,36,.86)"; // 가로 H, 세로 W
  const L = (w: number, ...p: number[]) => { g.lineWidth = w * 1.5; g.beginPath(); for (let i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.stroke(); }, O = (x: number, y: number, a: number, b: number, w = 6) => { g.lineWidth = w * 1.5; g.beginPath(); g.ellipse(x, y, a, b, 0.05, 0.2, 6.5); g.stroke(); }, T = (t: string, x: number, y: number, s: number) => { g.font = `700 ${s}px "${TYPE.fontFamily}"`; g.textAlign = "center"; g.fillText(t, x, y); };
  if (k === 1) { O(420, 400, 190, 130); T("왜?", 420, 440, 110); L(6, 640, 420, 820, 470, 800, 440, 820, 470, 790, 492); L(6, 860, 360, 1220, 350, 1224, 600, 864, 606, 858, 350); L(6, 900, 430, 1160, 425); L(6, 900, 490, 1100, 486); L(5, 300, 700, 700, 690, 540, 800); T("될까?", 1000, 800, 90); }
  if (k === 2) { L(6, 250, 760, 250, 300); L(6, 250, 760, 720, 760); L(8, 270, 720, 360, 640, 440, 680, 540, 520, 690, 380); O(1000, 420, 200, 140); T("다시", 1000, 455, 105); L(14, 820, 330, 1190, 520); L(14, 1190, 320, 820, 530); L(6, 860, 700, 1240, 690); L(6, 860, 760, 1130, 755); }
  if (k === 3) { L(7, 330, 640, 1130, 300, 760, 720, 330, 640); L(7, 1130, 300, 640, 660, 650, 800, 760, 720); L(5, 180, 760, 260, 720); L(5, 120, 660, 230, 650); O(720, 500, 560, 330, 9); T("함께", 330, 330, 110); }
  g.restore();
};

export type Quality = { w: number; h: number; samples: number };
type Lamp = { l: THREE.PointLight; of: "lounge" | "office" | "desk"; p: number };
export type Set3D = Stage & { samples: number; kit: Kit; look: ReturnType<typeof createLook>; sky: ReturnType<typeof makeSky>; hero: Paper & { g: THREE.Group; maps: THREE.Texture[] }; crew: THREE.Group[]; stuff: Map<string, THREE.MeshStandardMaterial>; dash: THREE.InstancedMesh; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; key: THREE.SpotLight; lamps: Lamp[]; lift: Lift; rain: ReturnType<typeof createRain>; board: ReturnType<typeof createBoard>; wads: THREE.Mesh[]; props: Record<string, THREE.Group>; wetness: { m: Any; c: THREE.Color; r: number; e: number }[]; room: THREE.Object3D; frame: THREE.Object3D };
const DASHES = 220, YELLOW = "#ffc021";

/** 회의 때 탁자에 놓이는 물건: 노트북, 공책, 컵, 종이 */
const tableware = () => {
  const std = (color: string, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o }), alu = std("#b2b5b9", { roughness: 0.4, metalness: 0.5 }), key = std("#1d1f22"), shine = std("#0c1016", { emissive: "#cfe0ff", emissiveIntensity: 0.8 }), mug = std("#e8e5de", { roughness: 0.3 }), leaf = surface(std("#f1eee6", { roughness: 0.9 }), { scale: 4, grain: 0.03, blot: 0.03, bump: 0.0002 }), book = [std("#6f4fd0", { roughness: 0.8 }), std("#2a3447", { roughness: 0.8 }), std("#d0632f", { roughness: 0.8 })];
  const B = (g: THREE.Object3D, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  const put = (g: THREE.Group, x: number, y: number, z: number, r: number) => { const o = new THREE.Group(); o.position.set(x, y, z); o.rotation.y = r; g.add(o); return o; };
  return {
    laptop: (g: THREE.Group, x: number, y: number, z: number, r: number) => { const o = put(g, x, y, z, r); B(o, alu, 0.31, 0.014, 0.215, 0, 0, 0); B(o, key, 0.26, 0.002, 0.1, 0, 0.014, -0.03); const lid = new THREE.Group(); lid.position.set(0, 0.014, -0.106); lid.rotation.x = -0.28; o.add(lid); B(lid, alu, 0.31, 0.205, 0.008, 0, 0, 0); const s = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.18), shine); s.position.set(0, 0.104, 0.0045); lid.add(s); },
    mug: (g: THREE.Group, x: number, y: number, z: number) => { const c = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.039, 0.006], [0.041, 0.092], [0.038, 0.092], [0.035, 0.03], [0, 0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 28), mug); c.position.set(x, y, z); c.castShadow = c.receiveShadow = true; g.add(c); },
    book: (g: THREE.Group, x: number, y: number, z: number, r: number, k: number) => { const o = put(g, x, y, z, r); B(o, book[k % 3], 0.15, 0.014, 0.21, 0, 0, 0); },
    sheet: (g: THREE.Group, x: number, y: number, z: number, r: number) => { const o = put(g, x, y, z, r); for (let i = 0; i < 3; i++) { const b = B(o, leaf, 0.21, 0.0012, 0.297, i * 0.012, i * 0.0013, i * 0.009); b.rotation.y = i * 0.09; } },
  };
};

/** 사진. 파일이 없으면 null (저장소에는 직원 사진을 올리지 않는다) */
export type Photos = Record<string, HTMLImageElement | null | undefined>;
export const build = (width: number, height: number, photos: Photos = {}): Set3D => {
  const kit = createKit(), s = createStage(document.createElement("canvas"), width, height, 45, { route: true, open: true, lift: true, font: `"${TYPE.fontFamily}"`, kit }), w = s.w, sky = makeSky(s.gl), y4 = w.Y["4"] as number;
  colors(w.M); w.scene.add(sky.dome);
  // 실내등: 라운지 셋, 4층 하나, 책상 등 하나. 나머지 층은 고르게 퍼진 빛으로 대신한다
  const lamps: Lamp[] = [], lamp = (floor: string, of: Lamp["of"], p: number, x: number, y: number, z: number, color = "#ffe6c8", far = 20) => { const l = new THREE.PointLight(color, 0, far, 1.8); l.position.set(x, w.Y[floor] + y, z); w.F[floor].add(l); lamps.push({ l, of, p }); };
  for (const [l] of w.glow) l.visible = false;
  lamp("1", "lounge", 62, -2, 2.9, 2.5, "#ffe6c8"); lamp("1", "lounge", 62, 4.2, 2.9, -4.2, "#ffe6c8"); lamp("1", "lounge", 62, -6.6, 2.9, -0.9, "#ffe6c8"); lamp("4", "office", 9, -3, 1.9, 2.6); lamp("4", "desk", 1.8, -2.98, 1.12, -2.46, "#ffc887", 4);
  const key = new THREE.SpotLight("#fff1de", 0, 14, 1.12, 0.7, 1.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.camera.near = 0.4; key.shadow.radius = 5; w.scene.add(key, key.target);
  // 노란 비행기와 동료 비행기들
  const maps = [0, 1, 2, 3].map((k) => paperMap(1 + k * 0.45, k ? sketch(k) : undefined, k + 1)), P = paper(paperStuff(YELLOW, maps[0], 0.06)), g = new THREE.Group(); g.add(P.mesh); g.traverse((o) => o.layers.enable(1)); w.scene.add(g);
  const plain = paperMap(0.8), stuff: Set3D["stuff"] = new Map(), crew = CREW.map((c, i) => { if (!stuff.has(c)) stuff.set(c, paperStuff(c, plain, 0.03)); const q = paper(stuff.get(c)!, i + 1); q.set({ fold: 3, crumple: 0.05 + (i % 4) * 0.05, flap: ((i % 3) - 1) * 0.05 }); const o = new THREE.Group(); o.add(q.mesh); w.scene.add(o); return o; });
  // 사진 위에 겹쳐 그릴 때만 쓰는 빛
  { const a = new THREE.HemisphereLight("#fff6ea", "#8d7a5e", 1.15), b = new THREE.DirectionalLight("#ffeccc", 1.7); b.position.set(3, 9, 4); for (const l of [a, b]) { l.layers.set(1); w.scene.add(l); } }
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.88, toneMapped: false }), DASHES); dash.frustumCulled = false; w.scene.add(dash);
  w.route.walker.visible = w.route.trail.visible = w.route.wide.visible = false;
  // 회의 탁자 위의 물건들
  const ware = tableware(), props: Record<string, THREE.Group> = { table: new THREE.Group(), sofa: new THREE.Group() }; for (const k in props) w.scene.add(props[k]);
  { const g = props.table, [x, , y] = TABLES.long; ware.laptop(g, x + 0.24, y, 1.02, -Math.PI / 2 + Math.PI); ware.laptop(g, x - 0.24, y, 0.42, Math.PI / 2 + Math.PI); ware.laptop(g, x + 0.24, y, -0.95, -Math.PI / 2 + Math.PI); ware.sheet(g, x + 0.02, y, 0.05, 0.4); ware.sheet(g, x - 0.12, y, 1.35, -0.3); ware.sheet(g, x + 0.1, y, -0.5, 1.3); ware.book(g, x + 0.28, y, 0.45, 1.4, 0); ware.book(g, x - 0.26, y, -0.35, 1.7, 1); ware.book(g, x - 0.22, y, 1.6, 1.5, 2); for (const [a, b] of [[0.3, 1.38], [-0.3, 0.9], [0.3, 0.12], [-0.28, -0.75], [0.32, -0.5]]) ware.mug(g, x + a, y, b); }
  { const g = props.sofa, [x, z, y] = TABLES.low; ware.sheet(g, x, y, z, 0.5); ware.book(g, x + 0.2, y, z + 0.18, 0.9, 0); ware.mug(g, x - 0.22, y, z + 0.16); ware.mug(g, x + 0.1, y, z - 0.26); ware.laptop(g, x - 0.12, y, z - 0.2, 0.4); }
  // 구겨 버린 종이: 책상 위와 바닥
  const ball = paperStuff("#f3efe6"), ball2 = paperStuff(YELLOW), wads = [[-2.02, DESK, -2.0], [-2.75, DESK, -2.12], [-2.12, DESK, -2.38], [-1.72, 0, -1.9], [-2.98, DESK, -0.72], [-1.8, 0, -1.1], [-2.42, DESK, -2.42]].map(([x, y, z], i) => { const m = new THREE.Mesh(wad(i + 1), i % 3 === 1 ? ball2 : ball); m.position.set(x, y4 + y + 0.04, z); m.scale.setScalar(0.088 + (i % 3) * 0.012); m.rotation.set(i, i * 2, i * 3); m.castShadow = m.receiveShadow = true; w.scene.add(m); return m; });
  // 액자와 포스터: 사진이 없으면 세우지 않는다
  const picture = (name: string, w0: number | null, h0: number, rough = 0.3) => { const im = photos[name]; if (!im) return null; const t = new THREE.Texture(im); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; t.needsUpdate = true; const m = new THREE.Mesh(new THREE.PlaneGeometry(w0 ?? (h0 * im.width) / im.height, h0), new THREE.MeshStandardMaterial({ map: t, roughness: rough, emissive: "#ffffff", emissiveMap: t, emissiveIntensity: 0.1 })); m.receiveShadow = true; return m; };
  const pic = picture("group", null, 0.2, 0.25), frame = new THREE.Group();
  if (pic) { const { width: pw, height: ph } = pic.geometry.parameters, back = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.03, ph + 0.03, 0.014), new THREE.MeshStandardMaterial({ color: "#2a211a", roughness: 0.5 })); back.castShadow = back.receiveShadow = true; pic.position.z = 0.0075; frame.add(back, pic); frame.position.set(-3.02, y4 + DESK + ph / 2 + 0.014, -1.74); frame.rotation.set(-0.16, 1.18, 0, "YXZ"); w.F["4"].add(frame); }
  const card = picture("card", 0.09, 0.05, 0.6); if (card) { card.position.set(-2.12, y4 + DESK + 0.003, -1.62); card.rotation.set(-Math.PI / 2, 0, 1.75); w.F["4"].add(card); } // 명함
  const lift = createLift(s.gl, w.scene, { one: w.F["1"], four: w.F["4"], y4 }), room = w.F["1"].getObjectByName("room") as THREE.Object3D, board = createBoard(room);
  const poster = picture("poster", null, 0.84, 0.35); if (poster) { poster.position.set(LIFT.x - 0.115, 1.62, LIFT.z + 1.12); poster.rotation.y = -Math.PI / 2; room.add(poster); const small = poster.clone(); small.scale.setScalar(0.62); small.position.set(-9.874, 1.74, -0.76); small.rotation.y = Math.PI / 2; room.add(small); } // 스무 살 와일리 포스터
  const wetness = [["road", 0.5, 0.16, 1.7], ["pave", 0.5, 0.2, 1.5], ["court", 0.55, 0.2, 1.5], ["alley", 0.5, 0.2, 1.5], ["line", 0.75, 0.25, 1.3], ["stone", 0.7, 0.45, 1.1]].map(([k, c, r, e]) => { const m = w.M[k as string]; return { m, c: m.userData.real.clone(), r: m.roughness, e: m.envMapIntensity, to: [c, r, e] }; }) as Any;
  return { ...s, samples: LOOK.samples, kit, sky, look: createLook(s.gl, width, height), hero: { ...P, g, maps }, crew, stuff, dash, lamps, key, sun: w.sun, hemi: w.hemi, lift, rain: createRain(w.scene), board, wads, props, wetness, room, frame };
};

/** 경로 위의 비행기: 살랑거리고, 도는 쪽으로 기운다. calm: 흔들림을 줄이는 정도 */
const fly = (path: Path, f: number, size: number, wob = 1, near = 3): Pose => {
  const s = Math.min(path.len, path.s(f)), a = path.dir(s - 0.6), b = path.dir(s + 0.6), k = Math.min(1, smooth((path.len - s) / near) + 0.0);
  const p = path.at(s).add(V(0, (Math.sin(f * 0.11) * 0.05 + Math.sin(f * 0.043 + 1) * 0.06) * k * wob, 0));
  return { p, dir: path.dir(s), bank: ((a.z * b.x - a.x * b.z) * 1.5 + Math.sin(f * 0.07) * 0.1 * wob) * k, size };
};
const heroPose = (f: number, shot: Shot): Pose => {
  const size = hero.size(f);
  if (shot === "start") { const o = fly(paths.start, f, size, 1.2), k = 1 - span(f, 60, 130); o.bank += Math.sin(f * 0.21) * 0.34 * k + Math.sin(f * 0.087 + 1) * 0.2 * k; o.p.y += Math.sin(f * 0.15 + 2) * 0.09 * k; o.dir.y += Math.sin(f * 0.17) * 0.16 * k; o.dir.normalize(); return o; }
  if (shot === "street") {
    if (f < 606) { // 맞바람에 밀리고 흔들리다가, 라운지 탁자에 겨우 내려앉는다
      const o = fly(paths.street, f, size, 1.5, 2), g = gust(f), k = span(f, 190, 260) * (1 - span(f, 470, 548)), q = clamp01(g / 3); o.p.addScaledVector(paths.street.dir(paths.street.s(f)), -g); o.p.y += (Math.sin(f * 0.37) * 0.06 + Math.sin(f * 0.83) * 0.025 - q * 0.22) * k; o.p.z += Math.sin(f * 0.19) * 0.12 * k;
      o.bank += (Math.sin(f * 0.31) * 0.24 + Math.sin(f * 0.73 + 1) * 0.12) * k * (0.5 + q); o.dir.y += (q * 0.34 + Math.sin(f * 0.27) * 0.09) * k; o.dir.x += Math.sin(f * 0.23) * 0.1 * k; o.dir.normalize();
      const u = f - 560; if (u > 0) o.bank += 0.34 * (1 - Math.exp(-u / 5) * Math.cos(u * 0.45)) * (1 - span(f, 594, 606)); if (u > -8) o.dir.y *= 1 - clamp01((u + 8) / 8); return o;
    }
    const o = fly(paths.lounge, f, size, 0.7), k = span(f, 606, 624); o.p.y -= Math.sin(f * 0.11) * 0.035 * (1 - k); o.bank *= k; return o;
  }
  if (shot === "past") { const o = fly(paths.past, f, 3.2, 0.8), k = 1 - span(f, 1580, 1604); o.dir.lerp(V(0.75, 0.42, -0.5), 0.75 * k).normalize(); o.bank += (0.85 + Math.sin(f * 0.1) * 0.2) * k; return o; } // 날개가 보이게 비스듬히 난다
  if (shot === "table" || shot === "sofa" || shot === "wall") return fly(paths[shot], f, shot === "wall" ? 0.3 : 0.28, 0.6, 0.01);
  if (shot === "lift") {
    const y = liftY(f);
    if (f < 1252) { // 겨우 따라와 칸 가운데에 선다. 오르면서 문 쪽으로 돌아선다
      const o = fly(paths.late, f, size, 0.7, 0.8), weak = 1 - span(f, 1186, 1236), t = span(f, 1186, 1232); o.p.y += (Math.sin(f * 0.42) * 0.05 - Math.max(0, Math.sin(f * 0.12)) * 0.16 * (1 - span(f, 1120, 1160))) * weak * (1 - span(f, 1170, 1186) * 0.8) + Math.sin(f * 0.09) * 0.02;
      o.bank += Math.sin(f * 0.27) * 0.42 * weak; o.dir.y += (Math.sin(f * 0.29) * 0.12 - 0.2) * weak; if (f > 1170) { const a = Math.PI / 2 + Math.PI * t; o.dir.lerp(yaw(a), span(f, 1170, 1186)); if (t > 0) o.dir.copy(yaw(a)); o.bank += Math.sin(Math.PI * t) * 0.35; o.dir.y += 0.34 * t; o.p.y -= 0.12 * t; } o.dir.normalize(); o.p.y += y; return o;
    }
    if (f < 1478) { const o = fly(paths.office, f, size, 0.5, 2.2), u = f - 1336; if (f < 1286) { const q = 1 - span(f, 1252, 1286); o.dir.y += 0.34 * q; o.p.y -= 0.12 * q; } if (f < 1268) o.dir.lerp(yaw(-Math.PI / 2), 1 - span(f, 1252, 1268)).normalize(); if (u > -10) o.dir.y *= 1 - clamp01((u + 10) / 10); if (u > 0) o.bank += 0.3 * (1 - Math.exp(-u / 4) * Math.cos(u * 0.6)) * (1 - span(f, 1340, 1348)); return o; }
    const o = fly(paths.leave, f, size, 0.4), k = span(f, 1486, 1500); o.p.y -= (1 - k) * (Math.sin(f * 0.11) * 0.05 + Math.sin(f * 0.043 + 1) * 0.06) * 0.4; o.bank *= k; o.bank += Math.sin(f * 1.3) * 0.03 * Math.sin(Math.PI * clamp01((f - 1474) / 24)); if (f < 1486) o.dir.copy(V(0, 0, 1)); const c = span(f, 1492, 1512); o.dir.y += 0.42 * c; o.bank += Math.sin((f - 1492) * 0.13) * 0.5 * c; return o;
  }
  return fly(paths.dawn, f, size);
};

/** 앉거나 떠 있는 동료: 자리와, 바라보는 쪽 */
type Seat = [number, number, number, number?]; // x, y, z, 처음 방향
const SEATS: Seat[] = [[-7.42, 0.752, 1.95, 2.2], [-7.85, 0.752, -0.75, 0.6], [-7.3, 0.752, -1.62, -1.9], [-9.14, 1.062, 2.45, 2.6], [-7.35, 0.752, 1.05, -1.4], [-7.9, 0.752, 1.35, 2.2], [-4.7, 0.5, -0.76, 0.9], [-5.85, 0.46, -1.3, 0.7], [-8.9, 0.452, -4.75, 1.0], [-7.9, 0.902, -5.6, 0.6], [-5.9, 0.742, -3.2, 2.0], [-3.35, 0.46, -0.68, 0.3]];
const ROUND: Record<string, Seat[]> = {
  table: [[-6.98, 1.12, 1.35], [-6.95, 1.08, 0.1], [-7.02, 1.14, -1.0], [-8.28, 1.12, 0.9], [-8.3, 1.18, -0.3], [-8.2, 1.1, 1.75], [-7.75, 1.2, -1.75]],
  sofa: [[-4.6, 0.92, -0.95], [-3.4, 0.95, -0.85], [-2.35, 0.95, -1.45], [-4.75, 0.95, -2.2], [-3.9, 0.86, -3.05], [-2.85, 0.88, -3.1]],
};
const CABIN: Seat[] = [[7.62, 1.02, -3.02], [7.32, 1.26, -2.86], [7.58, 1.62, -2.12], [7.36, 0.92, -2.08], [7.74, 1.8, -2.96]];
const OFFICE: Seat[] = [[-6.4, 12.462, -0.62, 1.2], [-5.0, 12.462, -1.36, 1.0], [-7.7, 12.462, -1.4, 1.9], [-5.1, 12.462, 1.9, 2.2], [-6.5, 12.462, 2.5, 2.6]];
const toward = (p: THREE.Vector3, q: THREE.Vector3) => { const d = q.clone().sub(p); d.y *= 0.35; return d.normalize(); };
const crewPose = (i: number, f: number, shot: Shot, H: Pose): Pose | null => {
  if (shot === "start" || shot === "past") return null;
  if (shot === "street") { // 저마다 다른 곳을 보고 있다가, 하나씩 알아보고 돌아본다
    if (f < 380) return null; const [x, y, z, a = 0] = SEATS[i], p = V(x, y, z), at = 520 + i * 5.5, k = span(f, at, at + 13), hop = Math.sin(Math.PI * clamp01((f - at) / 13)) * 0.09, d = yaw(a).lerp(toward(p, H.p).setY(0).normalize(), k).normalize(); p.y += hop;
    return { p, dir: d, bank: (i % 2 ? 0.34 : -0.34) * (1 - k), size: 0.27 + (i % 3) * 0.02 };
  }
  if (shot === "table" || shot === "sofa") { // 둘러앉아 돌아가며 이야기한다. 말하는 비행기가 앞으로 나온다
    const l = ROUND[shot], c = shot === "table" ? V(TABLES.long[0], 1.0, 0.15) : V(TABLES.low[0], 0.85, TABLES.low[1]); if (i >= l.length) return null;
    const [x, y, z] = l[i], p = V(x, y, z), say = Math.max(0, Math.sin(f * 0.13 + i * 2.4)) ** 3, d = toward(p, c.clone().lerp(H.p, 0.3)); p.addScaledVector(V(c.x - x, 0, shot === "table" ? 0 : c.z - z).normalize(), say * 0.14); p.y += Math.sin(f * 0.09 + i * 1.7) * 0.025 + say * 0.05; d.y -= 0.1 + say * 0.22; return { p, dir: d.normalize(), bank: Math.sin(f * 0.08 + i) * 0.12, size: 0.25 };
  }
  if (shot === "wall") { // 판 앞을 오가며 쪽지를 붙인다. 마지막에는 엘리베이터 쪽으로 간다
    if (i >= 5) return null; const t = f * 0.045 + i * 1.9, p = V(5.55 + Math.sin(t * 1.3) * 0.35, 1.72 + Math.sin(t) * 0.42, -5.55 + (i - 2) * 0.72 + Math.sin(t * 0.7 + i) * 0.4), go = span(f, 1006 + i * 5, 1062 + i * 5), d = V(1, Math.cos(t) * 0.25, Math.cos(t * 0.7 + i) * 0.35).normalize();
    const e = V(5.6 + i * 0.12, 1.1 + (i % 3) * 0.22, -2.75 + (i % 2) * 0.3); return { p: p.lerp(e, go), dir: d.lerp(V(0.55, -0.1, 0.8), Math.sin(Math.PI * Math.min(1, go * 1.2)) * 0.9).normalize(), bank: Math.sin(t * 1.7) * 0.22, size: 0.25 };
  }
  if (shot === "lift") {
    const y = liftY(f);
    if (f >= 1260 && f < 1488) { // 4층에 내려 저마다의 책상으로
      if (i >= 5) return null; const a = 1260 + [6, 0, 9, 3, 12][i], u = clamp01((f - a) / 62), [cx, cy, cz] = CABIN[i], [x, Y, z, r = 0] = OFFICE[i], k = smooth(u), m = Math.sin(Math.PI * k); const p = V(cx + (x - cx) * k, cy + 11.7 + (Y - cy - 11.7) * smooth((u - 0.35) / 0.65) + m * 0.2, cz + (z - cz) * smooth((u - 0.2) / 0.8)); const d = V(-1, -0.12 * k, (z - cz) * 0.25 * m).normalize().lerp(yaw(r), span(u, 0.86, 1)).normalize(); return { p, dir: d, bank: m * 0.3 * Math.sign(z - cz) + span(u, 0.96, 1) * 0.34, size: 0.2 + 0.04 * k };
    }
    if (f >= 1488) { if (i >= 5) return null; const [x, Y, z, r = 0] = OFFICE[i], a = 1488 + i * 4, k = clamp01((f - a) / 60), e = k * k, p = V(x, Y, z).lerp(V(-3.4 + (i - 2) * 0.7, 13.75 + (i % 2) * 0.35, 8), e); p.y += Math.sin(Math.PI * Math.min(1, e * 1.4)) * 0.5; return { p, dir: yaw(r).lerp(V((-3.4 - x) * 0.12, 0.12, 1).normalize(), span(k, 0, 0.3)).normalize(), bank: 0.34 * (1 - span(k, 0, 0.2)) + Math.sin(f * 0.1 + i) * 0.1, size: 0.24 }; }
    if (i >= 5) return null; const [x, cy, z] = CABIN[i], a = 1036 + i * 6, u = clamp01((f - a) / 50), k = smooth(u), from = V(3.4 - i * 0.2, 1.15 + (i % 3) * 0.2, -2.6 + (i % 2 ? 0.28 : -0.24)), p = from.lerp(V(x, cy, z), k), t = span(u, 0.72, 1), dir = yaw(Math.PI / 2 + (z > -2.6 ? -1 : 1) * Math.PI * t); let bank = Math.sin(Math.PI * t) * 0.4 + Math.sin(f * 0.07 + i * 2) * 0.09;
    if (i === 1) { const n = span(f, 1100, 1118) * (1 - span(f, 1132, 1152)); p.lerp(V(6.97, 1.24, -2.6), n); dir.lerp(yaw(-Math.PI / 2), n).normalize(); bank = bank * (1 - n) + 1.35 * n * (1 - span(f, 1121, 1132)) + (f > 1112 && f < 1126 ? Math.sin(f * 2.1) * 0.05 : 0); } // 닫히는 문틈으로 코를 내민다
    const near = i === 1 || i === 3 ? 1 : 0.4, lean = span(f, 1188, 1200) * (1 - span(f, 1236, 1246)) * near; if (lean > 0) { const q = H.p.clone(); q.y -= y; p.lerp(q, lean * 0.1); } // 가까운 비행기들이 곁을 받쳐 준다
    p.y += Math.sin(f * 0.085 + i * 1.7) * 0.022 + y; return { p, dir, bank, size: 0.19 };
  }
  // 하늘: 흩어져 날던 비행기들이 하나씩 같은 방향으로 모인다
  if (i >= 11) return null; const u = f - 1525, row = Math.floor(i / 2) + 1, sd = i % 2 ? 1 : -1, lag = 2.6 + row * 3.1 + (i % 2) * 1.2, path = paths.dawn, s = path.s(f) - lag, mix = 1 - span(u, 20 + i * 8, 110 + i * 9), P = s < 0 ? path.at(0).addScaledVector(path.dir(0), s) : path.at(s), d = path.dir(Math.max(0, s)), side = V(-d.z, 0, d.x).normalize();
  const wander = V(Math.sin(i * 2.3) * 13, Math.cos(i * 1.7) * 6 - 2, Math.sin(i * 1.1 + 2) * 9); P.addScaledVector(side, sd * row * 1.55).add(V(0, -row * 0.42, 0)).addScaledVector(wander, mix * mix); const dir = d.clone().addScaledVector(V(Math.sin(i * 1.9 + u * 0.02), Math.sin(i + u * 0.03) * 0.3, Math.cos(i * 2.7 + u * 0.017)), mix * 0.9).normalize();
  P.y += Math.sin(f * 0.07 + i) * 0.22; return { p: P, dir, bank: Math.sin(f * 0.05 + i * 2) * 0.16 + mix * Math.sin(i) * 0.5, size: 1.5 + (i % 3) * 0.12 };
};
const place = (o: THREE.Object3D, P: Pose) => { o.position.copy(P.p); o.scale.setScalar(P.size); o.up.set(0, 1, 0); o.lookAt(P.p.clone().add(P.dir)); o.rotateZ(Math.max(-1.5, Math.min(1.5, P.bank))); o.updateMatrixWorld(); };

const D = new THREE.Object3D(), white = new THREE.Color(), base = new THREE.Color(YELLOW), damp = new THREE.Color("#b67c0e"), tone = new THREE.Color();
const camera = (st: Set3D, f: number, shot: Shot, H: Pose) => {
  let c = shot === "start" ? chaseStart(f) : cams[shot](f, H.p, shot === "lift" ? liftY(f) : 0);
  if (shot === "street" && f < CAMS.street[0].f) { const k = span(f, CAMS.street[0].f - 62, CAMS.street[0].f), a = chaseStreet(f); c = { pos: a.pos.lerp(c.pos, k), look: a.look.lerp(c.look, k), fov: a.fov * (1 - k) + c.fov * k }; const q = span(f, 200, 250) * (1 - span(f, 400, 450)); c.look.add(V(Math.sin(f * 0.21), Math.sin(f * 0.17 + 1), Math.sin(f * 0.13)).multiplyScalar(0.05 * q)); }
  const cam = st.cam; cam.near = shot === "lift" || shot === "start" ? 0.05 : 0.12; cam.position.copy(c.pos); cam.lookAt(c.look); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return cam;
};
const LIT: Partial<Record<Shot, number>> = { table: 0.8, sofa: 0.7, wall: 1, past: 0.7 };
const paint = (st: Set3D, f: number, shot: Shot) => { // 노란 비행기의 모양과 색
  const { hero: h } = st, wet = hero.wet(f), fold = shot === "lift" ? foldAt(f) : 3; h.set({ fold, used: fold < 2.999 ? 1 : 0, crumple: hero.crumple(f), droop: hero.droop(f) }); tone.copy(base).lerp(damp, wet * 0.8); const lit = shot === "lift" ? 1 - span(f, 1250, 1280) : shot === "street" ? 0.55 * span(f, 450, 540) : LIT[shot] ?? 0; tone.r *= 1 - 0.5 * lit; tone.g *= 1 - 0.58 * lit; tone.b *= 1 - 0.8 * lit; // 가까운 흰 불빛에 색이 날아가지 않게
  h.material.color.copy(tone); h.material.emissive.copy(tone); h.material.roughness = 0.82 - 0.4 * wet; h.material.emissiveIntensity = shot === "dawn" || shot === "start" || (shot === "street" && f < 440) ? 0.09 : 0.1; for (const m of st.stuff.values()) m.emissiveIntensity = shot === "dawn" ? 0.05 : shot === "wall" ? 0.32 : 0.17; h.material.map = h.maps[shot === "lift" ? step([[0, 0], ...SHEETS], f) : 0];
};

/** 사진 위에 얹을 노란 비행기만 그린다. 배경은 비어 있다 */
export const drawHero = (st: Set3D, f: number, shot: Shot) => {
  const { gl } = st, H = heroPose(f, shot), cam = camera(st, f, shot, H); paint(st, f, shot); place(st.hero.g, H); FILL.value.set(0.7, 0, 0); st.w.F["1"].visible = true; st.sky.set(hourAt(HOURS.street, 752));
  const bg = st.w.scene.background; st.w.scene.background = null; cam.layers.set(1); gl.setRenderTarget(null); gl.autoClear = true; gl.setClearColor(0, 0); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1; gl.clear(); gl.render(st.w.scene, cam); cam.layers.set(0); st.w.scene.background = bg;
};
export const draw = (st: Set3D, frame: number, shot: Shot) => {
  const { gl, w, cars, crew, dash, sun, hemi, kit, key, lift } = st, t = clock(frame) / 30, f = frame, now = hourAt(HOURS[shot], f), dark = clamp01(now.lamp / 1.3), H = heroPose(f, shot), y4 = w.Y["4"] as number;
  paint(st, f, shot); place(st.hero.g, H); crew.forEach((o, i) => { const P = crewPose(i, f, shot, H); o.visible = !!P; if (P) place(o, P); });
  const cam = camera(st, f, shot, H), pos = cam.position;
  // 보이지 않는 곳은 그리지 않는다. indoor: 1층 안, ride: 엘리베이터가 오르는 동안
  const ride = shot === "lift" && f >= 1197 && f < 1241, indoor = shot === "table" || shot === "sofa" || shot === "wall" || (shot === "street" && f >= 540) || (shot === "lift" && f < 1197), up = shot === "lift" && f >= 1241;
  for (const k of w.ORDER as string[]) if (k[0] !== "B") w.F[k].visible = !ride && (indoor ? k === "1" : up ? !["7", "R"].includes(k) : true); for (const o of w.F["1"].children) { o.userData.shown ??= o.visible; o.visible = o.userData.shown && (!indoor || o === st.room || o.position.x === 6.8); } st.sky.dome.visible = !ride && !indoor;
  lift.cab.visible = lift.light.visible = shot === "lift" || (shot === "wall" && f > 1000); lift.set({ y: shot === "lift" ? liftY(f) : 0, open: shot === "lift" ? openAt(f) : shot === "wall" ? span(f, 1024, 1050) : 0, floor: shot === "lift" ? step(FLOORS, f) : 1, step: ride ? Math.floor(f / 3) % 7 : -1, ride });
  st.props.table.visible = shot === "table"; st.props.sofa.visible = shot === "sofa"; if (shot === "wall") { const page = f < 962 ? 0 : f < 1012 ? 1 : 2, [a, b, c, d] = [[896, 936, 944, 962], [962, 996, 1000, 1012], [1012, 1034, 9998, 9999]][page]; st.board({ page, u: clamp01((f - a) / (b - a)), wipe: clamp01((f - c) / (d - c)) }); } else st.board({ page: 0, u: 0, wipe: 0 });
  st.wads.forEach((m, i) => { const u = shot === "lift" ? f - WADS[i] : -1; m.visible = u >= 0; if (u >= 0) { const k = Math.min(1, u / 7), y = [DESK, DESK, DESK, 0, DESK, 0, DESK][i], fall = y ? 0.28 : 0.6; m.position.y = y4 + y + 0.04 + fall * (1 - k * k) + (u > 7 ? Math.abs(Math.sin((u - 7) * 0.5)) * 0.045 * Math.exp(-(u - 7) * 0.28) : 0); m.rotation.set(i + Math.min(u, 16) * 0.16, i * 2, i * 3 + Math.min(u, 12) * 0.12); } });
  // 지나온 길의 점선은 마지막 하늘에서만 그린다
  let n = 0; if (shot === "dawn") for (let i = Math.floor((paths.dawn.s(f) - H.size * 1.1) / 1.7); i > 0 && n < DASHES; i--) { const s = i * 1.7, age = (paths.dawn.s(f) - s) / 80; if (age > 1) break; const p = paths.dawn.at(s), g = 1 - age * age; D.position.copy(p); D.lookAt(p.clone().add(paths.dawn.dir(s))); D.scale.set(0.13 * g, 0.13 * g, 0.78 * g); D.updateMatrix(); dash.setMatrixAt(n++, D.matrix); }
  dash.count = n; dash.instanceMatrix.needsUpdate = true; (dash.material as THREE.MeshBasicMaterial).color.copy(white.setScalar(0.3 + 0.7 * now.world));
  // 간판, 가로등, 창의 불은 어두워질수록 켜지고, 재료 색은 실제 색 그대로 둔다
  w.light(dark, {}, 1); glowSign(st, dark); kit.night(dark); LAMPS.value = dark * 0.9;
  for (const m of Object.values(w.M) as Any[]) if (m?.userData?.real) { m.color.copy(m.userData.real); m.envMapIntensity = m.userData.env ?? m.envMapIntensity; }
  w.M.purple.emissiveIntensity = 0; w.M.lamp.emissiveIntensity = 5; w.M.warm.emissiveIntensity = 5; w.M.screen.emissiveIntensity = w.M.screen2.emissiveIntensity = 0.62 - 0.27 * dark;
  // 비와 젖은 길
  const wetK = shot === "start" || shot === "street" ? span(f, 156, 220) : 0, fall = shot === "start" || shot === "street" ? rainAt(f) : 0; for (const { m, c, r, e, to } of st.wetness as Any[]) { m.color.copy(c).multiplyScalar(1 + (to[0] - 1) * wetK); m.roughness = r + (to[1] - r) * wetK; m.envMapIntensity = e + (to[2] - e) * wetK; } st.rain(indoor ? 0 : fall, t, pos);
  // 해와 하늘
  if (shot === "start") w.aim(-92, 44); else w.aim(-8, 60);
  sun.color.copy(now.beam); sun.intensity = now.power; sun.visible = !indoor && !ride; sun.position.copy(sun.target.position).addScaledVector(now.sun, 92);
  hemi.intensity = 0.12 * now.world; hemi.color.set("#cfe0f2"); hemi.groundColor.set("#a39c90"); w.scene.environment = st.sky.set(now);
  kit.north.visible = shot !== "dawn"; for (const o of kit.north.children) o.castShadow = now.sun.y > 0.6; // 낮은 해를 맞은편 건물이 가리지 않게
  // 실내등과 유리. 안에 들어가 있을 때는 창을 맑게 해서 바깥이 보이게 한다
  const on = { lounge: lightAt.lounge(f), office: lightAt.office(f), desk: lightAt.desk(f) }, one = (shot === "start" ? 1 : on.lounge) * (shot === "sofa" ? 0.6 : 1); // 소파에 둘러앉은 때는 저녁
  for (const { l, of, p } of st.lamps) { l.visible = of === "lounge" ? shot === "street" || indoor : up; l.intensity = p * on[of]; }
  key.visible = indoor; if (indoor) { const [a, b, k] = shot === "sofa" ? [V(-1.8, 3.6, 0.6), V(-3.6, 0, -1.9), 80] : shot === "wall" ? [V(3.4, 3.9, -3.8), V(6.2, 0.9, -5.6), 60] : shot === "lift" ? [V(3.2, 3.9, -1.4), V(4.6, 0, -2.7), 70] : [V(-5.2, 3.9, 1.9), V(-7.4, 0, -0.2), 90]; key.position.copy(a); key.target.position.copy(b); key.target.updateMatrixWorld(); key.intensity = k; key.color.copy(now.beam).lerp(white.set("#ffe9d0"), 0.6); }
  FILL.value.set(1.25 * one, 1.7 * on.office, 0.8 * lightAt.others(f));
  const inside: Record<string, number> = { "1": shot === "street" ? span(f, 430, 470) : 0, "4": shot === "lift" ? 1 : 0 };
  for (const id in st.panes) { const p = st.panes[id], { base, floor } = p.userData as { base: THREE.MeshStandardMaterial; floor: string }, open = base === w.M.curtain ? 0.74 - 0.3 * dark : 0.42 - 0.17 * dark; p.color.copy(base.color); p.emissiveIntensity = 0; p.opacity = open + (0.12 - open) * (inside[floor] ?? 0); }
  // 차
  const [lo, hi] = w.span as [number, number], L = hi - lo; w.cars.forEach((c: Any, i: number) => { const x = ((((cars[i] + c.v * t * 0.8 - lo) % L) + L) % L) + lo; c.g.position.x = x; c.g.scale.setScalar(Math.min(1, Math.max(0.001, Math.min(x - lo, hi - x) / 5))); });
  st.sky.dome.position.copy(pos); const wetAir = (shot === "start" || shot === "street") && !indoor ? 0.0052 * fall : 0;
  gl.shadowMap.needsUpdate = true; st.look(w.scene, cam, st.samples, now.exposure, LOOK.haze + wetAir, now.haze, f);
};
/** 확인용: 노란 비행기가 화면 어디에 있는지 [x, y(0~1), 화면 높이에 견준 길이] */
export const probe = (f: number, shot: Shot) => { const cam = new THREE.PerspectiveCamera(45, 16 / 9), H = heroPose(f, shot); camera({ cam } as unknown as Set3D, f, shot, H); const p = H.p.clone().project(cam); return [(p.x + 1) / 2, (1 - p.y) / 2, (H.size * 1.8) / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.distanceTo(H.p))]; };
