import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { H, W } from "../config";
import { clamp, inCubic, inOut, mix, outCubic, outExpo, ring, rnd, seg, smooth } from "../motion";

/** "The one who turns the flow" — a film made only of objects. No figure appears in it; the leader is one red piece
 *  among white ones, four times over:
 *    1  ten thousand needles, each pointing its own way, until a red one settles and a wave of alignment runs out from it
 *    2  a river of marbles pouring over an edge, until one red gate swings across and the whole river bends
 *    3  one red domino, and a fall that forks and forks until it is two and a half thousand
 *    4  an arch closing in on itself, until a red keystone drops in — and then carries everything that lands on it
 *  and the conclusion: the needles again, coming to stand behind the red one until they are a single arrow.
 *  Glazed white pieces on a midnight floor, a low key light with real shadows, reflections from an environment map,
 *  haze, a lens with a focal plane. Everything is a function of the frame number. */
export const NAVY = "#0A0F1E", FLOOR = "#172038", WHITE = "#EEF1F6", RED = "#E8391F";
export const FLOW_TOTAL = 1020, CH = { needles: 0, flow: 210, chain: 420, arch: 630, end: 810, close: 872 }, TM = { settle: 40, turn: 150, gate: 291, tip: 438, key: 690, loads: [716, 738, 758], lock: 938 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), col = (c: string) => new THREE.Color(c), inExpo = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, 10 * t - 10));
const wrap = (a: number) => a - 6.283185 * Math.round(a / 6.283185);

const POST = /* glsl */ `
#include <packing>
uniform sampler2D tColor, tDepth; uniform float focus, aper, near, far, maxR, vig; uniform vec2 px; varying vec2 vUv;
float vz(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
float coc(float z) { return clamp(abs(1.0 / focus - 1.0 / z) * aper, 0.0, 1.0); }
void main() {
  float zc = vz(vUv), cc = coc(zc), wsum = 1.0; vec3 acc = texture2D(tColor, vUv).rgb;
  if (aper > 0.0) for (int i = 1; i <= 30; i++) {
    float fi = float(i), r = sqrt(fi / 30.0) * maxR, a = fi * 2.39996323; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px;
    float zs = vz(uv), cs = coc(zs), w = smoothstep(r - 2.0, r + 2.0, (zs < zc ? cs : min(cs, cc)) * maxR);
    acc += texture2D(tColor, uv).rgb * w; wsum += w;
  }
  vec2 d = vUv - 0.5; gl_FragColor = vec4(acc / wsum * (1.0 - vig * dot(d, d)), 1.0);
  #include <colorspace_fragment>
}`;

