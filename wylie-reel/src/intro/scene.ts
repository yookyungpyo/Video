import * as THREE from "three";
import { TYPE } from "../config";
import { Kit, colors, createKit } from "../real/kit";
import { createLook } from "../real/look";
import { Paper, crumpled, paper, paperMap, paperStuff } from "../real/paper";
import { createMist } from "../real/mist";
import { createRain } from "../real/rain";
import { Hour, Now, between, makeSky } from "../real/sky";
import { makeStuff } from "../real/stuff";
import { FILL, LAMPS } from "../real/surface";
import { Stage, createStage, glowSign } from "../stage";
import { BRAND, CAM_DAWN, CAM_RISE, CAM_ROAD, Chase, GUST, HERO, HOURS, INTRO, LOOK, PATHS, RAIN, REWIND, CLIMB, Shot, Still, Way } from "./config";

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
const paths = { road: makePath(PATHS.road.way, PATHS.road.moving), rise: makePath(PATHS.rise.way, PATHS.rise.moving), dawn: makePath(PATHS.dawn.way, PATHS.dawn.moving) };
const hero = Object.fromEntries(Object.entries(HERO).map(([k, v]) => [k, curve(v)])) as Record<keyof typeof HERO, (f: number) => number>;
const climb = Object.fromEntries(Object.entries(CLIMB).map(([k, v]) => [k, curve(v)])) as Record<keyof typeof CLIMB, (f: number) => number>;
const gust = curve(GUST), rainAt = curve(RAIN), wetFrom = RAIN[0][0];
const hourAt = (keys: [number, Hour][], f: number): Now => { let i = 0; while (i < keys.length - 2 && f >= keys[i + 1][0]) i++; const [a, A] = keys[i], [b, B] = keys[i + 1]; return between(A, B, smooth((f - a) / (b - a))); };
const still = (keys: Still[]) => {
  const c = (g: (k: Still) => number) => curve(keys.map((k) => [k.f, g(k)]), true, false), p = [0, 1, 2].map((i) => c((k) => k.pos[i])), l = [0, 1, 2].map((i) => c((k) => k.look[i])), track = c((k) => k.track), fov = c((k) => k.fov);
  return (f: number, to: THREE.Vector3, y = 0) => ({ pos: V(p[0](f), p[1](f) + y, p[2](f)), look: V(l[0](f), l[1](f) + y, l[2](f)).lerp(to, track(f)), fov: fov(f) });
};
const follow = (keys: Chase[], path: Path) => {
  const c = (g: (k: Chase) => number) => curve(keys.map((k) => [k.f, g(k)]), false, true), lag = c((k) => k.lag), fov = c((k) => k.fov), off = [0, 1, 2].map((i) => c((k) => k.off[i])), look = [0, 1, 2].map((i) => c((k) => k.look[i]));
  return (f: number) => { const s = path.s(f), l = lag(f), P = s < l ? path.at(0).addScaledVector(path.dir(0), s - l) : path.at(s - l); return { pos: P.add(V(off[0](f), off[1](f), off[2](f))), look: path.at(s).add(V(look[0](f), look[1](f), look[2](f))), fov: fov(f) }; };
};
const camDawn = still(CAM_DAWN), camRoad = follow(CAM_ROAD, paths.road), camRise = follow(CAM_RISE, paths.rise);
/** 끝에서 모든 움직임이 스르르 멈춘다. 마지막 화면이 첫 슬라이드와 자연스럽게 이어지게 */
const SLOW = 70, END = INTRO.durationInFrames - 1, clock = (f: number) => { const u = f - (END - SLOW); return u <= 0 ? f : END - SLOW + u - (u * u) / (2 * SLOW); };

/** 비행기의 자리. bank: 기울기(rad) */
type Pose = { p: THREE.Vector3; dir: THREE.Vector3; bank: number; size: number };
export type Quality = { w: number; h: number; samples: number };
export type Set3D = Stage & { samples: number; kit: Kit; look: ReturnType<typeof createLook>; sky: ReturnType<typeof makeSky>; hero: Paper & { g: THREE.Group; maps: THREE.Texture[] }; dash: THREE.InstancedMesh; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; lamps: THREE.PointLight[]; rain: ReturnType<typeof createRain>; mist: ReturnType<typeof createMist>; wetness: { m: Any; c: THREE.Color; r: number; e: number; to: [number, number, number] }[] };
const DASHES = 220;

