import React, { useLayoutEffect, useRef } from "react";
import { interpolateColors, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { TYPE } from "../config";
import { Stage, createStage, glowSign, paintPanes } from "../stage";
import { createKit } from "../real/kit";
import { createLook } from "../real/look";
import { SUN, makeSky } from "../real/sky";
import { LOOK, ARMS, BLUR, SMOOTH, CAM_DAWN, CAM_FLIGHT, CAM_START, CUT, Chase, DAWN, DUSK, INTRO, LEVELS, NIGHT, PATH_DAWN, PATH_FLIGHT, PATH_START, PATH_THROW, SIZE, SKY, SKY_DAWN, Still, TURN, Way } from "./config";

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
const makePath = (way: Way[], first?: THREE.Vector3, last?: THREE.Vector3, moving: [boolean, boolean] = [true, true]) => {
  const pts = way.map(([x, y, z]) => V(x, y, z)); if (first) pts[0] = first; if (last) pts[pts.length - 1] = last;
  const c = new THREE.CatmullRomCurve3(pts, false, "centripetal"), M = (pts.length - 1) * 120;
  c.arcLengthDivisions = M;
  const L = c.getLengths(M), len = L[M];
  const keys = way.map((w, i) => [w[3], L[i * 120]] as [number | undefined, number]).filter((k): k is [number, number] => k[0] !== undefined);
  return { len, s: curve(keys, ...moving), at: (s: number) => c.getPointAt(clamp01(s / len)), dir: (s: number) => c.getTangentAt(clamp01(s / len)), from: keys[0][0] };
};
type Path = ReturnType<typeof makePath>;

const sizeAt = curve(SIZE), nightAt = curve(NIGHT), duskAt = curve(DUSK), dawnAt = curve(DAWN);
const levelAt = Object.fromEntries(Object.entries(LEVELS).map(([k, v]) => [k, curve(v)]));
const armAt = Object.fromEntries(Object.entries(ARMS).map(([k, v]) => [k, [curve(v.map((a) => [a[0], a[1]])), curve(v.map((a) => [a[0], a[2]]))]])) as Record<"start" | "desk", ((f: number) => number)[]>;
const still = (keys: Still[]) => {
  const c = (g: (k: Still) => number, move = true) => curve(keys.map((k) => [k.f, g(k)]), move && keys !== CAM_START, false);
  const p = [0, 1, 2].map((i) => c((k) => k.pos[i])), l = [0, 1, 2].map((i) => c((k) => k.look[i])), track = c((k) => k.track), fov = c((k) => k.fov);
  return (f: number, plane: THREE.Vector3) => ({ pos: V(p[0](f), p[1](f), p[2](f)), look: V(l[0](f), l[1](f), l[2](f)).lerp(plane, track(f)), fov: fov(f) });
};
const camStart = still(CAM_START), camDawn = still(CAM_DAWN);
const ch = (g: (k: Chase) => number) => curve(CAM_FLIGHT.map((k) => [k.f, g(k)]), false, true);
const chase = { lag: ch((k) => k.lag), fov: ch((k) => k.fov), off: [0, 1, 2].map((i) => ch((k) => k.off[i])), look: [0, 1, 2].map((i) => ch((k) => k.look[i])) };
/** 끝에서 모든 움직임이 스르르 멈춘다. 마지막 화면이 첫 슬라이드와 자연스럽게 이어지게 */
const REST = 70, END = INTRO.durationInFrames - 1;
const clock = (f: number) => { const u = f - (END - REST); return u <= 0 ? f : END - REST + u - (u * u) / (2 * REST); };

/** 하늘: 카메라가 고개를 움직여도 하늘색이 따라 흔들리지 않게 지평선에 맞춰 칠한다 */
const paintSky = (g: CanvasRenderingContext2D, f: number, cam: THREE.PerspectiveCamera, w: number, h: number, last: boolean) => {
  const dir = cam.getWorldDirection(V(0, 0, 0)), pitch = Math.asin(dir.y), half = Math.tan((cam.fov * Math.PI) / 360);
  const y = (el: number) => h / 2 - (Math.tan(Math.max(-1.3, Math.min(1.3, el - pitch))) / half) * (h / 2);
  const top = y(last ? SKY_DAWN.from : 0.62), hor = y(last ? SKY_DAWN.to : -0.03), gr = g.createLinearGradient(0, top, 0, hor), at = SKY.map((k) => k[0]);
  (last ? SKY_DAWN.stops : [0, 0.42, 0.8, 1]).forEach((s, i) => gr.addColorStop(s, last ? SKY_DAWN.colors[i] : interpolateColors(f, at, SKY.map((k) => k[1][i]))));
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
};

// 접은 종이비행기: 코가 +z
const paper = () => {
  const g = new THREE.Group(), v = [[0, 0, 1.1], [-0.72, 0.16, -0.7], [-0.09, 0.1, -0.7], [0, -0.3, -0.7], [0.09, 0.1, -0.7], [0.72, 0.16, -0.7]];
  for (const [a, b, c, col] of [[0, 2, 1, "#ffc21a"], [0, 5, 4, "#ffc21a"], [0, 3, 2, "#e08a00"], [0, 4, 3, "#c97600"]] as [number, number, number, string][]) {
    const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute([...v[a], ...v[b], ...v[c]], 3)); q.computeVertexNormals();
    const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.8, flatShading: true, emissive: col, emissiveIntensity: 0.28 })); m.castShadow = true; g.add(m);
  }
  return g;
};
const DASHES = 260;