const build = (canvas: HTMLCanvasElement) => {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, W / H, 0.1, 2000);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, depthTexture: new THREE.DepthTexture(W, H) }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const post = new THREE.ShaderMaterial({ uniforms: { tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, focus: { value: 10 }, aper: { value: 0 }, near: { value: 0.1 }, far: { value: 2000 }, maxR: { value: 26 }, vig: { value: 0.9 }, px: { value: new THREE.Vector2(1 / W, 1 / H) } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: POST, depthTest: false, depthWrite: false });
  const pScene = new THREE.Scene(), pCam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); quad.frustumCulled = false; pScene.add(quad);
  try { const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.42; } catch (e) { /* no reflections then */ }
  scene.background = col(NAVY);

  const hemi = new THREE.HemisphereLight(0x9fb4e6, 0x0a0f1e, 0.55), key = new THREE.DirectionalLight(0xfff0dc, 2.6), rim = new THREE.DirectionalLight(0x7fa2ff, 1.2), lamp = new THREE.PointLight(RED, 0, 16, 1.8);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0003; scene.add(hemi, key, key.target, rim, rim.target, lamp);
  const SUN = V(-0.55, 0.52, 0.65).normalize();
  const sun = (t: THREE.Vector3, size: number, dir = SUN) => {
    key.position.copy(t).addScaledVector(dir, size * 2.5 + 30); key.target.position.copy(t); key.target.updateMatrixWorld();
    const c = key.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.5; c.far = size * 5 + 90; c.updateProjectionMatrix(); key.shadow.normalBias = size / 1300;
    rim.position.copy(t).add(V(-dir.x * 30, 14, -dir.z * 30)); rim.target.position.copy(t); rim.target.updateMatrixWorld();
  };
  const glaze = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.32, metalness: 0.02, ...o });
  const redM = () => glaze(RED, { roughness: 0.28, emissive: col("#7A1408"), emissiveIntensity: 0.5 }), floorM = new THREE.MeshStandardMaterial({ color: FLOOR, roughness: 0.55, metalness: 0.15 });
  const sh = <T extends THREE.Object3D>(o: T, cast = true, recv = true) => { o.traverse((m) => { m.castShadow = cast; m.receiveShadow = recv; }); return o; };
  const floor = sh(new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), floorM), false, true); scene.add(floor);
  const G = Array.from({ length: 5 }, () => { const g = new THREE.Group(); scene.add(g); return g; });
  const look = (p: THREE.Vector3, t: THREE.Vector3, fov = 32) => { cam.position.copy(p); cam.fov = fov; cam.up.set(0, 1, 0); cam.lookAt(t); cam.updateProjectionMatrix(); };
  const fog = (near: number, far: number) => { scene.fog = new THREE.Fog(NAVY, near, far); };
  const m4 = new THREE.Matrix4(), mB = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), cW = col(WHITE), cR = col(RED), cT = new THREE.Color();

  // ── 1 · the needles ──────────────────────────────────────────────────────────────────────────────────────────
  const T1 = 2.45, T2 = 3.75, dart = new THREE.ConeGeometry(0.12, 0.52, 4, 1).rotateY(Math.PI / 4).rotateX(Math.PI / 2).scale(1, 0.42, 1);
  const ND: { x: number; z: number; r: number; a0: number; w: number; p: number }[] = [];
  for (let row = -70; row <= 70; row++) for (let c = -62; c <= 62; c++) { const x = (c + (row & 1) * 0.5) * 0.62, z = row * 0.537 - 6, r = Math.hypot(x, z); if (r > 0.95 && r < 37) { const i = ND.length; ND.push({ x, z, r, a0: rnd(i, 1) * 6.283, w: (rnd(i, 2) - 0.5) * 0.11, p: rnd(i, 3) * 6.283 }); } }
  const needles = new THREE.InstancedMesh(dart, glaze("#D3DAE8", { flatShading: true }), ND.length); needles.frustumCulled = false; needles.castShadow = needles.receiveShadow = true;
  const redNeedle = sh(new THREE.Group().add(new THREE.Mesh(dart.clone().scale(2.4, 2.4, 2.4), Object.assign(redM(), { flatShading: true })))), pin = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 10).translate(0, 0.17, 0), glaze("#2A3550")));
  const wave = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 200).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: RED, transparent: true, side: THREE.DoubleSide })); m.position.y = 0.03; return m; });
  G[0].add(needles, redNeedle, pin, ...wave);
  const chaos = (n: (typeof ND)[number], f: number) => n.a0 + n.w * f + 0.7 * Math.sin(0.09 * f + n.p);
  const c1 = (f: number) => {
    floor.visible = true;
    const redA = f < TM.turn ? T1 + 1.5 * Math.cos(f * 0.23) * (1 - smooth(seg(f, 18, TM.settle))) + (f >= TM.settle ? 0.25 * ring(f, TM.settle, 6, 4) : 0) : T2 + (T1 - T2) * Math.exp(-(f - TM.turn) / 2.6) * Math.cos((f - TM.turn) * 0.7);
    redNeedle.position.set(0, 0.36, 0); redNeedle.rotation.y = redA;
    const V1 = 0.42, V2 = 0.85, r1 = Math.max(0, (f - 50) * V1), r2 = Math.max(0, (f - 152) * V2);
    wave[0].visible = f > 50 && r1 < 40; wave[0].scale.set(r1, 1, r1); (wave[0].material as THREE.MeshBasicMaterial).opacity = 0.75 * (1 - r1 / 40);
    wave[1].visible = f > 152 && r2 < 46; wave[1].scale.set(r2, 1, r2); (wave[1].material as THREE.MeshBasicMaterial).opacity = 0.85 * (1 - r2 / 46);
    ND.forEach((n, i) => {
      const h1 = 50 + n.r / V1, h2 = 152 + n.r / V2; let a: number, hop = 0;
      if (f < h1) a = chaos(n, f); else if (f < h2) { const t = f - h1; a = T1 + wrap(chaos(n, h1) - T1) * Math.exp(-t / 4.5) * Math.cos(0.6 * t); hop = 0.16 * Math.exp(-t / 3.5) * Math.abs(Math.sin(0.55 * t)); }
      else { const t = f - h2; a = T2 + (T1 - T2) * Math.exp(-t / 4) * Math.cos(0.62 * t); hop = 0.14 * Math.exp(-t / 3.5) * Math.abs(Math.sin(0.55 * t)); }
      needles.setMatrixAt(i, m4.compose(V(n.x, 0.1 + hop, n.z), q4.setFromEuler(e4.set(0, a, 0)), V(1, 1, 1)));
    });
    needles.instanceMatrix.needsUpdate = true;
    lamp.position.set(0, 1.1, 0); lamp.intensity = 14 + 30 * Math.exp(-Math.max(0, f - TM.settle) / 6) * (f >= TM.settle ? 1 : 0) + 30 * Math.exp(-Math.max(0, f - TM.turn) / 6) * (f >= TM.turn ? 1 : 0);
    const k0 = smooth(seg(f, TM.settle + 2, 122)), k1 = smooth(seg(f, 118, 198)), whip = inExpo(seg(f, 200, 210)), az = 0.3 * seg(f, 0, 210) - 0.12, d2 = V(Math.sin(T2), 0, Math.cos(T2));
    const p = V(1.9, 0.78, 2.7).lerp(V(5, 13, 20), k0).lerp(V(1.5, 46, 15), k1).applyAxisAngle(V(0, 1, 0), az), t = V(0, 0.32, 0).lerp(V(0, 0, -5), k0).lerp(V(0, 0, -3), k1).addScaledVector(d2, 46 * whip);
    look(p.addScaledVector(d2, 16 * whip), t, 32); sun(V(0, 0, -4), 46); fog(mix(5, 40, k0), mix(22, 120, k0)); key.intensity = 2.6;
    return [p.distanceTo(t), mix(2.4, 0.12, k0)];
  };

  // ── 2 · the river ────────────────────────────────────────────────────────────────────────────────────────────
  const EDGE = 15, Z0 = -70, SJ = 64.5, SPEED = 0.22, LC = 132, NB = 5200, PIV = V(-2.1, 0, -5), GATE = 0.86;
  const slab = sh(new THREE.Mesh(new THREE.BoxGeometry(400, 40, 200).translate(0, -20, EDGE - 100), floorM), false, true), balls = new THREE.InstancedMesh(new THREE.SphereGeometry(0.105, 12, 9), glaze(WHITE, { roughness: 0.22 }), NB); balls.frustumCulled = false; balls.castShadow = balls.receiveShadow = true;
  const gate = sh(new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.7, 6.2).translate(0, 1.35, 3.1), redM())), hinge = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 3, 20).translate(0, 1.5, 0), glaze("#2A3550"))); gate.position.copy(PIV); hinge.position.copy(PIV);
  // the new course: it turns along the gate, then on to the right
  const BP: number[][] = []; { let x = 0, z = Z0 + SJ; for (let k = 0; k <= 700; k++) { const d = k * 0.1, psi = GATE * smooth(d / 3.2) + 2.1 * smooth((d - 4) / 11); BP.push([x, z, psi]); x += 0.1 * Math.sin(psi); z += 0.1 * Math.cos(psi); } }
  const goal = new THREE.Group(); { const m = new THREE.MeshStandardMaterial({ color: WHITE, emissive: col("#FFF4E0"), emissiveIntensity: 1.6 }), e = BP[260]; goal.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 9, 0.5).translate(-4.2, 4.5, 0), m), new THREE.Mesh(new THREE.BoxGeometry(0.5, 9, 0.5).translate(4.2, 4.5, 0), m), new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.5, 0.5).translate(0, 9.2, 0), m)); goal.position.set(e[0], 0, e[1]); goal.rotation.y = e[2]; }
  const glowL = new THREE.PointLight(0xfff0d8, 0, 60, 1.6); G[1].add(slab, balls, gate, hinge, goal, glowL);
  const c2 = (f: number) => {
    fog(60, 260); floor.visible = false; key.intensity = 2.6;
    const g = f >= TM.gate && f < TM.gate + 2 ? TM.gate : f, al = -0.14 * smooth(seg(g, 270, 284)) + (GATE + 0.14) * inExpo(seg(g, 284, TM.gate)) + (g >= TM.gate ? 0.05 * ring(g, TM.gate, 7, 5) : 0); gate.rotation.y = al;
    for (let i = 0; i < NB; i++) {
      const s = (f * SPEED + rnd(i, 1) * LC) % LC, o = (rnd(i, 2) + rnd(i, 3) - 1) * 1.75, fJ = f - (s - SJ) / SPEED, wob = 0.12 * Math.sin(s * 0.5 + rnd(i, 4) * 6.28); let x: number, y = 0.105, z: number;
      if (s <= SJ || fJ < TM.gate) { x = o + wob; z = Z0 + s; if (z > EDGE) { const t = (z - EDGE) / SPEED; y -= 0.011 * t * t; z += 0.02 * t; } }   // the old course: straight on, and over the edge
      else { const d = Math.min(69.9, s - SJ), k = Math.floor(d * 10), b = BP[k], o2 = mix(o, 0.95 + 0.42 * o, smooth(d / 3) * (1 - smooth((d - 9) / 14))) + wob; x = b[0] + Math.cos(b[2]) * o2; z = b[1] - Math.sin(b[2]) * o2; }
      balls.setMatrixAt(i, m4.makeTranslation(x, y, z));
    }
    balls.instanceMatrix.needsUpdate = true;
    const e = BP[260]; glowL.position.set(e[0], 5, e[1]); glowL.intensity = 260 * smooth(seg(f, 296, 340)); goal.visible = true; (goal.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material.emissiveIntensity = 0.25 + 1.6 * smooth(seg(f, 296, 340));
    lamp.position.set(PIV.x + 1.4, 2.2, PIV.z + 2.5); lamp.intensity = 22 + (g >= TM.gate ? 90 * Math.exp(-(g - TM.gate) / 7) : 0);
    const a = smooth(seg(f, 256, 284)), c = inOut(seg(f, 300, 392)), into3 = inExpo(seg(f, 412, 420));
    const p = V(2.8, 2.9, EDGE + 11).lerp(V(9.5, 3.6, 7.8), a).lerp(V(7.5, 80, 9), c), t = V(0, 0.1, EDGE - 7).lerp(V(0.2, 1.1, -2.4), a).lerp(V(7.5, 0, -5), c); p.y -= 40 * into3;
    look(p, t, 34); sun(V(4, 0, 0), 58);
    return [mix(mix(13, 11.5, a), p.distanceTo(t), c), mix(mix(0.9, 1.3, a), 0.1, c)];
  };

  // ── 3 · the chain ────────────────────────────────────────────────────────────────────────────────────────────
  const DM: { x: number; z: number; h: number; d: number }[] = [], GAP = 0.36, FSP = 0.21;
  const grow = (x: number, z: number, h: number, dist: number, depth: number) => { const L = 8 * Math.pow(0.8, depth), n = Math.round(L / GAP); for (let k = 0; k < n; k++) DM.push({ x: x + Math.sin(h) * GAP * (k + 0.5), z: z + Math.cos(h) * GAP * (k + 0.5), h, d: dist + GAP * (k + 0.5) }); if (depth < 8) { const da = 0.24 * Math.pow(0.94, depth), ex = x + Math.sin(h) * L, ez = z + Math.cos(h) * L; grow(ex, ez, h - da, dist + L, depth + 1); grow(ex, ez, h + da, dist + L, depth + 1); } };
  grow(0, 0, Math.PI, 0, 0);
  const dGeo = new THREE.BoxGeometry(0.27, 0.54, 0.085), dom = new THREE.InstancedMesh(dGeo, glaze("#ffffff"), DM.length); dom.frustumCulled = false; dom.castShadow = dom.receiveShadow = true;
  const redDom = sh(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.12), redM())); G[2].add(dom, redDom);
  const fall = (t: number) => 1.12 * (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t) * 0.35 + 0.65 * t * t);
  const c3 = (f: number) => {
    floor.visible = true; key.intensity = 2.4; const top = smooth(seg(f, 498, 560)); fog(mix(16, 90, top), mix(70, 260, top));
    DM.forEach((d, i) => { const tf = TM.tip + d.d / FSP, t = f - tf, a = fall(t / 7); m4.compose(V(d.x, 0, d.z), q4.setFromEuler(e4.set(0, d.h, 0)), V(1, 1, 1)); mB.makeTranslation(0, 0, 0.0425).multiply(new THREE.Matrix4().makeRotationX(a)).multiply(new THREE.Matrix4().makeTranslation(0, 0.27, -0.0425)); dom.setMatrixAt(i, m4.multiply(mB)); dom.setColorAt(i, cT.copy(cW).lerp(cR, t > 0 ? Math.exp(-t / 10) : 0)); });
    dom.instanceMatrix.needsUpdate = true; dom.instanceColor!.needsUpdate = true;
    const lean = 0.05 * Math.sin(seg(f, 424, 432) * Math.PI) * -1 + fall((f - 431) / 8) * 1.02; redDom.position.set(0, 0, 0.62); redDom.rotation.set(0, 0, 0); redDom.matrix.identity();
    redDom.matrixAutoUpdate = false; redDom.matrix.makeTranslation(0, 0, 0.62).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.06)).multiply(new THREE.Matrix4().makeRotationX(lean)).multiply(new THREE.Matrix4().makeTranslation(0, 0.4, -0.06));
    const zf = -Math.min(14.4, Math.max(0, f - TM.tip) * FSP); lamp.position.set(0, 0.9, zf); lamp.intensity = 26 * (1 - top);
    const b = smooth(seg(f, 440, 462)), tr = Math.max(0, f - 446), out = inExpo(seg(f, 622, 630));
    const p = V(2.9, 0.75, 2.9).lerp(V(2.3 + 0.02 * tr, 1.05 + 0.018 * tr, zf + 3.4), b).lerp(V(0, 66, -5), top), t = V(0, 0.36, 0.25).lerp(V(0, 0.25, zf - 1.6), b).lerp(V(0, 0, -17.5), top); p.y -= 40 * out;
    look(p, t, 34); sun(V(0, 0, mix(zf, -17, top)), mix(14, 40, top));
    return [p.distanceTo(t), mix(mix(2.6, 1.4, b), 0.1, top)];
  };

  // ── 4 · the keystone ─────────────────────────────────────────────────────────────────────────────────────────
  const RI = 3.4, RO = 4.7, NV = 11, DA = Math.PI / NV, SPR = 4, XP = (RI + RO) / 2, stoneM = glaze("#C4CBDA", { roughness: 0.6 });
  const vs = new THREE.Shape(), h2 = DA / 2 - 0.008; vs.moveTo(RI * Math.cos(-h2), RI * Math.sin(-h2)); vs.absarc(0, 0, RI, -h2, h2, false); vs.lineTo(RO * Math.cos(h2), RO * Math.sin(h2)); vs.absarc(0, 0, RO, h2, -h2, true); vs.closePath();
  const vGeo = new THREE.ExtrudeGeometry(vs, { depth: 2.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -1.1);
  const halves = [-1, 1].map((sd) => { const g = new THREE.Group(); g.position.set(sd * XP, SPR, 0); for (let k = 0; k < 5; k++) { const a = sd < 0 ? Math.PI - (k + 0.5) * DA : (k + 0.5) * DA, m = new THREE.Mesh(vGeo, stoneM); m.rotation.z = a; m.position.set(-sd * XP, 0, 0); g.add(m); } return sh(g); });
  const keyst = sh(new THREE.Mesh(vGeo, redM())); keyst.rotation.z = Math.PI / 2;
  const piers = [-1, 1].map((sd) => sh(new THREE.Mesh(new THREE.BoxGeometry(1.5, SPR, 2.3).translate(sd * XP, SPR / 2, 0), stoneM)));
  const LOADS = [[9.2, 1.3, 2.6], [6.4, 1.6, 2.4], [3.8, 1.4, 2.2]], loads = LOADS.map(([w, h, d]) => sh(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glaze("#B4BCCD", { roughness: 0.62 }))));
  const crumbs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), stoneM, 60); crumbs.frustumCulled = false; crumbs.castShadow = true;
  G[3].add(...halves, keyst, ...piers, ...loads, crumbs);
  const c4 = (f: number) => {
    fog(40, 160); floor.visible = true; key.intensity = 1.9; const g = f >= TM.key && f < TM.key + 2 ? TM.key : f;
    const sag = g < TM.key ? 0.1 * smooth(seg(g, 632, 676)) * (1 - smooth(seg(g, TM.key - 6, TM.key))) + 0.004 * Math.sin(g * 2.1) * seg(g, 636, 670) : 0.012 * ring(g, TM.key, 6, 5);
    const press = TM.loads.reduce((s, at) => s + (g >= at ? 0.03 + 0.05 * Math.exp(-(g - at) / 5) * Math.cos((g - at) * 0.9) : 0), 0);
    halves[0].rotation.z = -sag; halves[1].rotation.z = sag; halves.forEach((h) => (h.position.y = SPR - press * 0.5));
    keyst.position.set(0, SPR - press + (g < TM.key ? 17 * (1 - inCubic(seg(g, TM.key - 22, TM.key))) : 0), 0);
    (keyst.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + (g >= TM.key ? 1.3 * Math.exp(-(g - TM.key) / 8) : 0) + TM.loads.reduce((s, at) => s + (g >= at ? 0.35 + 0.8 * Math.exp(-(g - at) / 7) : 0), 0);
    let top = SPR + RO - press; loads.forEach((m, k) => { const at = TM.loads[k], hgt = LOADS[k][1], drop = g < at ? 26 * (1 - inCubic(seg(g, at - 15, at))) : 0.05 * Math.exp(-(g - at) / 4) * Math.abs(Math.cos((g - at) * 0.8)); m.visible = g >= at - 15; m.position.set(0, top + hgt / 2 + drop, 0); top += hgt; });
    for (let i = 0; i < 60; i++) { const t0 = 636 + 44 * rnd(i, 1), t = g - t0, sd = i % 2 ? 1 : -1, a = (0.25 + 0.5 * rnd(i, 2)) * Math.PI * 0.5, x0 = sd * (XP - RI * Math.cos(a) * 0.98 - 0.3), y0 = SPR + RI * Math.sin(a); crumbs.setMatrixAt(i, m4.compose(V(x0 + (rnd(i, 3) - 0.5) * 0.3, t > 0 && g < TM.key + 40 ? Math.max(0.05, y0 - 0.012 * t * t) : -5, (rnd(i, 4) - 0.5) * 2), q4.setFromEuler(e4.set(t * 0.2, i, t * 0.13)), V(1, 1, 1).multiplyScalar(0.6 + rnd(i, 5)))); }
    crumbs.instanceMatrix.needsUpdate = true;
    lamp.position.set(0, SPR + RI - 0.6, 1.6); lamp.intensity = g >= TM.key - 2 ? 40 + 160 * Math.exp(-(g - TM.key) / 6) + 25 * TM.loads.filter((at) => g >= at).length : 0;
    const o = smooth(seg(f, TM.key + 6, 800)), into = inExpo(seg(f, 802, 810)), az = mix(-0.42, 0.16, o), D = mix(mix(13.6, 27.5, o), 9, into), ty = mix(mix(6.3, 8.2, o), SPR + 4.05, into);
    const t = V(0, ty, 0), p = V(Math.sin(az) * D, mix(1.7, 7.4, o), Math.cos(az) * D);
    look(p, t, 34); sun(V(0, 7, 0), 20, V(-0.72, 0.52, 0.46).normalize());
    return [D, mix(0.9, 0.35, o)];
  };

  // ── the conclusion: one arrow ────────────────────────────────────────────────────────────────────────────────
  const AR: { x: number; z: number; row: number; sx: number; sz: number; a0: number; w: number; j: number }[] = [];
  { const add = (x: number, z: number, row: number) => { const i = AR.length; AR.push({ x, z, row, sx: (rnd(i, 41) - 0.5) * 74, sz: -26 + rnd(i, 42) * 96, a0: rnd(i, 43) * 6.283, w: (rnd(i, 44) - 0.5) * 0.12, j: rnd(i, 45) }); };
    for (let r = 1; r <= 38; r++) for (let k = 0; k <= r; k++) add((k - r / 2) * 0.5, r * 0.5, r); for (let r = 39; r <= 112; r++) for (let k = 0; k < 11; k++) add((k - 5) * 0.5, r * 0.5, r); }
  const flock = new THREE.InstancedMesh(dart, glaze("#D3DAE8", { flatShading: true }), AR.length); flock.frustumCulled = false; flock.castShadow = flock.receiveShadow = true;
  const tipN = sh(new THREE.Mesh(dart.clone().scale(2.6, 2.6, 2.6), Object.assign(redM(), { flatShading: true }))); tipN.position.set(0, 0.32, -0.75); tipN.rotation.y = Math.PI; G[4].add(flock, tipN);
  const c5 = (f: number) => {
    fog(70, 240); floor.visible = true; key.intensity = 2.6;
    AR.forEach((n, i) => { const ta = 884 + n.row * 0.42 + 9 * n.j, e = inOut(seg(f, ta - 26, ta)), es = smooth(seg(f, ta - 14, ta)), t = f - ta, tp = f - (TM.lock + 2 + n.row * 0.12), arc = Math.sin(Math.PI * e) * 2.2 * (n.j - 0.5);
      const a = Math.PI + wrap(n.a0 + n.w * f - Math.PI) * (1 - es) + (t > 0 ? 0.5 * (n.j - 0.5) * Math.exp(-t / 4) * Math.cos(0.7 * t) : 0), hop = (t > 0 ? 0.13 * Math.exp(-t / 3.5) * Math.abs(Math.sin(0.55 * t)) : 0) + (tp > 0 ? 0.12 * Math.exp(-tp / 3) * Math.abs(Math.sin(0.6 * tp)) : 0);
      flock.setMatrixAt(i, m4.compose(V(mix(n.sx, n.x, e) + arc, 0.1 + hop, mix(n.sz, n.z, e)), q4.setFromEuler(e4.set(0, a, 0)), V(1, 1, 1))); });
    flock.instanceMatrix.needsUpdate = true;
    const lk = Math.max(0, Math.min(f, 962) - TM.lock); lamp.position.set(0, 1.4, -0.4); lamp.intensity = 22 + (f >= TM.lock ? 70 * Math.exp(-lk / 6) : 0);
    (tipN.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.6 + (f >= TM.lock ? 1.2 * Math.exp(-lk / 7) : 0);
    const k = inOut(seg(f, CH.close, 952)), az = mix(0.34, 0, k), D = mix(46, 74, k), t = V(0, 0, mix(6, 1.3, k)), p = V(Math.sin(az) * 7, D, t.z + Math.cos(az) * 7);
    look(p, t, 32); sun(V(0, 0, 10), 48);
    return [D, 0.1];
  };

  const STARTS = [CH.needles, CH.flow, CH.chain, CH.arch, CH.close], fn = [c1, c2, c3, c4, c5];
  return (f: number) => {
    let i = 4; while (i > 0 && f < STARTS[i]) i--;
    G.forEach((g, k) => (g.visible = k === i));
    const [focus, aper] = fn[i](i < 4 ? Math.min(f, CH.end - 1) : f); post.uniforms.focus.value = focus; post.uniforms.aper.value = aper;
    R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); R.render(pScene, pCam);
  };
};

export const FilmFlow: React.FC<{ f: number }> = ({ f }) => {
  const ref = useRef<HTMLCanvasElement>(null), world = useRef<((f: number) => void) | null>(null);
  useLayoutEffect(() => { if (!world.current) world.current = build(ref.current!); world.current(f); }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />;
};