export const build = (width: number, height: number): Set3D => {
  const kit = createKit(), s = createStage(document.createElement("canvas"), width, height, 45, { route: true, open: true, font: `"${TYPE.fontFamily}"`, kit }), w = s.w, sky = makeSky(s.gl); makeStuff(s.gl);
  colors(w.M); w.scene.add(sky.dome); for (const [l] of w.glow) l.visible = false;
  // 라운지의 실내등 셋. 나머지 층은 고르게 퍼진 빛으로 대신한다
  const lamps = [[-2, 2.9, 2.5], [4.2, 2.9, -4.2], [-6.6, 2.9, -0.9]].map(([x, y, z]) => { const l = new THREE.PointLight("#ffe6c8", 62, 20, 1.8); l.position.set(x, w.Y["1"] + y, z); w.F["1"].add(l); return l; });
  const old = crumpled(5), maps = [paperMap(1), old.map], stuff = paperStuff(BRAND.logo, maps[0], 0.06), P = paper(stuff), g = new THREE.Group(); g.add(P.mesh); w.scene.add(g); stuff.normalMap = old.bend;
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.88, toneMapped: false }), DASHES); dash.frustumCulled = false; w.scene.add(dash);
  w.route.walker.visible = w.route.trail.visible = w.route.wide.visible = false;
  const wetness = ([["road", 0.5, 0.16, 1.7], ["pave", 0.5, 0.2, 1.5], ["court", 0.55, 0.2, 1.5], ["alley", 0.5, 0.2, 1.5], ["gutter", 0.55, 0.22, 1.5], ["curb", 0.65, 0.3, 1.2], ["line", 0.75, 0.25, 1.3], ["stone", 0.7, 0.45, 1.1]] as [string, number, number, number][]).map(([k, c, r, e]) => { const m = w.M[k]; return { m, c: m.userData.real.clone(), r: m.roughness, e: m.envMapIntensity, to: [c, r, e] as [number, number, number] }; });
  return { ...s, samples: LOOK.samples, kit, sky, look: createLook(s.gl, width, height), hero: { ...P, g, maps }, dash, lamps, sun: w.sun, hemi: w.hemi, rain: createRain(w.scene), mist: createMist(w.scene), wetness };
};

/** 경로 위의 비행기: 살랑거리고, 도는 쪽으로 기운다. calm: 흔들림을 줄이는 정도 */
const fly = (path: Path, f: number, size: number, wob = 1, near = 3): Pose => {
  const s = Math.min(path.len, path.s(f)), a = path.dir(s - 0.6), b = path.dir(s + 0.6), k = Math.min(1, smooth((path.len - s) / near) + 0.0);
  const p = path.at(s).add(V(0, (Math.sin(f * 0.11) * 0.05 + Math.sin(f * 0.043 + 1) * 0.06) * k * wob, 0));
  return { p, dir: path.dir(s), bank: ((a.z * b.x - a.x * b.z) * 1.5 + Math.sin(f * 0.07) * 0.1 * wob) * k, size };
};
const dashTo = REWIND.launch.way.map(([x, y, z]) => V(x, y, z));
const heroPose = (f: number, shot: Shot, again = 0, go = 0): Pose => {
  if (shot === "dawn") return fly(paths.dawn, f, hero.size(f));
  if (shot === "rise") { // 비바람에 흔들리며 솟다가, 구름을 뚫으면서 가라앉는다
    const o = fly(paths.rise, f, climb.size(f), 1), k = climb.rain(f); o.p.y += (Math.sin(f * 0.37) * 0.05 + Math.sin(f * 0.83) * 0.02) * k; o.bank += (Math.sin(f * 0.31) * 0.26 + Math.sin(f * 0.73 + 1) * 0.12) * k; o.dir.y += Math.sin(f * 0.27) * 0.12 * k; o.dir.normalize(); return o;
  }
  if (go > 0) { // 되감은 뒤: 화면을 앞질러 출구의 빛 쪽으로 곧게 치고 나간다
    const o = heroPose(REWIND.first, shot, 1), [b, c] = dashTo, u = 1 - go, d = b.clone().sub(o.p).multiplyScalar(u).addScaledVector(c.clone().sub(b), go).normalize(); o.dir.lerp(d, Math.min(1, go * 6)).normalize(); o.bank *= u ** 4; o.p.multiplyScalar(u * u).addScaledVector(b, 2 * u * go).addScaledVector(c, go * go); return o;
  }
  const o = fly(paths.road, f, hero.size(f), 1.2);
  // 어두운 계단: 더듬듯 비틀거리며 오르다가 빛이 보이면서 가라앉는다
  const a = (1 - span(f, 190, 290)) * (1 - again); o.bank += (Math.sin(f * 0.15) * 0.32 + Math.sin(f * 0.063 + 1) * 0.2) * a; o.p.y += Math.sin(f * 0.1 + 2) * 0.08 * a; o.dir.y += Math.sin(f * 0.12) * 0.16 * a;
  // 비와 맞바람: 밀려나고 흔들린다
  const g = gust(f), k = span(f, 744, 820) * (1 - span(f, 1040, 1120)), q = clamp01(g / 3); o.p.addScaledVector(paths.road.dir(paths.road.s(f)), -g); o.p.y += (Math.sin(f * 0.37) * 0.06 + Math.sin(f * 0.83) * 0.025 - q * 0.22) * k; o.p.z += Math.sin(f * 0.19) * 0.12 * k;
  o.bank += (Math.sin(f * 0.31) * 0.24 + Math.sin(f * 0.73 + 1) * 0.12) * k * (0.5 + q); o.dir.y += (q * 0.34 + Math.sin(f * 0.27) * 0.09) * k; o.dir.x += Math.sin(f * 0.23) * 0.1 * k; o.dir.normalize(); return o;
};
const place = (o: THREE.Object3D, P: Pose) => { o.position.copy(P.p); o.scale.setScalar(P.size); o.up.set(0, 1, 0); o.lookAt(P.p.clone().add(P.dir)); o.rotateZ(Math.max(-1.5, Math.min(1.5, P.bank))); o.updateMatrixWorld(); };

