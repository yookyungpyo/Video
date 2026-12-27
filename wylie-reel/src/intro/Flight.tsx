import React, { useLayoutEffect, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { TYPE } from "../config";
import { Stage, createStage, glowSign } from "../stage";
import { Kit, colors, createKit } from "../real/kit";
import { createLook } from "../real/look";
import { Now, between, makeSky } from "../real/sky";
import { FILL, LAMPS } from "../real/surface";
import { CAM_DAWN, CAM_DESK, CAM_FLIGHT, CAM_START, CUT, Chase, HOURS, INTRO, LIGHTS, LOOK, PATH_DAWN, PATH_FLIGHT, PATH_START, PATH_THROW, REST, SIZE, Still, Way } from "./config";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => { t = clamp01(t); return t * t * (3 - 2 * t); };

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
const makePath = (way: Way[], moving: [boolean, boolean] = [true, true]) => {
  const pts = way.map(([x, y, z]) => V(x, y, z)), c = new THREE.CatmullRomCurve3(pts, false, "centripetal"), M = (pts.length - 1) * 120;
  c.arcLengthDivisions = M;
  const L = c.getLengths(M), len = L[M];
  const keys = way.map((w, i) => [w[3], L[i * 120]] as [number | undefined, number]).filter((k): k is [number, number] => k[0] !== undefined);
  return { len, s: curve(keys, ...moving), at: (s: number) => c.getPointAt(clamp01(s / len)), dir: (s: number) => c.getTangentAt(clamp01(s / len)), from: keys[0][0] };
};
type Path = ReturnType<typeof makePath>;

const sizeAt = curve(SIZE), lightAt = Object.fromEntries(Object.entries(LIGHTS).map(([k, v]) => [k, curve(v)])) as Record<keyof typeof LIGHTS, (f: number) => number>;
const hourAt = (f: number): Now => { let i = 0; while (i < HOURS.length - 2 && f >= HOURS[i + 1][0]) i++; const [a, A] = HOURS[i], [b, B] = HOURS[i + 1]; return between(A, B, smooth((f - a) / (b - a))); };
const paths = { start: makePath(PATH_START), flight: makePath(PATH_FLIGHT, [true, false]), throw: makePath(PATH_THROW, [false, true]), dawn: makePath(PATH_DAWN, [true, false]) };
const still = (keys: Still[]) => {
  const c = (g: (k: Still) => number, move = true) => curve(keys.map((k) => [k.f, g(k)]), move && keys !== CAM_START, false);
  const p = [0, 1, 2].map((i) => c((k) => k.pos[i])), l = [0, 1, 2].map((i) => c((k) => k.look[i])), track = c((k) => k.track), fov = c((k) => k.fov);
  return (f: number, plane: THREE.Vector3) => ({ pos: V(p[0](f), p[1](f), p[2](f)), look: V(l[0](f), l[1](f), l[2](f)).lerp(plane, track(f)), fov: fov(f) });
};
const camStart = still(CAM_START), camDawn = still(CAM_DAWN), camDesk = still(CAM_DESK);
const ch = (g: (k: Chase) => number) => curve(CAM_FLIGHT.map((k) => [k.f, g(k)]), false, true);
const chase = { lag: ch((k) => k.lag), fov: ch((k) => k.fov), off: [0, 1, 2].map((i) => ch((k) => k.off[i])), look: [0, 1, 2].map((i) => ch((k) => k.look[i])) };
/** 끝에서 모든 움직임이 스르르 멈춘다. 마지막 화면이 첫 슬라이드와 자연스럽게 이어지게 */
const SLOW = 70, END = INTRO.durationInFrames - 1;
const clock = (f: number) => { const u = f - (END - SLOW); return u <= 0 ? f : END - SLOW + u - (u * u) / (2 * SLOW); };

// 접은 종이비행기: 코가 +z
const paper = () => {
  const g = new THREE.Group(), v = [[0, 0, 1.1], [-0.72, 0.16, -0.7], [-0.09, 0.1, -0.7], [0, -0.3, -0.7], [0.09, 0.1, -0.7], [0.72, 0.16, -0.7]];
  for (const [a, b, c, col] of [[0, 2, 1, "#ffc21a"], [0, 5, 4, "#ffc21a"], [0, 3, 2, "#e08a00"], [0, 4, 3, "#c97600"]] as [number, number, number, string][]) {
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute([...v[a], ...v[b], ...v[c]], 3)); q.computeVertexNormals();
    const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.8, flatShading: true, emissive: col, emissiveIntensity: 0.2 })); m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
};
const DASHES = 260;