type Set = Stage & { real: ReturnType<typeof createLook> | null;  plane: THREE.Group; dash: THREE.InstancedMesh; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; paths: Record<"start" | "flight" | "throw" | "dawn", Path>; hold: Record<"start" | "desk", THREE.Vector3>; mix: HTMLCanvasElement; sum: HTMLCanvasElement };
const build = (width: number, height: number): Set => {
  const s = createStage(document.createElement("canvas"), width, height, 45, { route: true, open: true, font: `"${TYPE.fontFamily}"`, kit: LOOK.real ? createKit() : null });
  if (LOOK.real) { const sky = makeSky(s.gl); s.w.scene.add(sky.dome); s.w.scene.environment = sky.env; }
  if (LOOK.real) { // 한낮: 라운지와 4층 말고는 등을 끄고, 라운지에는 등을 더 단다
    for (const [l, , k] of s.w.glow) l.visible = k === "4" || (k === "1" && l.position.z < 9 && Math.abs(l.position.x) < 9);
    for (const [x, z] of [[4.4, 0.5], [-7, -0.5]]) { const l = new THREE.PointLight("#ffffff", 0, 20, 1.8); l.position.set(x, 3.2, z); s.w.F["1"].add(l); s.w.glow.push([l, 0, "1"]); }
  }
  s.cam.near = 0.12;
  const plane = paper(); s.w.scene.add(plane);
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.88, toneMapped: false }), DASHES);
  dash.frustumCulled = false; s.w.scene.add(dash);
  s.w.route.walker.visible = s.w.route.trail.visible = s.w.route.wide.visible = false;
  // 손 위치에서 경로의 시작과 끝을 잡는다
  const at = (n: "start" | "desk", p: THREE.Vector3) => p.applyAxisAngle(V(0, 1, 0), s.w.throwers[n].g.rotation.y).add(s.w.throwers[n].g.position);
  const both = (n: "start" | "desk", t: number) => at(n, s.w.throwers[n].hand(-1, t).add(s.w.throwers[n].hand(1, t)).multiplyScalar(0.5).add(V(0, 0.13, 0.05)));
  const one = (n: "start" | "desk", t: number) => at(n, s.w.throwers[n].hand(-1, t).add(V(0, 0.1, 0)));
  const hold = { start: both("start", 1.5), desk: both("desk", 1.45) };
  return { ...s, real: LOOK.real ? createLook(s.gl, width, height) : null, plane, dash, hold, mix: Object.assign(document.createElement("canvas"), { width, height }), sum: Object.assign(document.createElement("canvas"), { width, height }),
    sun: s.w.scene.children.find((o: any) => o.isDirectionalLight), hemi: s.w.scene.children.find((o: any) => o.isHemisphereLight),
    paths: { start: makePath(PATH_START, one("start", 1.95)), flight: makePath(PATH_FLIGHT, undefined, hold.desk, [true, false]), throw: makePath(PATH_THROW, one("desk", 1.95)), dawn: makePath(PATH_DAWN, undefined, undefined, [true, false]) } };
};

