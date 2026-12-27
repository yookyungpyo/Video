import * as THREE from "three";
import { createLook } from "../real/look";
import { crumpled, paper, paperMap, paperStuff } from "../real/paper";
import { between, makeSky } from "../real/sky";
import { LAMPS } from "../real/surface";
import { Built, LookFile, PlaceData, buildPlace } from "./build";
import { TIMES, Time } from "./hours";
import { INDOOR } from "./rooms";

export type View = "비행" | "걷기" | "하늘";
/** 화면을 그리는 데 필요한 값. from~to: 길 전체를 0~1로 본 시작과 끝 자리, height: 나는 높이(m), side: 카메라가 옆으로 비켜선 거리(+는 오른쪽) */
export type Shot = { time: Time; view: View; from: number; to: number; frames: number; fps: number; plane: string | null; height: number; side: number; lookSide: number; fov: number; samples: number };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const SELF = 3; // 색종이가 그늘에서도 제 색으로 보이게 하는 정도 (인트로와 같다)

export const openPlace = (data: PlaceData, look: LookFile, w: number, h: number) => {
  (THREE as any).ColorManagement.legacyMode = false; const gl = new THREE.WebGLRenderer({ canvas: document.createElement("canvas"), antialias: false, alpha: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.setSize(w, h, false);
  gl.outputEncoding = THREE.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; (gl as any).physicallyCorrectLights = true;
  const scene = new THREE.Scene(), P: Built = buildPlace(data, look), sky = makeSky(gl), sun = new THREE.DirectionalLight("#fff", 1), hemi = new THREE.HemisphereLight("#cfe0f2", "#a39c90", 0.1), old = crumpled(5), stuff = paperStuff("#ffffff", paperMap(1), 0.06), sheet = paper(stuff), plane = new THREE.Group();
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.05; sun.shadow.radius = 2.5; stuff.normalMap = old.bend; stuff.normalScale.setScalar(0.4); sheet.set({ fold: 3 }); plane.add(sheet.mesh); scene.add(P.group, sky.dome, sun, sun.target, hemi, plane);
  const spill = Array.from({ length: 6 }, () => { const l = new THREE.PointLight("#ffd3a0", 0, 22, 1.7); l.visible = false; scene.add(l); return l; }); // 밤에만 켜는, 가게와 가로등에서 번지는 빛
  return { gl, scene, P, sky, spill, sun, hemi, plane, stuff, cam: new THREE.PerspectiveCamera(45, w / h, 0.15, 900), data, look: createLook(gl, w, h) };
};
export type Place3D = ReturnType<typeof openPlace>;

export const drawPlace = (st: Place3D, f: number, o: Shot) => {
  const { gl, scene, P, cam, sun, plane, stuff, data } = st, t = f / o.fps, { hour, az, el } = TIMES[o.time], now = between(hour, hour, 0), dark = Math.min(1, now.lamp / 1.3), F = P.flight, u = f / Math.max(1, o.frames - 1), s = F.len * (o.from + (o.to - o.from) * u);
  // 해: 이 동네의 실제 방위에 맞춘다
  const { ue, un } = data.origin, A = (az * Math.PI) / 180, E = (el * Math.PI) / 180, e = Math.sin(A), n = Math.cos(A); now.sun.set((e * ue + n * un) * Math.cos(E), Math.sin(E), (e * un - n * ue) * Math.cos(E));
  // 비행기와 카메라
  const bob = Math.sin(f * 0.11) * 0.05 + Math.sin(f * 0.043 + 1) * 0.07, a = F.at(s), b = F.at(Math.min(F.len, s + 3)), back = F.at(Math.max(0, s - 4.4)), size = 0.62, y = o.height + bob, dir = V(b.x - F.at(Math.max(0, s - 1)).x, 0, b.z - F.at(Math.max(0, s - 1)).z).normalize();
  if (o.view === "하늘") { const R = data.radius * 0.78, k = -0.9 + u * 0.5, c = F.at(F.len / 2); cam.position.set(c.x + Math.sin(k) * R, R * 0.62, c.z + Math.cos(k) * R); cam.lookAt(c.x, 0, c.z); }
  else { const eye = o.view === "걷기" ? 1.65 + Math.abs(Math.sin(t * 5.2)) * 0.02 : y + 1.0 + Math.sin(f * 0.03) * 0.06, p = o.view === "걷기" ? a : back, ahead = F.at(Math.min(F.len, s + 9)), over = Math.max(0, s + 9 - F.len); cam.position.set(p.x + p.r[0] * o.side, eye, p.z + p.r[1] * o.side); cam.lookAt(ahead.x + ahead.d[0] * over + ahead.r[0] * o.lookSide, eye + (o.view === "걷기" ? 0.35 : cam.aspect < 1 ? -0.05 : -0.55), ahead.z + ahead.d[1] * over + ahead.r[1] * o.lookSide); }
  cam.fov = o.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  plane.visible = !!o.plane && o.view === "비행"; if (plane.visible) {
    const c = new THREE.Color(o.plane!); if (c.b > c.r && c.b > c.g) c.r *= 1 - 0.45 * now.world; // 밝은 곳에서 보라가 분홍으로 쏠리지 않게
    const l = F.at(Math.max(0, s - 5)), m = F.at(Math.min(F.len, s + 5)), turn = l.d[0] * m.d[1] - l.d[1] * m.d[0]; stuff.color.copy(c); stuff.emissive.copy(c); stuff.emissiveIntensity = SELF * 0.24 * (0.35 + 0.65 * now.world); plane.position.set(a.x, y, a.z); plane.scale.setScalar(size); plane.up.set(0, 1, 0); plane.lookAt(plane.position.clone().add(dir).add(V(0, Math.cos(f * 0.11) * 0.05, 0))); plane.rotateZ(Math.max(-0.9, Math.min(0.9, turn * 1.1 + Math.sin(f * 0.07) * 0.1))); }
  // 빛: 그림자는 보고 있는 곳만 촘촘히 계산한다
  const wide = o.view === "하늘", half = wide ? data.radius * 0.95 : 62, look = wide ? V() : V(Math.round((cam.position.x + dir.x * 38) * 2) / 2, 0, Math.round((cam.position.z + dir.z * 38) * 2) / 2);
  sun.color.copy(now.beam); sun.intensity = now.power; sun.target.position.copy(look); sun.position.copy(look).addScaledVector(now.sun, half + 110); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 10, far: 2 * half + 200 }); sun.shadow.camera.updateProjectionMatrix(); sun.target.updateMatrixWorld();
  st.hemi.intensity = 0.12 * now.world; scene.environment = st.sky.set(now); st.sky.dome.position.copy(cam.position); st.sky.dome.scale.setScalar(1.9);
  INDOOR.value = 0.62 + dark * 0.3; LAMPS.value = dark * 0.3; P.kit.night(dark); for (const m of P.signs) m.emissiveIntensity = 0.1 + dark * 1.1; for (const m of P.lamps) m.emissiveIntensity = 0.3 + dark * 9;
  { const on = dark > 0.6 && !wide, at = cam.position.clone().addScaledVector(dir, 9), d = on ? P.glow.map((p) => [Math.hypot(p[0] - at.x, p[2] - at.z), p] as [number, number[]]).sort((m, n) => m[0] - n[0]) : []; st.spill.forEach((l, i) => { l.visible = on; if (!on || !d[i]) { l.intensity = 0; return; } const [k, p] = d[i], edge = d[6]?.[0] ?? 60; l.position.set(p[0], p[1], p[2]); l.intensity = 30 * dark * (p[1] > 5 ? 2.2 : 1) * ease((edge - k) / 6); }); } // 멀어지는 불은 서서히 꺼서 빛이 튀지 않는다
  for (const c of P.cars) { const L = c.path.len, k = (((c.s + c.v * c.dir * t) % L) + L) % L, p = c.path.at(k); c.g.position.set(p.x + p.r[0] * c.off, 0, p.z + p.r[1] * c.off); c.g.rotation.y = -Math.atan2(p.d[1], p.d[0]) + (c.dir < 0 ? Math.PI : 0); c.g.scale.setScalar(Math.max(0.001, ease(Math.min(k, L - k) / 5))); }
  gl.shadowMap.needsUpdate = true; st.look(scene, cam, o.samples, now.exposure, wide ? 0.0007 : 0.0011, now.haze, f);
};