/** 브라우저에서 바로 재생할 때의 화질. 영상으로 뽑을 때는 쓰지 않는다 */
export type Quality = { w: number; h: number; samples: number };
type Set = Stage & { samples: number; kit: Kit; look: ReturnType<typeof createLook>; sky: ReturnType<typeof makeSky>; plane: THREE.Group; dash: THREE.InstancedMesh; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; lamps: { l: THREE.PointLight; of: "lounge" | "office" | "desk"; p: number }[] };
const build = (width: number, height: number): Set => {
  const kit = createKit(), s = createStage(document.createElement("canvas"), width, height, 45, { route: true, open: true, font: `"${TYPE.fontFamily}"`, kit }), w = s.w, sky = makeSky(s.gl);
  colors(w.M); w.scene.add(sky.dome); s.cam.near = 0.12;
  // 실내등: 라운지 셋, 4층 하나, 책상 등 하나. 나머지 층은 고르게 퍼진 빛으로 대신한다
  const lamps: Set["lamps"] = [], lamp = (floor: string, of: Set["lamps"][number]["of"], p: number, x: number, y: number, z: number, color = "#ffe6c8", far = 20) => { const l = new THREE.PointLight(color, 0, far, 1.8); l.position.set(x, w.Y[floor] + y, z); w.F[floor].add(l); lamps.push({ l, of, p }); };
  for (const [l] of w.glow) l.visible = false;
  lamp("1", "lounge", 105, -2, 3.2, 2.5); lamp("1", "lounge", 105, 4.4, 3.2, 0.5); lamp("1", "lounge", 105, -7, 3.2, -0.5); lamp("4", "office", 9, -3, 1.9, 2.6); lamp("4", "desk", 1.8, -2.98, 1.12, -2.46, "#ffc887", 4);
  const plane = paper(); w.scene.add(plane);
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.88, toneMapped: false }), DASHES);
  dash.frustumCulled = false; w.scene.add(dash);
  w.route.walker.visible = w.route.trail.visible = w.route.wide.visible = false;
  return { ...s, samples: LOOK.samples, kit, sky, look: createLook(s.gl, width, height), plane, dash, lamps, sun: w.sun, hemi: w.hemi };
};

/** f 프레임에 비행기가 어디에서 어디를 보고 있는지 */
const planeAt = (f: number, shot: "start" | "flight" | "dawn") => {
  const lift = PATH_THROW[0][3]!, land = PATH_FLIGHT[PATH_FLIGHT.length - 1][3]!, path = shot === "start" ? paths.start : shot === "dawn" ? paths.dawn : f < lift ? paths.flight : paths.throw;
  const s = Math.min(path.len, path.s(f)), a = path.dir(s - 0.9), b = path.dir(s + 0.9);
  const near = path === paths.flight ? smooth((path.len - s) / 3) : path === paths.throw ? smooth(s / 3) : 1; // 책상 가까이에서는 흔들림을 줄인다
  const p = path.at(s).add(V(0, (Math.sin(f * 0.11) * 0.05 + Math.sin(f * 0.043 + 1) * 0.06) * near, 0)), dir = path.dir(s);
  let bank = ((a.z * b.x - a.x * b.z) * 1.5 + Math.sin(f * 0.07) * 0.1) * near;
  if (shot === "flight" && f > REST.land && f < REST.wake[1]) { // 내려앉으면 한쪽 날개로 기울고, 바람이 들면 바르르 떨다가 일어선다
    const u = f - REST.land, wake = (f - REST.wake[0]) / (REST.wake[1] - REST.wake[0]), k = (1 - Math.exp(-u / 5) * Math.cos(u * 0.42)) * (1 - smooth(wake));
    dir.lerp(V(0.12, -0.165, 0.98), clamp01(k)).normalize(); bank += REST.tilt * k + Math.sin(f * 1.3) * 0.035 * Math.sin(Math.PI * clamp01((f - REST.wake[0] + 14) / 40)); if (f > land) p.y -= 0.006 * k;
  }
  return { p, dir, bank, path, s };
};