/** f 프레임에 비행기가 어디에서 어디를 보고 있는지 */
const planeAt = (st: Set, f: number, shot: "start" | "flight" | "dawn") => {
  const held = shot === "start" ? f < PATH_START[0][3]! : shot === "flight" && f >= 750 && f < PATH_THROW[0][3]!;
  if (held) {
    const n = shot === "start" ? "start" : "desk", T = st.w.throwers[n], r = T.g.rotation.y, fwd = V(Math.sin(r), 0, Math.cos(r));
    const rt = armAt[n][1](f), up = smooth((rt - 1.5) / 0.5) * (Math.abs(rt - armAt[n][0](f)) > 0.05 ? 1 : 0);
    const hand = T.hand(-1, rt).add(V(0, 0.1, 0)).applyAxisAngle(V(0, 1, 0), r).add(T.g.position);
    const p = st.hold[n].clone().lerp(hand, up);
    let dir = fwd.clone();
    if (n === "desk") { // 날아온 방향 그대로 받았다가 창 쪽으로 돌려 잡는다
      const k = smooth((f - TURN[0]) / (TURN[1] - TURN[0])), arrive = st.paths.flight.dir(st.paths.flight.len), a0 = Math.atan2(arrive.x, arrive.z);
      const a = a0 + (Math.atan2(fwd.x, fwd.z) - a0) * k; dir = V(Math.sin(a), arrive.y * (1 - k), Math.cos(a)); p.y += Math.sin(Math.PI * k) * 0.1;
    }
    dir.y += up * 0.22;
    return { p, dir: dir.normalize(), bank: 0, path: n === "start" ? null : st.paths.flight, s: st.paths.flight.len };
  }
  const path = shot === "start" ? st.paths.start : shot === "dawn" ? st.paths.dawn : f < 750 ? st.paths.flight : st.paths.throw;
  const s = Math.min(path.len, path.s(f)), a = path.dir(s - 0.9), b = path.dir(s + 0.9);
  const near = path === st.paths.flight ? smooth((path.len - s) / 3) : 1; // 손 가까이에서는 흔들림을 줄인다
  const bob = Math.sin(f * 0.11) * 0.05 + Math.sin(f * 0.043 + 1) * 0.06;
  return { p: path.at(s).add(V(0, bob * near, 0)), dir: path.dir(s), bank: (a.z * b.x - a.x * b.z) * 1.5 + Math.sin(f * 0.07) * 0.1 * near, path, s };
};

