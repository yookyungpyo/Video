import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { H, INK, IVORY, RED, T, W } from "../config";
import { inExpo } from "../components/kit";
import { clamp, inCubic, inOut, mix, outCubic, outExpo, ring, rnd, seg, smooth } from "../motion";
import { Figure, People, V, aim, beam, col, glow, lit, ribbon, shade, show } from "./world";

/** The film as a lit, three-dimensional world. Same nine scenes and the same clock as the 2D edition, but nothing is
 *  a flat drawing: the leader is a jointed figure, the crowds are bodies that cast shadows, the bridge and the slab
 *  have mass, the air has haze, the lens has a focal plane, and the camera orbits, cranes, flies and falls.
 *  Everything is a function of the frame number. Units are metres. */
const TONES = ["#2C2B28", "#363430", "#403E39", "#25241F"].map(col), yawOf = (hx: number, hz: number) => Math.atan2(-hx, -hz);
const STONE = "#E2D9C9", hsh = (x: number, y: number, z: number) => { const v = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return v - Math.floor(v); };

const POST = /* glsl */ `
#include <packing>
uniform sampler2D tColor, tDepth; uniform float focus, aper, near, far, maxR, vig; uniform vec2 px; varying vec2 vUv;
float vz(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
float coc(float z) { return clamp(abs(1.0 / focus - 1.0 / z) * aper, 0.0, 1.0); }
void main() {
  float zc = vz(vUv), cc = coc(zc), wsum = 1.0; vec3 acc = texture2D(tColor, vUv).rgb;
  if (aper > 0.0) for (int i = 1; i <= 30; i++) {      // a disc of taps; a nearer sample spreads by its own blur, a farther one only as far as ours
    float fi = float(i), r = sqrt(fi / 30.0) * maxR, a = fi * 2.39996323; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px;
    float zs = vz(uv), cs = coc(zs), w = smoothstep(r - 2.0, r + 2.0, (zs < zc ? cs : min(cs, cc)) * maxR);
    acc += texture2D(tColor, uv).rgb * w; wsum += w;
  }
  vec2 d = vUv - 0.5; gl_FragColor = vec4(acc / wsum * (1.0 - vig * dot(d, d)), 1.0);
  #include <colorspace_fragment>
}`;