const D = new THREE.Object3D(), white = new THREE.Color();
const draw = (st: Set, frame: number, shot: "start" | "flight" | "dawn") => {
  const { gl, cam, w, cars, plane, dash, sun, hemi, kit } = st, t = clock(frame) / 30, now = hourAt(frame), dark = clamp01(now.lamp / 1.3), P = planeAt(frame, shot), size = sizeAt(frame);
  // 비행기와 지나온 길
  plane.position.copy(P.p); plane.scale.setScalar(size); plane.lookAt(P.p.clone().add(P.dir)); plane.rotateZ(Math.max(-0.7, Math.min(0.7, P.bank)));
  for (const m of plane.children) ((m as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity = 0.11 + 0.09 * now.world;
  const gap = shot === "dawn" ? 1.7 : 0.5, thick = shot === "dawn" ? 0.17 : 0.01 + 0.01 * smooth((size - 0.25) / 0.3) + 0.014 * smooth((size - 0.55) / 0.35), keep = shot === "dawn" ? 80 : shot === "start" ? 14 : P.path === paths.throw ? 5 : Math.max(2.6, chase.lag(frame) * 0.92); // 점선은 카메라에 닿기 전에 사라진다
  const fade = shot === "flight" && P.path === paths.flight ? 1 - smooth((frame - 735) / 30) : 1;
  let k = 0;
  if (fade > 0) for (let i = Math.floor((P.s - size * 1.1) / gap); i > 0 && k < DASHES; i--) {
    const s = i * gap, age = (P.s - s) / keep; if (age > 1) break;
    const p = P.path.at(s), g = (1 - age * age) * fade; D.position.copy(p); D.lookAt(p.clone().add(P.path.dir(s))); D.scale.set(thick * g, thick * g, gap * 0.46 * g); D.updateMatrix(); dash.setMatrixAt(k++, D.matrix);
  }
  dash.count = k; dash.instanceMatrix.needsUpdate = true; (dash.material as THREE.MeshBasicMaterial).color.copy(white.setScalar(0.3 + 0.7 * now.world));
  // 간판, 가로등, 창의 불은 어두워질수록 켜지고, 재료 색은 실제 색 그대로 둔다
  w.light(dark, {}, 1); glowSign(st, dark); kit.night(dark); LAMPS.value = dark * 0.9;
  for (const m of Object.values(w.M) as any[]) if (m?.userData?.real) { m.color.copy(m.userData.real); m.envMapIntensity = m.userData.env ?? m.envMapIntensity; }
  w.M.purple.emissiveIntensity = 0; w.M.lamp.emissiveIntensity = 5; w.M.warm.emissiveIntensity = 5; w.M.screen.emissiveIntensity = w.M.screen2.emissiveIntensity = 0.62 - 0.27 * dark;
  // 해와 하늘
  if (shot === "start") w.aim(-92, 44); else w.aim(-8, 60);
  sun.color.copy(now.beam); sun.intensity = now.power; sun.position.copy(sun.target.position).addScaledVector(now.sun, 92);
  hemi.intensity = 0.12 * now.world; hemi.color.set("#cfe0f2"); hemi.groundColor.set("#a39c90"); w.scene.environment = st.sky.set(now);
  kit.north.visible = shot !== "dawn"; for (const o of kit.north.children) o.castShadow = now.sun.y > 0.6; // 낮은 해를 맞은편 건물이 가리지 않게
  // 실내등과 유리. 안에 들어가 있을 때는 창을 맑게 해서 바깥이 보이게 한다
  const on = { lounge: lightAt.lounge(frame), office: lightAt.office(frame), desk: lightAt.desk(frame) };
  for (const { l, of, p } of st.lamps) { l.visible = shot === "flight" && (of === "lounge" ? frame < 625 : frame > 560); l.intensity = p * on[of]; }
  FILL.value.set(2.2 * on.lounge, 1.7 * on.office, 0.8 * lightAt.others(frame));
  const inside: Record<string, number> = { "1": smooth((frame - 396) / 30) * (1 - smooth((frame - 520) / 20)), "4": smooth((frame - 632) / 24) * (shot === "dawn" ? 0 : 1) };
  for (const id in st.panes) {
    const p = st.panes[id], { base, floor } = p.userData as { base: THREE.MeshStandardMaterial; floor: string }, open = base === w.M.curtain ? 0.74 - 0.3 * dark : 0.42 - 0.17 * dark;
    p.color.copy(base.color); p.emissiveIntensity = 0; p.opacity = open + (0.12 - open) * (inside[floor] ?? 0);
  }
  // 차
  const [lo, hi] = w.span as [number, number], L = hi - lo;
  w.cars.forEach((c: any, i: number) => { const x = ((((cars[i] + c.v * t * 0.8 - lo) % L) + L) % L) + lo; c.g.position.x = x; c.g.scale.setScalar(Math.min(1, Math.max(0.001, Math.min(x - lo, hi - x) / 5))); });
  // 카메라
  let { pos, look, fov } = (shot === "start" ? camStart : shot === "dawn" ? camDawn : camDesk)(frame, P.p);
  if (shot === "flight" && frame < CAM_DESK[0].f) { // 뒤따르다가 4층 책상 곁으로 옮겨 간다
    const k = smooth((frame - CAM_DESK[0].f + 46) / 46), F = paths.flight, s = F.s(frame), o = chase.off.map((c) => c(frame)), l = chase.look.map((c) => c(frame));
    pos = F.at(s - chase.lag(frame)).add(V(o[0], o[1], o[2])).lerp(pos, k); look = F.at(s).add(V(l[0], l[1], l[2])).lerp(look, k); fov = chase.fov(frame) * (1 - k) + fov * k;
  }
  cam.position.copy(pos); cam.lookAt(look); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); st.sky.dome.position.copy(pos);
  gl.shadowMap.needsUpdate = true; st.look(w.scene, cam, st.samples, now.exposure, LOOK.haze, now.haze, frame);
};

let ready: Set | null = null;
const looks: Record<string, Set["look"]> = {};
const tune = (st: Set, { w, h, samples }: Quality) => {
  const k = `${w}x${h}`; st.samples = samples;
  if (st.look !== looks[k]) { st.gl.setSize(w, h, false); st.look = looks[k] ??= createLook(st.gl, w, h, true); }
};
/** 미리보기 페이지: 재생하다가 멈칫하지 않도록 거리를 미리 짓고, 장면마다 한 번씩 그려 둔다. say: 진행 정도(0~1) */
export const prepare = async (q: Quality, shadow: number, say: (p: number) => void) => {
  const rest = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))), shots: [number, "start" | "flight" | "dawn"][] = [[30, "start"], [160, "flight"], [420, "flight"], [590, "flight"], [640, "flight"], [800, "flight"], [1000, "dawn"]];
  await rest(); const st = build(q.w, q.h); st.gl.debug.checkShaderErrors = false; st.sun.shadow.mapSize.set(shadow, shadow); tune(st, q); say(0.3);
  for (const [i, [f, shot]] of shots.entries()) { await rest(); draw(st, f, shot); st.gl.getContext().finish(); say(0.3 + (0.7 * (i + 1)) / shots.length); }
  ready = st; return st.gl;
};

export const Flight: React.FC<{ live?: Quality }> = ({ live }) => {
  const f = useCurrentFrame(), { width, height } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null), stage = useRef<Set | null>(null);
  useLayoutEffect(() => {
    const st = (stage.current ??= ready ?? build(width, height)), out = ref.current!.getContext("2d")!;
    if (live) tune(st, live);
    const shoot = (shot: "start" | "flight" | "dawn", a = 1) => { draw(st, f, shot); out.globalAlpha = a; out.drawImage(st.gl.domElement, 0, 0); out.globalAlpha = 1; };
    if (f >= CUT.dawn) return shoot("dawn");
    if (f < CUT.flight + CUT.dissolve) shoot("start");
    if (f >= CUT.flight) shoot("flight", smooth((f - CUT.flight + 1) / (CUT.dissolve + 1)));
  }, [f, width, height, live]);
  return <canvas ref={ref} width={live?.w ?? width} height={live?.h ?? height} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