const draw = (st: Set, frame: number, shot: "start" | "flight" | "dawn", width: number, height: number) => {
  const { gl, cam, w, cars, plane, dash, sun, hemi } = st, f = clock(frame), t = f / 30;
  const n = nightAt(frame), dusk = duskAt(frame), dawn = dawnAt(frame), P = planeAt(st, frame, shot);
  // 비행기와 지나온 길
  plane.position.copy(P.p); plane.scale.setScalar(sizeAt(frame)); plane.lookAt(P.p.clone().add(P.dir)); plane.rotateZ(Math.max(-0.7, Math.min(0.7, P.bank)));
  const gap = shot === "dawn" ? 1.7 : 0.5, thick = shot === "dawn" ? 0.17 : 0.024 + 0.026 * smooth((sizeAt(frame) - 0.55) / 0.35), keep = shot === "dawn" ? 80 : shot === "start" ? 14 : Math.max(3.6, chase.lag(frame) * 0.92); // 점선은 카메라에 닿기 전에 사라진다
  const fade = shot === "flight" && frame >= 750 ? 1 - smooth((frame - 750) / 26) : 1;
  let k = 0;
  if (P.path && (fade > 0 || P.path === st.paths.throw)) for (let i = Math.floor((P.s - sizeAt(frame) * 1.1) / gap); i > 0 && k < DASHES; i--) {
    const s = i * gap, age = (P.s - s) / keep; if (age > 1) break;
    const p = P.path.at(s), g = (1 - age * age) * (P.path === st.paths.throw ? 1 : fade); D.position.copy(p); D.lookAt(p.clone().add(P.path.dir(s))); D.scale.set(thick * g, thick * g, gap * 0.46 * g); D.updateMatrix(); dash.setMatrixAt(k++, D.matrix);
  }
  dash.count = k; dash.instanceMatrix.needsUpdate = true;
  // 던지는 사람
  for (const m of ["start", "desk"] as const) w.throwers[m].pose(armAt[m][0](frame), armAt[m][1](frame));
  // 빛
  const level: Record<string, number> = {}; for (const q in levelAt) level[q] = levelAt[q](frame);
  w.light(n, level, 1); glowSign(st, Math.min(1, n * 1.2)); paintPanes(st, n, (q) => (level[q] ?? 1) > 0.1 || q === "4" ? 1 : 0.7);
  if (shot === "start") w.aim(-92, 44); else w.aim(-8, 60);
  sun.color.lerp(WARM, dusk * 0.75).lerp(ROSE, dawn); sun.intensity *= 1 + dusk * 0.25; sun.intensity += (4.4 - sun.intensity) * dawn;
  sun.position.y = 52 - 20 * dusk - 18 * dawn; sun.position.x += 62 * dawn;
  hemi.color.lerp(PINK, Math.max(dusk * 0.5, dawn)); hemi.groundColor.lerp(LILAC, dawn); hemi.intensity += (1.15 - hemi.intensity) * dawn;
  if (st.real) { // 실제 한낮의 해와 하늘빛
    sun.color.set("#fff0d9"); sun.intensity = LOOK.sun; sun.position.copy(sun.target.position).addScaledVector(SUN, 92); hemi.intensity = 0.12; hemi.color.set("#cfe0f2"); hemi.groundColor.set("#a39c90");
    for (const [l, , k] of w.glow) { l.intensity = l.visible && k === "1" ? LOOK.lounge : 0; l.color.set("#ffe6c8"); }
    w.M.glass.opacity = 0.3; w.M.curtain.opacity = 0.84; w.M.lamp.emissiveIntensity = 5; w.M.warm.emissiveIntensity = 5; w.M.screen.emissiveIntensity = 0.8;
  }
  // 차와 사람
  const [lo, hi] = w.span as [number, number], L = hi - lo;
  w.cars.forEach((c: any, i: number) => { const x = ((((cars[i] + c.v * t * 0.8 - lo) % L) + L) % L) + lo; c.g.position.x = x; c.g.scale.setScalar(Math.min(1, Math.max(0.001, Math.min(x - lo, hi - x) / 5))); });
  w.crew.forEach((p: any, i: number) => {
    const walking = p.y < 0.1 && Math.abs(Math.sin(p.r)) > 0.9 && (p.z > 12 || p.x < -12), ph = i * 2.1;
    p.g.position.set(p.x + (walking ? Math.sin(p.r) * t * 0.9 : 0), p.y + Math.abs(Math.sin(t * (walking ? 7 : 3.2) + ph)) * (walking ? 0.05 : 0.03), p.z);
    p.g.rotation.y = p.r + (walking ? 0 : Math.sin(t * 1.5 + ph) * 0.18);
  });
  // 카메라
  let pos: THREE.Vector3, look: THREE.Vector3, fov: number;
  if (shot === "flight") {
    const F = st.paths.flight, s = Math.min(F.len, F.s(Math.min(frame, 750))), o = chase.off.map((c) => c(frame)), l = chase.look.map((c) => c(frame));
    pos = F.at(s - chase.lag(frame)).add(V(o[0], o[1], o[2]));
    look = F.at(s).lerp(P.p, smooth((frame - 868) / 30)).add(V(l[0], l[1], l[2])); fov = chase.fov(frame);
  } else ({ pos, look, fov } = (shot === "start" ? camStart : camDawn)(frame, P.p));
  cam.position.copy(pos); cam.lookAt(look); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  gl.shadowMap.needsUpdate = true;
  if (st.real) { st.real(w.scene, cam, LOOK.samples, LOOK.exposure, LOOK.haze, frame); st.mix.getContext("2d")!.drawImage(gl.domElement, 0, 0); return; }
  const one = st.mix.getContext("2d")!, all = st.sum.getContext("2d")!, many = shot === "dawn" ? SMOOTH : 1;
  for (let i = 0; i < many; i++) {
    if (many > 1) cam.setViewOffset(width, height, ((i + 0.5) / many) - 0.5, ((((i * 2 + 1) % (many + 1)) + 0.5) / many) - 0.5, width, height);
    gl.render(w.scene, cam); cam.clearViewOffset();
    paintSky(one, frame, cam, width, height, shot === "dawn"); one.drawImage(gl.domElement, 0, 0);
    if (many > 1) { all.globalAlpha = 1 / (i + 1); all.drawImage(st.mix, 0, 0); all.globalAlpha = 1; }
  }
  if (many > 1) one.drawImage(st.sum, 0, 0);
};
const D = new THREE.Object3D(), WARM = new THREE.Color("#ffa56e"), ROSE = new THREE.Color("#ffb27a"), PINK = new THREE.Color("#ffd9ec"), LILAC = new THREE.Color("#8a6be0");

export const Flight: React.FC = () => {
  const f = useCurrentFrame(), { width, height } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null), stage = useRef<Set | null>(null);
  useLayoutEffect(() => {
    const st = (stage.current ??= build(width, height)), out = ref.current!.getContext("2d")!;
    const lay = (a: number) => { out.globalAlpha = a; out.drawImage(st.mix, 0, 0); out.globalAlpha = 1; };
    if (f >= CUT.dawn) { draw(st, f, "dawn", width, height); return lay(1); }
    if (f < CUT.flight + CUT.dissolve) { draw(st, f, "start", width, height); lay(1); }
    if (f < CUT.flight) return;
    const mix = smooth((f - CUT.flight + 1) / (CUT.dissolve + 1)), many = f > BLUR.from + CUT.dissolve && f < BLUR.to ? BLUR.samples : 1;
    for (let i = 0; i < many; i++) { draw(st, f + (many > 1 ? ((i + 0.5) / many - 0.5) * BLUR.shutter : 0), "flight", width, height); lay(many > 1 ? 1 / (i + 1) : mix); }
  }, [f, width, height]);
  return <canvas ref={ref} width={width} height={height} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};