const D = new THREE.Object3D(), white = new THREE.Color(), PAPER = { stairs: [0.4, 0.045, 0.905], dim: [0.27, 0.026, 0.905], day: [0.155, 0.018, 0.905], sky: [0.105, 0.018, 0.905], wet: [0.19, 0.018, 0.62] }, tone = new THREE.Color(), tint = V();
const camera = (cam: THREE.PerspectiveCamera, f: number, shot: Shot, H: Pose) => {
  const c = shot === "dawn" ? camDawn(f, H.p) : shot === "rise" ? camRise(f) : camRoad(f), q = shot === "dawn" || shot === "rise" ? 0 : span(f, 760, 810) * (1 - span(f, 980, 1040)); c.look.add(V(Math.sin(f * 0.21), Math.sin(f * 0.17 + 1), Math.sin(f * 0.13)).multiplyScalar(0.05 * q)); // 바람에 화면도 조금 흔들린다
  cam.near = shot === "start" ? 0.05 : 0.12; cam.position.copy(c.pos); cam.lookAt(c.look); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
};

/* 종이의 색(선형 RGB). 밝을수록 보라가 분홍으로 쏠려 보이므로, 화면에 나온 색이 로고 색이 되게 밝은 곳일수록 더 푸른 쪽에서 시작한다 */
const SELF = 3; // 보라는 노랑보다 어두운 색이라, 어두운 계단과 빗속에서도 보이게 종이를 그만큼 더 환하게 한다
/** again: 되감은 뒤 다시 날릴 때(0~1). 비틀거리지 않고, 종이가 환해진다. go: 치고 나간 정도(0~1) */
export const draw = (st: Set3D, f: number, shot: Shot, again = 0, go = 0) => {
  const { gl, w, cam, cars, dash, sun, hemi, kit, hero: h } = st, t = clock(f) / 30, now = hourAt(HOURS[shot], f), dark = clamp01(now.lamp / 1.3), H = heroPose(f, shot, again, go), road = shot === "start" || shot === "street", pos = cam.position;
  // 비행기의 모양과 색. 구겨진 만큼 면이 각진다
  const R = shot === "rise" ? climb : hero, wet = R.wet(f), lit = 0.4 * (road ? span(f, 1090, 1140) : 0);
  h.set({ fold: 3, used: 0, crumple: R.crumple(f) * (shot === "rise" ? 0.6 : 1), droop: R.droop(f) }); h.material.map = h.maps[road ? 0 : 1]; h.material.normalScale.setScalar(R.crumple(f) * (shot === "rise" ? 2.5 : 1.2)); const cave = road ? 1 - span(f, 190, 290) : 0, ink = PAPER.dim.map((v, i) => { const c = v + (PAPER[shot === "rise" ? "sky" : "day"][i] - v) * Math.min(1, now.world), d = c + (PAPER.wet[i] - c) * wet * 0.6; return d + (PAPER.stairs[i] - d) * cave * (1 - 0.75 * again); }); tone.setRGB(ink[0], ink[1], ink[2]); tone.multiplyScalar(1 - 0.5 * lit); // 가까운 흰 불빛에 색이 날아가지 않게
  h.material.color.copy(tone); h.material.emissive.copy(tone); h.material.roughness = 0.82 - 0.4 * wet; h.material.emissiveIntensity = SELF * (0.07 + 0.07 * cave + (shot === "rise" ? 0.1 + 0.26 * span(f, 2326, 2380) : 0.24 * (road ? span(f, 220, 330) : 1)) * now.world + 0.6 * again); // 햇빛이 비쳐 드는 얇은 종이
  place(h.g, H); camera(cam, f, shot, H);
  // 지나온 길의 점선은 마지막 하늘에서만 그린다
  let n = 0; if (shot === "dawn") for (let i = Math.floor((paths.dawn.s(f) - H.size * 1.1) / 1.7); i > 0 && n < DASHES; i--) { const s = i * 1.7, age = (paths.dawn.s(f) - s) / 80; if (age > 1) break; const p = paths.dawn.at(s), g = 1 - age * age; D.position.copy(p); D.lookAt(p.clone().add(paths.dawn.dir(s))); D.scale.set(0.13 * g, 0.13 * g, 0.78 * g); D.updateMatrix(); dash.setMatrixAt(n++, D.matrix); }
  dash.count = n; dash.instanceMatrix.needsUpdate = true; (dash.material as THREE.MeshBasicMaterial).color.copy(white.setScalar(0.3 + 0.7 * now.world));
  // 간판, 가로등, 창의 불은 어두워질수록 켜지고, 재료 색은 실제 색 그대로 둔다
  w.light(dark, {}, 1); glowSign(st, dark); kit.night(dark); LAMPS.value = dark * 0.9;
  for (const m of Object.values(w.M) as Any[]) if (m?.userData?.real) { m.color.copy(m.userData.real); m.envMapIntensity = m.userData.env ?? m.envMapIntensity; }
  w.M.purple.emissiveIntensity = 0; w.M.lamp.emissiveIntensity = 0.12 + 5 * dark; w.M.warm.emissiveIntensity = 5; w.M.screen.emissiveIntensity = w.M.screen2.emissiveIntensity = 0.62 - 0.27 * dark;
  // 비와 젖은 길
  const wetK = road ? span(f, wetFrom + 14, wetFrom + 90) : shot === "rise" ? 0.7 : 0, fall = road ? rainAt(f) : shot === "rise" ? climb.rain(f) : 0; for (const { m, c, r, e, to } of st.wetness) { m.color.copy(c).multiplyScalar(1 + (to[0] - 1) * wetK); m.roughness = r + (to[1] - r) * wetK; m.envMapIntensity = e + (to[2] - e) * wetK; } st.rain(fall, t, pos); st.mist(shot === "rise" ? climb.mist(f) : 0, t, cam, H.p, tint.copy(now.shade).lerp(now.lit, 0.35 + 0.3 * now.world));
  // 해와 하늘
  if (shot === "start") w.aim(-88, 48); else if (road) w.aim(-34, 66); else if (shot === "rise") w.aim(24, 80); else w.aim(-8, 60);
  sun.color.copy(now.beam); sun.intensity = now.power; sun.position.copy(sun.target.position).addScaledVector(now.sun, 92);
  hemi.intensity = 0.12 * now.world; hemi.color.set("#cfe0f2"); hemi.groundColor.set("#a39c90"); w.scene.environment = st.sky.set(now); st.sky.dome.position.copy(pos);
  kit.north.visible = shot !== "dawn"; for (const o of kit.north.children) o.castShadow = now.sun.y > 0.6; // 낮은 해를 맞은편 건물이 가리지 않게
  // 실내등과 유리. 문 앞에 다가가면 창을 맑게 해서 안이 보이게 한다
  for (const l of st.lamps) l.visible = shot === "street"; FILL.value.set(1.25, 1.05, 0.8);
  const near = road ? span(f, 1020, 1120) : 0; for (const id in st.panes) { const p = st.panes[id], { base, floor } = p.userData as { base: THREE.MeshStandardMaterial; floor: string }, open = base === w.M.curtain ? 0.74 - 0.3 * dark : 0.42 - 0.17 * dark; p.color.copy(base.color); p.emissiveIntensity = 0; p.opacity = open + (0.24 - open) * (floor === "1" ? near : 0); }
  // 차
  const [lo, hi] = w.span as [number, number], L = hi - lo; w.cars.forEach((c: Any, i: number) => { const x = ((((cars[i] + c.v * t * 0.8 - lo) % L) + L) % L) + lo; c.g.position.x = x; c.g.scale.setScalar(Math.min(1, Math.max(0.001, Math.min(x - lo, hi - x) / 5))); });
  gl.shadowMap.needsUpdate = true; st.look(w.scene, cam, st.samples, now.exposure, LOOK.haze + 0.0052 * fall, now.haze, f);
};
/** 확인용: 비행기가 화면 어디에 있는지 [x, y(0~1), 화면 높이에 견준 길이] */
export const probe = (f: number, shot: Shot) => { const cam = new THREE.PerspectiveCamera(45, 16 / 9), H = heroPose(f, shot); camera(cam, f, shot, H); const p = H.p.clone().project(cam); return [(p.x + 1) / 2, (1 - p.y) / 2, (H.size * 1.8) / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.distanceTo(H.p))]; };