const build = (canvas: HTMLCanvasElement) => {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 3000);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, depthTexture: new THREE.DepthTexture(W, H) }); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const post = new THREE.ShaderMaterial({ uniforms: { tColor: { value: rt.texture }, tDepth: { value: rt.depthTexture }, focus: { value: 10 }, aper: { value: 0 }, near: { value: 0.1 }, far: { value: 3000 }, maxR: { value: 26 }, vig: { value: 0.32 }, px: { value: new THREE.Vector2(1 / W, 1 / H) } }, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: POST, depthTest: false, depthWrite: false });
  const pScene = new THREE.Scene(), pCam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post); quad.frustumCulled = false; pScene.add(quad);

  // light: a low warm sun with real shadows, the sky's fill, a cool edge light from behind
  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9d0c2, 1.7), key = new THREE.DirectionalLight(0xfff5e8, 3), rim = new THREE.DirectionalLight(0xe6edff, 0.8);
  key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.bias = -0.0003; scene.add(hemi, key, key.target, rim, rim.target);
  const SUN = V(-0.52, 0.5, 0.69).normalize();
  const sun = (t: THREE.Vector3, size: number, dir = SUN) => {
    key.position.copy(t).addScaledVector(dir, size * 2.5 + 30); key.target.position.copy(t); key.target.updateMatrixWorld();
    const c = key.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.5; c.far = size * 5 + 90; c.updateProjectionMatrix(); key.shadow.normalBias = size / 1300;
    rim.position.copy(t).add(V(-dir.x * 30, 16, -dir.z * 30)); rim.target.position.copy(t); rim.target.updateMatrixWorld();
  };
  const env = (bg: string, near: number, far: number, h = 1.7, k = 3, r = 0.8, sky = 0xffffff) => { scene.background = col(bg); scene.fog = new THREE.Fog(bg, near, far); hemi.intensity = h; hemi.color.set(sky); key.intensity = k; rim.intensity = r; };
  const ground = shade(new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), lit(IVORY, 1)), false, true); scene.add(ground);
  const G = Array.from({ length: 8 }, () => { const g = new THREE.Group(); scene.add(g); return g; });
  const look = (p: THREE.Vector3, t: THREE.Vector3, fov = 30) => { cam.position.copy(p); cam.fov = fov; cam.up.set(0, 1, 0); cam.lookAt(t); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };

  // ── 01 · the thought ─────────────────────────────────────────────────────────────────────────────────────────
  const L1 = new Figure(); L1.pose({ head: [0.14, 0.08] }); G[0].add(L1.root);
  const HEAD = V(0, 1.76, 0), FAR1 = V(6, 1.8, -10), SUN1 = V(0.62, 0.55, -0.56).normalize();
  const c1 = new THREE.CatmullRomCurve3([V(0.082, 1.79, -0.03), V(0.26, 1.83, -0.14), V(0.46, 1.93, -0.1), V(0.5, 2.04, 0.1), V(0.36, 2.06, 0.24), V(0.27, 1.96, 0.1), V(0.5, 1.9, -0.4), V(1.4, 1.86, -1.8), V(2.8, 1.83, -4.2), FAR1]);
  const thought = new THREE.Mesh(new THREE.TubeGeometry(c1, 480, 0.0045, 6), glow()); thought.frustumCulled = false; G[0].add(thought);
  const s1 = (f: number) => {
    env(IVORY, 6, 40); const out = outExpo(seg(f, 10, 40)), whip = inExpo(seg(f, 52, 60)), az = mix(2.05, 2.5, out) + 0.12 * seg(f, 40, 60), D = mix(1.25, 2.9, out);
    look(V(Math.sin(az) * D, 1.8 + 0.12 * out, -Math.cos(az) * D), V(0.02, 1.8, 0).lerp(V(0.12, 2.02, 0), out).lerp(FAR1, whip * 0.9), 28); sun(HEAD, 2.2, SUN1);
    const len = f < 42 ? 0.115 * outCubic(seg(f, 26, 41)) : f < 50 ? mix(0.115, 0.04, smooth(seg(f, 42, 50))) : mix(0.04, 1, inExpo(seg(f, 50, 56)));
    thought.geometry.setDrawRange(0, Math.floor(480 * len) * 36); thought.visible = f >= 26;
    return [D, 0.9 * (1 - whip)];
  };

  // ── 02 · the ripple ──────────────────────────────────────────────────────────────────────────────────────────
  const F2 = [66, 90, 120], RM = 19, L2 = new Figure(), ppl2 = new People(140); G[1].add(L2.root, ppl2.group);
  const P2 = Array.from({ length: 130 }, (_, i) => { const dz = 2.5 + 20 * Math.pow(rnd(i, 1), 0.85), x = (rnd(i, 2) - 0.5) * (7 + 0.62 * dz) - 0.8, z = -dz, r = Math.hypot(x, z); return { x, z, r, hide: false, y0: rnd(i, 3) * 6.28, v: 0.88 + 0.26 * rnd(i, 4), c: TONES[i % 4], hits: F2.map((s) => s + 46 * (1 - Math.cbrt(Math.max(0, 1 - r / RM)))) }; }).filter((p) => !(p.z > 1 && Math.abs(p.x) < 3.4) && !(p.z < 0 && p.z > -11 && Math.abs(p.x) < 1.7));
  const rings = F2.map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.976, 1, 240).rotateX(-Math.PI / 2), glow()); (m.material as THREE.MeshBasicMaterial).transparent = true; m.position.y = 0.035; G[1].add(m); return m; });
  const s2 = (f: number) => {
    env(IVORY, 18, 74);
    const z = mix(1.3, 1.05, outCubic(seg(f, 66, 88))) * mix(1, 0.8, outCubic(seg(f, 90, 116))) * mix(1, 0.74, outCubic(seg(f, 120, 142))), p = clamp((1.3 - z) / 0.68), crash = inExpo(seg(f, 142, 150));
    const a = mix(0.08, 0.42, p) + 0.06 * seg(f, 60, 150), back = mix(3.7, 19, p), r3 = RM * outCubic(seg(f, F2[2], F2[2] + 46)), pos = V(Math.sin(a) * back, mix(1.62, 7.6, p), Math.cos(a) * back);
    look(pos, V(mix(0.25, -0.6, p), mix(1.42, 0.6, p), mix(-3, -4.2, p)).lerp(V(-0.94 * r3, 0, -0.34 * r3), crash), mix(32, 3, crash)); sun(V(0, 0, -5), 34);
    rings.forEach((m, i) => { const r = RM * outCubic(seg(f, F2[i], F2[i] + 46)); m.visible = f >= F2[i] && r > 0.05; m.scale.set(r, 1, r); (m.material as THREE.MeshBasicMaterial).opacity = i < 2 ? 1 - (r / RM) ** 2 : 1; });   // a ripple thins out as it spreads; the third is the one the camera dives into
    ppl2.begin();
    for (const q of P2) { if (q.hide) continue; const n = q.hits.filter((h) => f >= h).length, last = n ? q.hits[n - 1] : -99, t1 = smooth(clamp((f - q.hits[0]) / 9)), t3 = smooth(clamp((f - q.hits[2]) / 9)), hop = f > last ? 0.16 * Math.exp(-(f - last) / 3) * Math.abs(Math.sin((f - last) * 0.9)) : 0; ppl2.add(q.x, q.z, 1.75 * q.v, mix(mix(q.y0, yawOf(-q.x, -q.z), t1), 0, t3), 0, 0, q.c, hop); }
    ppl2.end();
    return [pos.distanceTo(V(0, 1.2, 0)), mix(0.7, 0.05, p)];
  };
  // nobody stands behind the caption (x 0–760, y 340–660 on screen): whoever would is left out
  for (let f = 64; f <= 141; f += 7) { s2(f); for (const q of P2) { const a = V(q.x, 1.85 * q.v, q.z).project(cam), b = V(q.x, 0, q.z).project(cam); if ((a.x + 1) * 540 < 780 && (1 - b.y) * 960 > 330 && (1 - a.y) * 960 < 670) q.hide = true; } }

  // ── 03 · the decision ────────────────────────────────────────────────────────────────────────────────────────
  const L3 = new Figure(), far3 = new People(200), fire = beam(0.011), match = beam(0.03); G[2].add(L3.root, far3.group, fire, match);
  far3.begin(); for (let i = 0; i < 190; i++) far3.add((rnd(i, 1) - 0.5) * 110 - 30, -20 - 85 * rnd(i, 2), 1.75 * (0.88 + 0.24 * rnd(i, 3)), rnd(i, 4) * 6.28, rnd(i, 5) * 6, 0.7, TONES[i % 4]); far3.end();
  const arm3 = (g: number) => { const up = outExpo(seg(g, 157, 174)), back = smooth(seg(g, 174, 181)), go = inExpo(seg(g, 183, 186)), rec = g > T.decide ? 0.05 * ring(g, T.decide + 1, 7, 5) : 0; L3.pose({ armR: [mix(0.1, 1.58, up) - 0.1 * back * (1 - go) + 0.17 * go - rec, 0.17, mix(mix(0.5, 0.45, up), 1.3, back) * (1 - go) + 0.03], point: true, head: [-0.04, -0.14], lean: 0.03 * go, twist: -0.1 * up }); };
  arm3(190); const DIR3 = L3.tip.sub(L3.elbow).normalize();
  const s3 = (f: number) => {
    env(IVORY, 26, 120); const g = f >= T.decide && f < T.decide + 2 ? T.decide : f; arm3(g);
    const tip = L3.tip, fly = 0.45 * outCubic(seg(f, 189, 204)) + 60 * inExpo(seg(f, 203, 211));
    look(V(2.0, 1.78, 2.3).addScaledVector(DIR3, fly), V(0.19, 1.86, -0.34).addScaledVector(DIR3, fly), 34); sun(V(0, 1.2, -0.4), 4);
    aim(fire, tip, tip.clone().addScaledVector(DIR3, 170), 0, g >= T.decide ? outExpo(seg(g, T.decide, T.decide + 5)) : 0);
    aim(match, V(-9.4, 0.9, -2.2), V(3.6, 3.3, -11.6), inExpo(seg(f, 150, 157)), f < 158 ? 1 : 0);
    return [mix(3.15, 48, smooth(seg(f, 190, 203))), 2.6];
  };

  // ── 04 · the movement ────────────────────────────────────────────────────────────────────────────────────────
  const DF = V(0.42, 0, -0.9075), NN = V(0.9075, 0, 0.42), P0 = V(-16, 0, 22), LEN = 125, front = (f: number) => LEN * inOut(seg(f, 222, 266)), FR = Array.from({ length: 50 }, (_, i) => front(220 + i));
  const path4 = (s: number) => P0.clone().addScaledVector(DF, s).addScaledVector(NN, 4 * Math.sin(s / 22)).setY(0.04), line4 = ribbon(Array.from({ length: 126 }, (_, i) => path4(i)), 0.15, glow()), lamp4 = new THREE.PointLight(RED, 0, 16, 1.6);
  const P4 = Array.from({ length: 460 }, (_, i) => {
    const x = -38 + 76 * rnd(i, 1), z = -95 + 123 * rnd(i, 2), rel = V(x, 0, z).sub(P0), s = rel.dot(DF), l = rel.dot(NN) - 4 * Math.sin(s / 22), k = FR.findIndex((v) => v >= s), at = 220 + (k < 0 ? 52 : k) + Math.abs(l) / 0.95 + 7 * rnd(i, 3);
    const c = (4 / 22) * Math.cos(s / 22), aF = Math.atan2(DF.z + NN.z * c, DF.x + NN.x * c) + (rnd(i, 4) - 0.5) * 0.2;
    return { x, z, at, aF, a0: aF + 1 + 4.2 * rnd(i, 5), v0: 0.03 + 0.04 * rnd(i, 6), v1: 0.13 + 0.06 * rnd(i, 7), h: 1.75 * (0.88 + 0.24 * rnd(i, 8)), ph: 6.28 * rnd(i, 9), c: TONES[i % 4] };
  });
  const ppl4 = new People(470); G[3].add(line4, lamp4, ppl4.group);
  const s4 = (f: number) => {
    env(IVORY, 18, 64);
    const t = f - 210, rise = inOut(seg(f, 258, 290)), run = t < 20 ? 0 : t < 50 ? (0.15 * (t - 20) * (t - 20)) / 60 : 0.15 * (15 + t - 50), C = V(0, 0, 6).addScaledVector(DF, run), enter = 1 - outExpo(seg(f, 209, 219));
    const pos = C.clone().addScaledVector(DF, -mix(7, 25, rise) - 14 * enter).addScaledVector(NN, mix(2.4, -13, rise)).setY(mix(1.62, 11.5, rise));
    look(pos, C.clone().addScaledVector(DF, mix(8, 14, rise)).addScaledVector(NN, -7 * rise).setY(mix(1.3, 0, rise)), 34); sun(C.clone().addScaledVector(DF, 12), 50);
    const fr = front(f); show(line4, fr / LEN); lamp4.position.copy(path4(fr)).setY(0.9); lamp4.intensity = f > 222 && f < 270 ? 90 : 0;
    ppl4.begin();
    for (const p of P4) { const a = Math.min(t, p.at - 210), b = Math.max(0, f - p.at), turn = smooth(b / 12), ang = mix(p.a0, p.aF, turn), x = p.x + Math.cos(p.a0) * p.v0 * a + Math.cos(p.aF) * p.v1 * b, z = p.z + Math.sin(p.a0) * p.v0 * a + Math.sin(p.aF) * p.v1 * b; if (Math.hypot(x - pos.x, z - pos.z) < 1 && pos.y < 2.5) continue; ppl4.add(x, z, p.h, yawOf(Math.cos(ang), Math.sin(ang)), p.ph + (p.v0 * a + p.v1 * b) / 0.36, 0.55 + 0.45 * turn, p.c); }
    ppl4.end();
    return [mix(6.5, 34, rise), mix(1.5, 0.1, rise)];
  };

  // ── 05 · the choice ──────────────────────────────────────────────────────────────────────────────────────────
  const roadM = lit(IVORY, 1, { side: THREE.DoubleSide }), wallM = lit("#CFC5B4", 1, { side: THREE.DoubleSide });
  const road = (pts: THREE.Vector3[], w = 5.4, th = 1.6) => shade(new THREE.Group().add(ribbon(pts, w, roadM), ribbon(pts.map((p) => p.clone().add(V(-w / 2, -th / 2, 0))), th, wallM, V(1, 0, 0)), ribbon(pts.map((p) => p.clone().add(V(w / 2, -th / 2, 0))), th, wallM, V(1, 0, 0))), false, true);
  const branch = (sd: number, y = 0) => Array.from({ length: 61 }, (_, i) => V(sd * 44 * (i / 60) ** 2, y, -150 * (i / 60)));
  const L5 = new Figure(), redL = ribbon([V(0, 0.05, 4), ...branch(-1, 0.05)], 0.1, glow()), redR = ribbon([V(0, 0.05, 4), ...branch(1, 0.05)], 0.1, glow()), redR2 = ribbon([V(0, 0.06, 4), ...branch(1, 0.06)], 0.3, glow());
  G[4].add(road([V(0, 0, 70), V(0, 0, 35), V(0, 0, 0)]), road(branch(-1)), road(branch(1)), redL, redR, redR2, L5.root);
  const s5 = (f: number) => {
    env(INK, 34, 190, 1.25, 3.2, 1.2);
    const g = f >= 341 && f < 346 ? 341 : f, a = outCubic(seg(g, 312, 328)), b = outCubic(seg(g, 318, 336)), pick = smooth(seg(g, 334, 341)), st = smooth(seg(f, 345, T.step)), land = f >= T.step ? 1 : 0, go = inExpo(seg(f, 354, 362)), wk = 1 - smooth(seg(g, 300, 318));
    show(redL, a * (1 - pick) * 0.8); show(redR, b * 0.66); show(redR2, pick > 0 ? mix(b * 0.66, 1, pick * (land ? 1 : 0.4)) : 0);
    L5.root.position.set(0, 0, 4 + 1.5 * wk - 0.32 * st); const dip = land ? 0.05 * Math.exp(-(f - T.step) / 3) : 0;
    if (wk > 0.02) L5.walk(Math.PI * (1.5 * (1 - wk)) / 0.6 + 0.6, 0.3 * Math.min(1, wk * 3)); else L5.pose({ hip: 0.955 - 0.03 * Math.sin(Math.PI * st) - dip, footR: [0.42 * Math.sin(Math.PI * st) * (1 - st) + 0.16 * st, 0.12 * Math.sin(Math.PI * st)], footL: [-0.16 * st, 0], armL: [0.12 * st, 0.07, 0.15], armR: [-0.12 * st, 0.07, 0.15], head: [0.04, 0.1 * pick] });
    const th = go * 0.5, sw = smooth(seg(g, 300, 341)), pos = V(mix(mix(-0.5, 0.5, sw), 44 * th * th, go), mix(2.7, 1.6, go), mix(mix(16.4, 15, sw), -150 * th + 3, go));
    look(pos, V(44 * (th + 0.12) ** 2 * go, mix(1.3, 0.6, go), mix(-4.5, -15 - 150 * th, go)), 32); sun(V(0, 0, -6), 34);
    return [pos.distanceTo(L5.root.position), 0.55];
  };

  // ── 06 · the scale ───────────────────────────────────────────────────────────────────────────────────────────
  const X6 = (s: number) => 8 * Math.sin(s / 26 + 0.706), HW6 = (d: number) => 0.7 + 9.4 * smooth(clamp(d / 17));
  const band = (n: number, a: number, b: number, salt: number) => Array.from({ length: n }, (_, i) => ({ d: a + (b - a) * Math.pow(rnd(i, salt), 0.8), o: rnd(i, salt + 1) + rnd(i, salt + 2) - 1, v: 0.86 + 0.28 * rnd(i, salt + 3), ph: 6.28 * rnd(i, salt + 4), w: rnd(i, salt + 5) * 6.28, c: TONES[i % 4] }));
  const P6 = [...band(36, 2.7, 6.4, 11), ...band(340, 6.4, 19, 21), ...band(2700, 19, 98, 31)], ppl6 = new People(3100), L6 = new Figure(), ahead = ribbon(Array.from({ length: 150 }, (_, i) => V(X6(i), 0.04, -i)), 0.12, glow());
  G[5].add(ahead, ppl6.group, L6.root);
  const s6 = (f: number) => {
    const e1 = outExpo(seg(f, 378, 394)), e2 = outExpo(seg(f, 396, 412)), e3 = outExpo(seg(f, 414, 434)), sL = 0.06 * (f - 360), m3 = (a: number, b: number, c: number, d: number) => mix(mix(mix(a, b, e1), c, e2), d, e3), drift = 0.1 * seg(f, 360, 450);
    env(IVORY, m3(20, 24, 40, 60), m3(90, 100, 150, 230));
    const Lp = V(X6(sL), 0, -sL); L6.root.position.copy(Lp); L6.root.rotation.y = yawOf((X6(sL + 0.4) - X6(sL - 0.4)) / 0.8, -1); L6.walk((Math.PI * sL) / 0.6);
    const phi = m3(0.14, 1.1, 2.2, 2.95) + drift, D = m3(4.2, 7.5, 22, 38), hgt = m3(1.6, 2.8, 8.5, 14.5), pos = Lp.clone().add(V(-Math.sin(phi) * D, hgt, Math.cos(phi) * D));
    look(pos, Lp.clone().add(V(m3(0, 0, 1.5, 3.2), m3(1.3, 1.1, 0.6, 0), m3(0, 0.5, 4, 17))), 34); sun(Lp.clone().add(V(0, 0, mix(0, 30, e3))), m3(9, 14, 30, 72));
    show(ahead, sL / 149, (sL + 30 * outCubic(seg(f, 362, 380))) / 149);
    ppl6.begin();
    for (const p of P6) { const d = p.d + 0.16 * Math.sin(f * 0.05 + p.w), s = sL - d, x = X6(s) + p.o * HW6(d) + 0.12 * Math.sin(f * 0.04 + p.w * 1.7); if (Math.hypot(x - pos.x, -s - pos.z) < 2.2 && hgt < 4) continue; ppl6.add(x, -s, 1.75 * p.v, yawOf((X6(s + 0.4) - X6(s - 0.4)) / 0.8, -1), p.ph + f * 0.42 * p.v, 1, p.c); }
    ppl6.end();
    return [pos.distanceTo(Lp.clone().setY(1.2)), m3(1.5, 0.9, 0.45, 0.2)];
  };

  // ── 07 · the possibility / 08 · the consequence ──────────────────────────────────────────────────────────────
  const HB = 22, UB = 77, SPAN = 16, cx = (u: number) => 0.0009 * u * u, deckPts = (a: number, b: number, y: number, dx = 0) => Array.from({ length: Math.ceil((b - a) / 4) + 1 }, (_, i) => { const u = Math.min(b, a + i * 4); return V(cx(u) + dx, y, -u); });
  const near = new THREE.Group(), far = new THREE.Group(), light = new THREE.Group(), dark = new THREE.Group(), stone = lit(STONE, 0.95), YC = HB - 3.4 - 5.6; G[6].add(near, far, light, dark);
  const arch = new THREE.Shape(); arch.moveTo(0, 0); arch.lineTo(2.4, 0); arch.lineTo(2.4, YC); arch.absarc(8, YC, 5.6, Math.PI, 0, true); arch.lineTo(13.6, 0); arch.lineTo(SPAN + 0.2, 0); arch.lineTo(SPAN + 0.2, HB); arch.lineTo(0, HB); arch.closePath();
  const span = new THREE.ExtrudeGeometry(arch, { depth: 9, bevelEnabled: false, curveSegments: 22 }).translate(0, 0, -4.5).rotateY(Math.PI / 2);
  for (const [g, us, a, b] of [[near, Array.from({ length: 9 }, (_, k) => UB - SPAN * (k + 1)), UB - SPAN * 9, UB], [far, Array.from({ length: 17 }, (_, k) => UB + SPAN * k), UB, UB + SPAN * 17]] as const) {
    const m = new THREE.InstancedMesh(span, stone, us.length); us.forEach((u, i) => m.setMatrixAt(i, new THREE.Matrix4().compose(V(cx(u), 0, -u), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -Math.atan(0.0018 * (u + 8)), 0)), V(1, 1, 1)))); m.frustumCulled = false; g.add(shade(m));
    for (const sd of [-1, 1]) g.add(shade(ribbon(deckPts(a, b, HB + 0.5, sd * 4.4), 1, lit(STONE, 0.95, { side: THREE.DoubleSide }), V(1, 0, 0))));
  }
  const red7a = ribbon(deckPts(-40, UB, HB + 0.04, 0.7), 0.16, glow()), red7b = ribbon(deckPts(UB, 340, HB + 0.04, 0.7), 0.16, glow()), disc = new THREE.Mesh(new THREE.CircleGeometry(150, 72), new THREE.MeshBasicMaterial({ color: "#FFFBF2", fog: false })); disc.position.set(cx(340) + 10, 80, -720);
  const city = new THREE.Group(), cityM = lit("#F3ECE0", 1); Array.from({ length: 42 }, (_, i) => { const x = (rnd(i, 7) - 0.5) * 100, z = (rnd(i, 8) - 0.5) * 50, h = 8 + 46 * Math.exp(-(x * x) / 900) * (0.4 + 0.6 * rnd(i, 9)), w = 7 + 7 * rnd(i, 10); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w).translate(x, h / 2, z), cityM); m.castShadow = true; city.add(m); }); city.position.set(cx(350), 0, -366);
  light.add(disc, city, red7b); G[6].add(red7a);
  const ext = beam(0.07), frag = beam(0.07), E = V(cx(UB) + 0.7, HB + 0.06, -UB), TAN = V(2 * 0.0009 * UB, 0, -1).normalize(), lamp8 = new THREE.PointLight(RED, 0, 46, 1.7); dark.add(ext, frag, lamp8);
  const rubble = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lit(STONE, 0.95, { flatShading: true }), 40); rubble.frustumCulled = false; rubble.castShadow = true; dark.add(rubble);
  const P7 = Array.from({ length: 300 }, (_, i) => ({ u: -8 + 78 * Math.pow(rnd(i, 1), 1.15), o: (rnd(i, 2) - 0.5) * 7.2, v: 0.88 + 0.26 * rnd(i, 3), ph: 6.28 * rnd(i, 4), j: rnd(i, 5), c: TONES[i % 4] })), ppl7 = new People(300); G[6].add(ppl7.group);
  const s7 = (f: number) => {
    const isDark = f >= T.cut; far.visible = light.visible = ground.visible = !isDark; dark.visible = isDark;
    if (isDark) env("#0C0C0B", 60, 300, 0.16, 1.25, 0.9, 0x93a4c8); else env(IVORY, 140, 700, 1.7, 3, 0.8);
    const e = outExpo(seg(f, 450, 474)), uc = mix(-66, -46, e) + 10 * seg(f, 474, 510), p7 = V(cx(uc) - mix(17, 23, e), HB + mix(8, 12, e), -uc), t7 = V(cx(uc + 110) + 6, HB + mix(8, 12, e) + 4, -(uc + 110));
    const near8 = smooth(seg(f, 515, 584)), fall = inExpo(seg(f, 584, 598)), orbit = isDark ? 6 * near8 : 0;
    const pos = p7.clone().lerp(V(cx(58) - 15 + orbit, HB + 7.4, -50), isDark ? near8 : 0), tgt = t7.clone().lerp(V(cx(UB) + 1, HB - 1.5, -UB - 3), isDark ? near8 : 0);
    pos.y -= 95 * fall; pos.z -= 26 * fall; tgt.y -= 170 * fall; look(pos, tgt, 38); sun(V(cx(uc + 60), HB, -(uc + 60)), 76);
    city.scale.y = Math.max(0.001, outCubic(seg(f, 454, 488))); show(red7b, outCubic(seg(f, 458, 486)));
    ppl7.begin();
    for (const p of P7) { const at510 = p.u + 0.09 * 60 * p.v, stop = T.cut + 2 + (75.5 - at510) * 0.32 + 5 * p.j, u = f < stop ? p.u + 0.09 * (f - 450) * p.v : p.u + 0.09 * (stop - 450) * p.v + 0.36 * (1 - Math.exp(-(f - stop) / 4)); ppl7.add(cx(Math.min(u, UB - 0.6)) + p.o, -Math.min(u, UB - 0.6), 1.75 * p.v, 0, p.ph + Math.min(f, stop) * 0.55, f < stop ? 1 : Math.exp(-(f - stop) / 5), p.c, HB); }
    ppl7.end();
    if (isDark) {
      const len = 11 * outCubic(seg(f, 516, T.snap)), snapped = f >= T.snap, keep = snapped ? len * (0.5 - 0.22 * (1 - Math.exp(-(f - T.snap) / 4))) : len, tip = E.clone().addScaledVector(TAN, keep).setY(E.y + (snapped ? 0.5 * ring(f, T.snap, 8, 7) : 0));
      aim(ext, E, tip, 0, len > 0 ? 1 : 0); const t = f - T.snap, a = E.clone().addScaledVector(TAN, len * 0.62).setY(E.y - 0.05 * t * t), b = E.clone().addScaledVector(TAN, len).setY(E.y - 0.035 * t * t); aim(frag, a, b, 0, snapped && t < 14 ? 1 : 0);
      lamp8.position.copy(tip).setY(E.y + 0.8); lamp8.intensity = 420 * (snapped ? 0.35 + 0.65 * Math.exp(-(f - T.snap) / 3) * (0.6 + 0.4 * Math.cos((f - T.snap) * 2.4)) : 0.55 + 0.45 * seg(f, 516, T.snap));
      for (let i = 0; i < 40; i++) { const at = T.cut + (i < 14 ? 0 : 2 + Math.floor(66 * Math.pow(rnd(i, 11), 1.6))), tt = Math.max(0, f - at), s = i < 14 ? 0.5 + 1.1 * rnd(i, 13) : 0.18 + 0.4 * rnd(i, 13);
        rubble.setMatrixAt(i, new THREE.Matrix4().compose(V(cx(UB) + (rnd(i, 14) - 0.5) * 9 + (rnd(i, 12) - 0.5) * 0.06 * tt, HB - (i < 14 ? 0.3 + 1.6 * rnd(i, 15) : 0.2) - (i < 14 ? 0 : 0.03 * tt * tt), -UB - (i < 14 ? 0.1 + 0.7 * rnd(i, 16) : 0.3 + 0.03 * tt)), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(i, 17) * 3 + tt * 0.1 * (i < 14 ? 0 : 1), rnd(i, 18) * 3, rnd(i, 19))), V(s * 1.4, s, s))); }
      rubble.instanceMatrix.needsUpdate = true;
    }
    return [isDark ? mix(70, 30, near8) : 90, isDark ? 0.5 : 0.25];
  };

  // ── 09 · the weight ──────────────────────────────────────────────────────────────────────────────────────────
  const L9 = new Figure(); L9.root.rotation.y = -Math.PI / 2;   // he faces +x; the camera works from his right side
  const slabG = new THREE.CylinderGeometry(2.1, 1.5, 0.75, 13, 2); { const a = slabG.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), n = (k: number) => (hsh(Math.round(x * 50) + k, Math.round(y * 50), Math.round(z * 50)) - 0.5); a.setXYZ(i, x + 0.18 * n(1), y < 0.37 ? y + 0.16 * n(2) : y, z + 0.18 * n(3)); } slabG.scale(1, 1, 0.62); slabG.computeVertexNormals(); }
  const slab = shade(new THREE.Mesh(slabG, lit("#2E2C29", 0.9, { flatShading: true })));
  const N9 = 46, S9: { x: number; z: number }[] = []; for (let i = 0; S9.length < N9 && i < 4000; i++) { const x = (rnd(i, 1) * 2 - 1) * 1.9, z = (rnd(i, 2) * 2 - 1) * 1.12; if ((x / 1.9) ** 2 + (z / 1.12) ** 2 < 1 && S9.every((p) => Math.hypot(p.x - x, p.z - z) > 0.3)) S9.push({ x, z }); }
  const ORDER = S9.map((_, i) => i).sort((a, b) => rnd(a, 5) - rnd(b, 5)), arrive = (j: number) => (j < 5 ? 662 + j * 3.4 : j < 25 ? 681 + (j - 5) * 1.15 : 706 + (j - 25) * 0.55);
  const P9 = S9.map((p, i) => ({ ...p, h: 1.15 + 0.3 * rnd(i, 2), at: arrive(ORDER.indexOf(i)), yaw: rnd(i, 3) * 6.28, c: TONES[i % 4] })), LANDED = P9.map((p) => p.at + 5).sort((a, b) => a - b), ppl9 = new People(80);
  const back9 = Array.from({ length: 6 }, () => beam(0.028)), FROM = [V(-24, 1.4, 6), V(24, 2.6, 9), V(-26, 0.3, -5), V(22, 0.4, -9), V(15, 15, -7), V(-7, 0.2, 18)], SUN9 = V(-0.3, 0.8, 0.52).normalize();
  G[7].add(L9.root, slab, ppl9.group, ...back9);
  const s9 = (f: number) => {
    env(IVORY, 40, 230, 1.7, 1.8);
    const g = f >= T.land && f < T.land + 2 ? T.land : f, sag = smooth(LANDED.filter((a) => g >= a).length / P9.length), up = smooth(seg(g, 618, 634)), press = outCubic(seg(g, T.land + 2, T.land + 7)), w = press * (0.55 + 0.45 * sag);
    const bump = (g > T.land ? 0.05 * ring(g, T.land + 4, 10, 7) : 0) + 0.012 * ring(g, 664, 8, 6) + 0.016 * ring(g, 690, 8, 6) + 0.02 * ring(g, 716, 8, 6), trem = g > 650 ? (0.35 + sag) * (1 + 1.2 * seg(g, 795, 840)) * 0.018 : 0, lean = mix(0.02, 0.2 + 0.13 * sag, press);
    const arm = (k: number): [number, number, number] => [mix(0.06, 2.95, up) + lean * up + trem * Math.sin(g * 2.9 + k), 0.12, mix(0.15, 0.24 + 0.5 * sag, press) + trem * Math.cos(g * 3.7 + k)];
    L9.pose({ hip: mix(0.995, mix(0.9, 0.72, sag), press) - bump, lean, head: [mix(-0.55 * up, 0.38, press), 0], footL: [0.44 * w, 0], footR: [-0.5 * w, 0], armL: arm(0), armR: arm(2), skirt: [1, 1 + 0.5 * w] });
    const hands = L9.hand(0).add(L9.hand(1)).multiplyScalar(0.5), rest = hands.y + 0.41, fallY = g < T.land ? mix(48, 0.14, inCubic(seg(g, 612, T.land))) : mix(0.14, 0, press);
    slab.position.set(hands.x, rest + fallY, hands.z); slab.rotation.z = 0.02 * Math.sin(g * 0.11) * sag;
    ppl9.begin(); for (const p of P9) if (g >= p.at) ppl9.add(slab.position.x + p.x, slab.position.z + p.z, p.h, p.yaw, 0, 0, p.c, slab.position.y + 0.375 + 0.45 * (1 - inCubic(clamp((g - p.at) / 5)))); ppl9.end();
    const chest = L9.chest; back9.forEach((m, i) => { const h = outCubic(seg(g, 742 + i * 2, 765 + i * 2)), t = outCubic(seg(g, 751 + i * 2, 777 + i * 2)); aim(m, FROM[i], chest, t, g >= T.leader - 3 && h > t ? h : t); });
    L9.coat.emissive.set(RED); L9.coat.emissiveIntensity = g > T.leader - 4 ? 0.55 * Math.exp(-(((g - T.leader - 14) / 16) ** 2)) : 0;
    const crash = outExpo(seg(g, T.land + 4, T.land + 13)), orbit = smooth(seg(g, 648, 800)), into = inOut(seg(g, 795, 842)), a = mix(-0.66, 0.2, orbit), D = mix(mix(30, 18.5, crash), 16.6, into), rightV = V(Math.cos(a), 0, -Math.sin(a));
    const tgt = rightV.multiplyScalar(-2.55 * (1 - crash)).add(V(0.25 * crash, mix(mix(4.2, 2.95, crash), 3.02, into), 0)), pos = V(tgt.x + Math.sin(a) * D, mix(2.4, 1.25, crash), tgt.z + Math.cos(a) * D);
    look(pos, tgt, 30); sun(V(0, 2, 0), mix(16, 8.5, crash), SUN9);
    return [D, mix(0.15, 0.6, crash)];
  };

  const spans: [number, number, (f: number) => number[], boolean][] = [[0, 61, s1, true], [59, 150, s2, true], [150, 211, s3, true], [209, 301, s4, true], [299, 362, s5, false], [362, 450, s6, true], [450, 600, s7, true], [600, 840, s9, true]];
  return (f: number) => {
    let i = spans.length - 1; while (i > 0 && !(f >= spans[i][0] && f < spans[i][1])) i--;      // the later scene wins where two overlap
    G.forEach((g, k) => (g.visible = k === i)); ground.visible = spans[i][3];
    const [focus, aper] = spans[i][2](f); post.uniforms.focus.value = focus; post.uniforms.aper.value = aper;
    R.setRenderTarget(rt); R.render(scene, cam); R.setRenderTarget(null); R.render(pScene, pCam);
  };
};

export const Film3D: React.FC<{ f: number }> = ({ f }) => {
  const ref = useRef<HTMLCanvasElement>(null), world = useRef<((f: number) => void) | null>(null);
  useLayoutEffect(() => { if (!world.current) world.current = build(ref.current!); world.current(f); }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />;
};
