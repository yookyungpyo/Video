import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import art from "../art.json";
import { H, INK, IVORY, RED, T, W } from "../config";
import { inExpo } from "../components/kit";
import { clamp, frac, inCubic, inOut, mix, outCubic, outExpo, ring, rnd, seg, smooth } from "../motion";

/** The film as one cloud of light. A hundred thousand particles — paper-coloured and red — take the shape of each
 *  storyboard drawing in turn (the profile, the hand, the standing figure, the man under the slab), of the crowds,
 *  the fork, the bridge, the slab, and fly from one shape to the next. Ripples run through a floor of dust, the red
 *  line is a stream of sparks, the bridge crumbles grain by grain. Glow, lens blur and the particles' parting around
 *  the captions are done in shaders. Same nine scenes, same clock; every position is a function of the frame. */
const NW = 84000, NR = 16000, N = NW + NR, D0 = 35.8, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
type Buf = { p: Float32Array; a: Float32Array; s: Float32Array };
type CamP = { pos: THREE.Vector3; tgt: THREE.Vector3; fov: number; focus: number; aper: number; inv?: number };
type Sc = { draw: (f: number, B: Buf) => void; cam: (f: number) => CamP };
type Plate = { w: number; h: number; [k: string]: string | number };
const mk = (): Buf => ({ p: new Float32Array(N * 3), a: new Float32Array(N), s: new Float32Array(N) });
const RA = new Float32Array(N), RB = new Float32Array(N), RC = new Float32Array(N), RD = new Float32Array(N); for (let i = 0; i < N; i++) { RA[i] = rnd(i, 101); RB[i] = rnd(i, 102); RC[i] = rnd(i, 103); RD[i] = rnd(i, 104); }
const set = (B: Buf, i: number, x: number, y: number, z: number, a: number, s: number) => { const k = i * 3; B.p[k] = x; B.p[k + 1] = y; B.p[k + 2] = z; B.a[i] = a; B.s[i] = s; };
/** n points inside the filled plates of a storyboard cut-out, in panel pixels */
const sample = (name: string, plates: string[], n: number, salt: number) => {
  const a = (art as unknown as Record<string, Plate>)[name], K = 3, c = document.createElement("canvas"); c.width = Math.ceil(a.w * K); c.height = Math.ceil(a.h * K);
  const g = c.getContext("2d", { willReadFrequently: true })!; g.scale(K, K); g.fillStyle = "#fff"; for (const p of plates) if (a[p]) g.fill(new Path2D(a[p] as string), "evenodd");
  const d = g.getImageData(0, 0, c.width, c.height).data, on: number[] = []; for (let i = 0; i < c.width * c.height; i++) if (d[i * 4 + 3] > 127) on.push(i);
  const out = new Float32Array(n * 2); if (on.length) for (let i = 0; i < n; i++) { const k = on[Math.floor(rnd(i, salt) * on.length)]; out[i * 2] = ((k % c.width) + rnd(i, salt + 1)) / K; out[i * 2 + 1] = (Math.floor(k / c.width) + rnd(i, salt + 2)) / K; }
  return out;
};
/** motes in the air: they give the lens something to blur */
const dust = (B: Buf, i0: number, n: number, c: number[], sz: number[], f: number, a = 0.2, s = 0.03) => { for (let j = 0; j < n; j++) { const i = i0 + j; set(B, i, c[0] + (RA[i] - 0.5) * sz[0] + 0.3 * Math.sin(f * 0.02 + RC[i] * 6.28), c[1] + (RB[i] - 0.5) * sz[1] + 0.25 * Math.sin(f * 0.017 + RD[i] * 6.28), c[2] + (RC[i] - 0.5) * sz[2], a * (0.35 + 0.65 * RD[i]), s * (0.6 + 0.8 * RA[i])); } };

const POINT_V = /* glsl */ `
attribute float aSize, aAlpha, aRed; uniform float uScale, uFocus, uAper, uGain, uQuiet; uniform vec3 uW, uR; uniform vec4 uBox; varying float vA; varying vec3 vC;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; float z = max(0.05, -mv.z), px = aSize * uScale / z, base = max(px, 1.7), coc = abs(1.0 / uFocus - 1.0 / z) * uAper * uScale * 0.02, s = min(base + coc, 90.0);
  // the last two factors of vA keep a mote right in front of the lens faint
  vec2 scr = vec2(gl_Position.x / gl_Position.w * 0.5 + 0.5, 0.5 - gl_Position.y / gl_Position.w * 0.5) * vec2(1080.0, 1920.0);   // the cloud parts around the words
  float inside = smoothstep(uBox.x - 70.0, uBox.x, scr.x) * (1.0 - smoothstep(uBox.z, uBox.z + 70.0, scr.x)) * smoothstep(uBox.y - 70.0, uBox.y, scr.y) * (1.0 - smoothstep(uBox.w, uBox.w + 70.0, scr.y));
  vA = aAlpha * uGain * min(1.0, px / 1.7) * pow(base / s, 1.55) * (1.0 - 0.9 * inside * uQuiet) * step(0.0, -mv.z) * smoothstep(0.5, 2.5, z) / (1.0 + (px / 26.0) * (px / 26.0)); vC = mix(uW, uR, aRed); gl_PointSize = s;
}`;
const POINT_F = /* glsl */ `varying float vA; varying vec3 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = smoothstep(1.0, 0.5, d) * vA; gl_FragColor = vec4(vC * a, a); }`;
const QUAD_V = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const BLUR_F = /* glsl */ `uniform sampler2D t; uniform vec2 dir; varying vec2 vUv; void main() { vec3 c = texture2D(t, vUv).rgb * 0.227; c += (texture2D(t, vUv + dir).rgb + texture2D(t, vUv - dir).rgb) * 0.1945; c += (texture2D(t, vUv + dir * 2.0).rgb + texture2D(t, vUv - dir * 2.0).rgb) * 0.1216; c += (texture2D(t, vUv + dir * 3.0).rgb + texture2D(t, vUv - dir * 3.0).rgb) * 0.054; c += (texture2D(t, vUv + dir * 4.0).rgb + texture2D(t, vUv - dir * 4.0).rgb) * 0.0162; gl_FragColor = vec4(c, 1.0); }`;
const MIX_F = /* glsl */ `uniform sampler2D t, tS, tL; uniform vec3 bg; uniform float glow, vig; varying vec2 vUv;
void main() { vec3 c = texture2D(t, vUv).rgb + glow * (0.55 * max(texture2D(tS, vUv).rgb - bg, 0.0) + 0.85 * max(texture2D(tL, vUv).rgb - bg, 0.0)); vec2 d = vUv - 0.5; gl_FragColor = vec4(c * (1.0 - vig * dot(d, d)), 1.0);
  #include <colorspace_fragment>
}`;

const build = (canvas: HTMLCanvasElement) => {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false); R.autoClear = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 4000), cI = new THREE.Color(IVORY), cK = new THREE.Color(INK), cR = new THREE.Color(RED);
  const target = (w: number, h: number) => { const r = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }); r.texture.colorSpace = THREE.SRGBColorSpace; return r; };
  const rt = target(W, H), rA = target(W / 2, H / 2), rS = target(W / 2, H / 2), rL = target(W / 2, H / 2);
  const geo = new THREE.BufferGeometry(), out = mk(), A = mk(), Bb = mk(), red = new Float32Array(N); red.fill(1, NW);
  geo.setAttribute("position", new THREE.BufferAttribute(out.p, 3)); geo.setAttribute("aAlpha", new THREE.BufferAttribute(out.a, 1)); geo.setAttribute("aSize", new THREE.BufferAttribute(out.s, 1)); geo.setAttribute("aRed", new THREE.BufferAttribute(red, 1));
  const pm = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 1 }, uFocus: { value: 10 }, uAper: { value: 0 }, uGain: { value: 1 }, uQuiet: { value: 1 }, uW: { value: cI.clone() }, uR: { value: cR.clone() }, uBox: { value: new THREE.Vector4() } }, vertexShader: POINT_V, fragmentShader: POINT_F, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  const pts = new THREE.Points(geo, pm); pts.frustumCulled = false; scene.add(pts);
  const qScene = new THREE.Scene(), qCam = new THREE.Camera(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qScene.add(quad);
  const blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() } }, vertexShader: QUAD_V, fragmentShader: BLUR_F, depthTest: false }), comp = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, tS: { value: rS.texture }, tL: { value: rL.texture }, bg: { value: cK.clone() }, glow: { value: 1 }, vig: { value: 0.5 } }, vertexShader: QUAD_V, fragmentShader: MIX_F, depthTest: false });
  const pass = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { quad.material = m; R.setRenderTarget(to); R.render(qScene, qCam); };
  const stage = (k: number, ax: number, ay: number, th: number): [THREE.Vector3, THREE.Vector3] => { const c = V(ax * (1 - 1 / k), ay * (1 - 1 / k), 0); return [c.clone().add(V(Math.sin(th) * D0 / k, 0, Math.cos(th) * D0 / k)), c]; };

  // the standing figure (from behind): the leader in scenes 2, 5, 6 — and, thinned out, everybody else
  const PS = 163 / 1.8, stB = sample("stand", ["black"], 5000, 7), stR = sample("stand", ["red", "dred"], 5000, 10), TPL = new Float32Array(440);
  for (let j = 0; j < 220; j++) { const k = j % 4, u = rnd(j, 31), v = rnd(j, 32); if (k === 0) { const r = 0.105 * Math.sqrt(u), a = v * 6.2832; TPL[j * 2] = 0.9 * r * Math.cos(a); TPL[j * 2 + 1] = 1.63 + r * Math.sin(a); } else if (k === 3) { TPL[j * 2] = (u < 0.5 ? -0.09 : 0.09) + (rnd(j, 33) - 0.5) * 0.07; TPL[j * 2 + 1] = 0.5 * v; } else { TPL[j * 2] = (u * 2 - 1) * mix(0.19, 0.26, v); TPL[j * 2 + 1] = mix(1.47, 0.52, v); } }
  const leader = (B: Buf, w0: number, r0: number, x: number, y: number, z: number, rx: number, rz: number, bright = 1) => {
    for (let j = 0; j < 5000; j++) { const lx = (stB[j * 2] - 166) / PS, ly = (380 - stB[j * 2 + 1]) / PS, n = (RA[j] - 0.5) * 0.06; set(B, w0 + j, x + rx * lx - rz * n, y + ly, z + rz * lx + rx * n, 0.6 * bright, 0.009); }
    for (let j = 0; j < 5000; j++) { const lx = (stR[j * 2] - 166) / PS, ly = (380 - stR[j * 2 + 1]) / PS, n = (RB[j] - 0.5) * 0.06; set(B, r0 + j, x + rx * lx - rz * n, y + ly, z + rz * lx + rx * n, 0.8 * bright, 0.0105); }
  };
  /** one person: m particles of the template, as a card turned by yaw (0 = facing the lens) */
  const person = (B: Buf, i0: number, m: number, x: number, y: number, z: number, h: number, ux: number, uz: number, a: number, s: number) => { const k = h / 1.75; for (let j = 0; j < m; j++) { const lx = TPL[j * 2] * k; set(B, i0 + j, x + ux * lx, y + TPL[j * 2 + 1] * k, z + uz * lx, a, s); } };

  // ── 01 · the thought ─────────────────────────────────────────────────────────────────────────────────────────
  const PP1 = 100 / 2.7, pfB = sample("profile", ["black"], 30000, 1), pfR = sample("profile", ["red", "dred"], 9000, 4), T1 = [-0.404, 0.742];
  const C1 = new THREE.CatmullRomCurve3([V(T1[0], T1[1], 0.15), V(0.4, 0.5, 0.7), V(1.1, 0.42, 1.1), V(1.75, 1.0, 1.3), V(2.8, 1.9, 1.3), V(4.4, 2.15, 1.3), V(8.5, 2.05, 1.3)]).getSpacedPoints(400);
  const sc1: Sc = {
    draw(f, B) {
      const asm = seg(f, 2, 26);
      for (let j = 0; j < 30000; j++) { const e = outExpo(clamp((asm - 0.5 * RB[j]) / 0.5)); set(B, j, mix((RC[j] - 0.5) * 22, -5.48 + pfB[j * 2] / PP1, e), mix((RD[j] - 0.5) * 32 + 2, 3.766 - pfB[j * 2 + 1] / PP1, e), mix(-18 + 26 * RA[j], (RA[j] - 0.5) * 0.16, e), mix(0.3, 0.78, e), 0.03); }
      for (let j = 0; j < 9000; j++) { const i = NW + j, e = outExpo(clamp((asm - 0.5 * RB[i]) / 0.5)); set(B, i, mix((RC[i] - 0.5) * 22, -5.48 + pfR[j * 2] / PP1, e), mix((RD[i] - 0.5) * 32 + 2, 3.766 - pfR[j * 2 + 1] / PP1, e), mix(-18 + 26 * RA[i], (RA[i] - 0.5) * 0.16, e), mix(0.3, 0.9, e), 0.034); }
      const len = f < 42 ? 0.6 * outCubic(seg(f, 26, 41)) : f < 50 ? mix(0.6, 0.16, smooth(seg(f, 42, 50))) : mix(0.16, 1, inExpo(seg(f, 50, 56)));
      for (let j = 0; j < 4000; j++) { const i = NW + 9000 + j, u = j / 4000; if (f < 26 || u > len) continue; const c = C1[Math.min(400, Math.floor(u * 400))], tip = clamp(1 - (len - u) / 0.03), w = 0.02 + 0.05 * RA[i] * RA[i]; set(B, i, c.x + (RB[i] - 0.5) * w, c.y + (RC[i] - 0.5) * w + 0.015 * Math.sin(f * 0.5 + u * 40), c.z + (RD[i] - 0.5) * w, 0.95, 0.03 + 0.09 * tip); }
      dust(B, 30000, 3000, [0, 0, -3], [16, 22, 22], f, 0.22, 0.035);
    },
    cam(f) { const o = outExpo(seg(f, 10, 40)), whip = inExpo(seg(f, 52, 60)), k = mix(2.1, 1, o), [pos, tgt] = stage(k, T1[0], T1[1], mix(-0.24, 0.1, o) + 0.08 * seg(f, 40, 60)); tgt.x += 14 * whip; tgt.z -= 4 * whip; return { pos, tgt, fov: 30, focus: D0 / k, aper: 0.55 }; },
  };

  // ── 02 · the ripple ──────────────────────────────────────────────────────────────────────────────────────────
  const F2 = [66, 90, 120], RM = 19;
  const P2 = Array.from({ length: 130 }, (_, i) => { const dz = 2.5 + 20 * Math.pow(rnd(i, 1), 0.85), x = (rnd(i, 2) - 0.5) * (7 + 0.62 * dz) - 0.8, z = -dz, r = Math.hypot(x, z); return { x, z, r, y0: (rnd(i, 3) < 0.5 ? -1 : 1) * (0.5 + 0.7 * rnd(i, 13)), v: 0.88 + 0.26 * rnd(i, 4), hits: F2.map((s) => s + 46 * (1 - Math.cbrt(Math.max(0, 1 - r / RM)))) }; }).filter((p) => !(p.z > -11 && Math.abs(p.x) < 1.7)).slice(0, 100);
  const sc2: Sc = {
    draw(f, B) {
      leader(B, 0, NW, 0, 0, 0, 1, 0);
      const cm = sc2.cam(f), vx = cm.tgt.x - cm.pos.x, vz = cm.tgt.z - cm.pos.z, vl = Math.hypot(vx, vz) || 1, ux = -vz / vl, uz = vx / vl;
      const rr = F2.map((s) => RM * outCubic(seg(f, s, s + 46)));
      P2.forEach((q, n) => { const k = q.hits.filter((h) => f >= h).length, last = k ? q.hits[k - 1] : -99, t1 = smooth(clamp((f - q.hits[0]) / 9)), t3 = smooth(clamp((f - q.hits[2]) / 9)), sway = 0.12 * Math.sin(f * 0.06 + q.y0 * 9) * (1 - t1), hop = f > last ? 0.16 * Math.exp(-(f - last) / 3) * Math.abs(Math.sin((f - last) * 0.9)) : 0, flash = f > last ? Math.exp(-(f - last) / 5) : 0; person(B, 5000 + n * 200, 200, q.x + sway, hop, q.z, 1.75 * q.v, ux, uz, mix(0.22, 0.75, mix(t1 * 0.6, 1, t3)) + 0.25 * flash, 0.018 + 0.01 * flash); });
      for (let j = 0; j < 10000; j++) { const i = 25000 + j, x = (RA[i] - 0.5) * 56, z = -8 + (RB[i] - 0.5) * 56, r = Math.hypot(x, z); let y = 0, a = 0.1; for (let k = 0; k < 3; k++) if (f >= F2[k]) { const w = Math.exp(-(((r - rr[k]) / 0.75) ** 2)) * (1 - 0.8 * (rr[k] / RM) ** 2); y += 0.3 * w; a += 0.7 * w; } set(B, i, x, y, z, a, 0.03); }
      for (let k = 0; k < 3; k++) for (let j = 0; j < 1600; j++) { const i = NW + 5000 + k * 1600 + j; if (f < F2[k]) continue; const th = (j / 1600) * 6.2832, r = rr[k] + (RA[i] - 0.5) * 0.12; set(B, i, r * Math.cos(th), 0.06 + 0.3 * Math.exp(-(((RB[i] - 0.5) / 0.3) ** 2)) * 0.2, r * Math.sin(th), k < 2 ? 0.95 * (1 - (rr[k] / RM) ** 2) : 0.95, 0.04); }
      dust(B, 35000, 2500, [0, 4, -6], [40, 9, 44], f, 0.2, 0.05);
    },
    cam(f) {
      const z = mix(1.3, 1.05, outCubic(seg(f, 66, 88))) * mix(1, 0.8, outCubic(seg(f, 90, 116))) * mix(1, 0.74, outCubic(seg(f, 120, 142))), p = clamp((1.3 - z) / 0.68), crash = inExpo(seg(f, 142, 150)), a = mix(0.08, 0.42, p) + 0.06 * seg(f, 60, 150), back = mix(3.7, 19, p), r3 = RM * outCubic(seg(f, F2[2], F2[2] + 46));
      const pos = V(Math.sin(a) * back, mix(1.62, 7.6, p), Math.cos(a) * back); return { pos, tgt: V(mix(0.25, -0.6, p), mix(1.42, 0.6, p), mix(-3, -4.2, p)).lerp(V(-0.94 * r3, 0, -0.34 * r3), crash), fov: mix(32, 3, crash), focus: pos.length() + 4, aper: mix(0.35, 0.15, p) };
    },
  };

  // ── 03 · the decision ────────────────────────────────────────────────────────────────────────────────────────
  const PP3 = 100 / 3, hdB = sample("hand", ["black"], 22000, 16), hdR = sample("hand", ["red", "dred"], 8000, 19), F3 = [2.04, 2.4], U3 = [0.8415, 0.5403], DIR3 = V(0.8415, 0.5403, -0.9).normalize();
  const sc3: Sc = {
    draw(f, B) {
      const g = f >= T.decide && f < T.decide + 2 ? T.decide : f, d = (g < 174 ? mix(-1000, -34, outExpo(seg(g, 157, 174))) : g < 183 ? mix(-34, -78, smooth(seg(g, 174, 181))) : mix(-78, 0, inExpo(seg(g, 183, 186))) + 12 * ring(g, T.decide + 1, 7, 5)) / 100, ox = -5.7 + U3[0] * d, oy = 5.04 + U3[1] * d;
      for (let j = 0; j < 22000; j++) set(B, j, ox + hdB[j * 2] / PP3, oy - hdB[j * 2 + 1] / PP3, (RA[j] - 0.5) * 0.16, 0.8, 0.03);
      for (let j = 0; j < 8000; j++) set(B, NW + j, ox + hdR[j * 2] / PP3, oy - hdR[j * 2 + 1] / PP3, (RB[j] - 0.5) * 0.16, 0.9, 0.034);
      const front = g >= T.decide ? 70 * outExpo(seg(g, T.decide, T.decide + 7)) : 0;
      for (let j = 0; j < 5000; j++) { const i = NW + 8000 + j, s = 70 * frac(RA[i] + (g - T.decide) * 0.035); if (s > front) continue; const w = 0.03 + 0.22 * RB[i] * RB[i] * Math.min(1, s / 6), a1 = RC[i] * 6.28; set(B, i, F3[0] + DIR3.x * s + Math.cos(a1) * w, F3[1] + DIR3.y * s + Math.sin(a1) * w, DIR3.z * s + (RD[i] - 0.5) * w, 0.95, 0.03 + 0.05 * RD[i]); }
      const tb = g - T.decide; if (tb >= 0 && tb < 26) for (let j = 0; j < 1500; j++) { const i = 22000 + j, a1 = RA[i] * 6.28, a2 = (RB[i] - 0.5) * 3, sp = (0.5 + 2.5 * RC[i]) * (1 - Math.exp(-tb / 5)); set(B, i, F3[0] + Math.cos(a1) * Math.cos(a2) * sp, F3[1] + Math.sin(a1) * Math.cos(a2) * sp - 0.002 * tb * tb, Math.sin(a2) * sp, 0.9 * Math.exp(-tb / 8), 0.04); }
      dust(B, 24000, 3000, [0, 0, -3], [16, 22, 22], f, 0.22, 0.035);
    },
    cam(f) { const k = 1 + 0.32 * outCubic(seg(f, 189, 204)), fly = 60 * inExpo(seg(f, 203, 211)), [pos, tgt] = stage(k, F3[0], F3[1], mix(0.16, -0.12, smooth(seg(f, 150, 210)))); pos.addScaledVector(DIR3, fly); tgt.addScaledVector(DIR3, fly); return { pos, tgt, fov: 30, focus: D0 / k, aper: 0.55 }; },
  };

  // ── 04 · the movement ────────────────────────────────────────────────────────────────────────────────────────
  const DF = V(0.42, 0, -0.9075), NN = V(0.9075, 0, 0.42), P0 = V(-16, 0, 22), LEN = 125, front4 = (f: number) => LEN * inOut(seg(f, 222, 266)), FR = Array.from({ length: 50 }, (_, i) => front4(220 + i)), path4 = (s: number) => P0.clone().addScaledVector(DF, s).addScaledVector(NN, 4 * Math.sin(s / 22));
  const PATH4 = Array.from({ length: 251 }, (_, i) => path4(i / 2));
  const P4 = Array.from({ length: 460 }, (_, i) => {
    const x = -38 + 76 * rnd(i, 1), z = -95 + 123 * rnd(i, 2), rel = V(x, 0, z).sub(P0), s = rel.dot(DF), l = rel.dot(NN) - 4 * Math.sin(s / 22), k = FR.findIndex((v) => v >= s), at = 220 + (k < 0 ? 52 : k) + Math.abs(l) / 0.95 + 7 * rnd(i, 3), c = (4 / 22) * Math.cos(s / 22), aF = Math.atan2(DF.z + NN.z * c, DF.x + NN.x * c) + (rnd(i, 4) - 0.5) * 0.2;
    return { x, z, at, aF, a0: aF + 1 + 4.2 * rnd(i, 5), v0: 0.03 + 0.04 * rnd(i, 6), v1: 0.13 + 0.06 * rnd(i, 7), h: 1.75 * (0.88 + 0.24 * rnd(i, 8)), ph: 6.28 * rnd(i, 9) };
  });
  const cam4 = (f: number): CamP => {
    const t = f - 210, rise = inOut(seg(f, 258, 290)), run = t < 20 ? 0 : t < 50 ? (0.15 * (t - 20) * (t - 20)) / 60 : 0.15 * (15 + t - 50), C = V(0, 0, 6).addScaledVector(DF, run), enter = 1 - outExpo(seg(f, 209, 219));
    return { pos: C.clone().addScaledVector(DF, -mix(7, 25, rise) - 14 * enter).addScaledVector(NN, mix(2.4, -13, rise)).setY(mix(1.62, 11.5, rise)), tgt: C.clone().addScaledVector(DF, mix(8, 14, rise)).addScaledVector(NN, -7 * rise).setY(mix(1.3, 0, rise)), fov: 34, focus: mix(10, 34, rise), aper: mix(0.45, 0.15, rise) };
  };
  const sc4: Sc = {
    draw(f, B) {
      const t = f - 210, fr = front4(f), cm = cam4(f), cp = cm.pos, vx = cm.tgt.x - cp.x, vz = cm.tgt.z - cp.z, vl = Math.hypot(vx, vz) || 1, ux = -vz / vl, uz = vx / vl;
      P4.forEach((p, n) => { const a = Math.min(t, p.at - 210), b = Math.max(0, f - p.at), turn = smooth(b / 12), x = p.x + Math.cos(p.a0) * p.v0 * a + Math.cos(p.aF) * p.v1 * b, z = p.z + Math.sin(p.a0) * p.v0 * a + Math.sin(p.aF) * p.v1 * b, bob = 0.05 * Math.abs(Math.sin(p.ph + (p.v0 * a + p.v1 * b) / 0.36)) * (0.4 + 0.6 * turn), fl = b > 0 ? Math.exp(-b / 6) : 0; if (Math.hypot(x - cp.x, z - cp.z) < 2.6 && cp.y < 3) return;
        person(B, n * 60, 60, x, bob, z, p.h, ux, uz, mix(0.2, 0.8, turn) + 0.2 * fl, 0.03 + 0.014 * fl); });
      for (let j = 0; j < 10000; j++) { const i = 27600 + j, x = -45 + 90 * RA[i], z = -110 + 150 * RB[i], s = (x - P0.x) * DF.x + (z - P0.z) * DF.z, l = Math.abs((x - P0.x) * NN.x + (z - P0.z) * NN.z - 4 * Math.sin(s / 22)), near = s < fr ? Math.exp(-((l / 1.6) ** 2)) * Math.exp(-Math.max(0, fr - s) / 26) : 0; set(B, i, x, 0.25 * near, z, 0.09 + 0.6 * near, 0.045); }
      for (let j = 0; j < 6000; j++) { const i = NW + j, s = LEN * RA[i]; if (s > fr || f < 222) continue; const c = PATH4[Math.min(250, Math.floor(s * 2))], tip = clamp(1 - (fr - s) / 5); set(B, i, c.x + (RB[i] - 0.5) * (0.1 + 0.5 * tip * RC[i]), 0.05 + 0.5 * tip * RC[i] * RD[i], c.z + (RD[i] - 0.5) * (0.1 + 0.5 * tip * RC[i]), 0.95, 0.045 + 0.08 * tip); }
      const C = cam4(f).tgt; dust(B, 37600, 2500, [C.x, 4, C.z], [70, 9, 70], f, 0.2, 0.06);
    },
    cam: cam4,
  };

  // ── 05 · the choice ──────────────────────────────────────────────────────────────────────────────────────────
  const bx = (sd: number, t: number) => sd * 44 * t * t, bz = (t: number) => -150 * t;
  const sc5: Sc = {
    draw(f, B) {
      const g = f >= 341 && f < 346 ? 341 : f, a = outCubic(seg(g, 312, 328)), b = outCubic(seg(g, 318, 336)), pick = smooth(seg(g, 334, 341)), st = smooth(seg(f, 345, T.step)), land = f >= T.step ? 1 : 0, wk = 1 - smooth(seg(g, 300, 318)), lz = 4 + 1.5 * wk - 0.32 * st, tb = f - T.step;
      const shock = (x: number, z: number) => (tb > 0 ? 0.35 * Math.exp(-(((Math.hypot(x, z - lz) - tb * 0.9) / 0.8) ** 2)) * Math.exp(-tb / 10) : 0);
      for (let j = 0; j < 23000; j++) { let x: number, z: number; if (j < 5000) { x = (RA[j] - 0.5) * 5.4; z = 70 * RB[j]; } else { const t = Math.pow(RB[j], 0.8), sd = j < 14000 ? -1 : 1; x = bx(sd, t) + (RA[j] - 0.5) * 5.4; z = bz(t); } const s = shock(x, z); set(B, j, x, s, z, 0.2 + 0.7 * s, 0.05); }
      for (let j = 0; j < 7600; j++) { const i = 23000 + j; let x: number, z: number; const e = j % 2 ? 2.7 : -2.7; if (j < 1600) { x = e; z = 70 * RB[i]; } else { const t = Math.pow(RB[i], 0.8), sd = j < 4600 ? -1 : 1; x = bx(sd, t) + e; z = bz(t); } if ((j >= 1600 && Math.abs(x) < 2.7 && z > -42) || (j < 1600 && z < 0.5)) continue; set(B, i, x, shock(x, z), z, 0.7, 0.05); }
      leader(B, 30600, NW, 0, 0.03 * Math.abs(Math.sin(wk * 9)) + 0.06 * Math.sin(Math.PI * st) * (1 - land), lz, 1, 0);
      const lenL = a * (1 - pick) * 0.8, lenR = b * 0.66, lenP = pick > 0 ? mix(b * 0.66, 1, pick * (land ? 1 : 0.4)) : 0;
      for (let j = 0; j < 8000; j++) { const i = NW + 5000 + j, sd = j < 2000 ? -1 : 1, t = RA[i], thick = j >= 4000, len = sd < 0 ? lenL : thick ? lenP : lenR; if (t > len) continue; const w = thick ? 0.32 : 0.1, tip = clamp(1 - (len - t) / 0.03); set(B, i, bx(sd, t) + (RB[i] - 0.5) * w, 0.06 + 0.25 * tip * RC[i], mix(lz, bz(t), Math.min(1, t * 30)) + (RD[i] - 0.5) * 0.2, 0.95, 0.045 + 0.06 * tip); }
      dust(B, 35600, 2500, [0, 4, -10], [50, 10, 60], f, 0.2, 0.06);
    },
    cam(f) { const g = f >= 341 && f < 346 ? 341 : f, go = inExpo(seg(f, 354, 362)), th = go * 0.5, sw = smooth(seg(g, 300, 341)), pos = V(mix(mix(-0.5, 0.5, sw), 44 * th * th, go), mix(2.7, 1.6, go), mix(mix(16.4, 15, sw), -150 * th + 3, go)); return { pos, tgt: V(44 * (th + 0.12) ** 2 * go, mix(1.3, 0.6, go), mix(-4.5, -15 - 150 * th, go)), fov: 32, focus: mix(11.5, 30, go), aper: 0.7 }; },
  };

  // ── 06 · the scale ───────────────────────────────────────────────────────────────────────────────────────────
  const X6 = (s: number) => 8 * Math.sin(s / 26 + 0.706), HW6 = (d: number) => 0.7 + 9.4 * smooth(clamp(d / 17));
  const cam6 = (f: number) => {
    const e1 = outExpo(seg(f, 378, 394)), e2 = outExpo(seg(f, 396, 412)), e3 = outExpo(seg(f, 414, 434)), sL = 0.06 * (f - 360), m3 = (a: number, b: number, c: number, d: number) => mix(mix(mix(a, b, e1), c, e2), d, e3), Lp = V(X6(sL), 0, -sL);
    const phi = m3(0.14, 1.1, 2.2, 2.95) + 0.1 * seg(f, 360, 450), D = m3(4.2, 7.5, 22, 38), pos = Lp.clone().add(V(-Math.sin(phi) * D, m3(1.6, 2.8, 8.5, 14.5), Math.cos(phi) * D));
    return { pos, tgt: Lp.clone().add(V(m3(0, 0, 1, 0.7 * (X6(sL - 45) - X6(sL))), m3(1.3, 1.1, 0.6, 0), m3(0, 0.5, 4, 17))), fov: 34, focus: pos.distanceTo(Lp.clone().setY(1.2)), aper: m3(1.4, 0.8, 0.4, 0.2), sL, Lp, side: e1 };
  };
  const sc6: Sc = {
    draw(f, B) {
      const c = cam6(f), sL = c.sL, Lp = c.Lp, dx = Lp.x - c.pos.x, dz = Lp.z - c.pos.z, dl = Math.hypot(dx, dz) || 1;
      leader(B, 36000, NW, Lp.x, 0.03 * Math.abs(Math.sin(sL * 5.2)), Lp.z, -dz / dl, dx / dl);   // the card keeps facing the lens
      for (let n = 0; n < 12000; n++) { const d = 2.7 + 95 * Math.pow(RA[n], 0.72) + 0.16 * Math.sin(f * 0.05 + RD[n] * 6.28), s = sL - d, x = X6(s) + (RB[n] + RC[n] - 1) * HW6(d) + 0.12 * Math.sin(f * 0.04 + RD[n] * 10.7), v = 0.86 + 0.28 * RD[n], bob = 0.05 * Math.abs(Math.sin(RC[n] * 6.28 + f * 0.42 * v)); for (let k = 0; k < 3; k++) set(B, n * 3 + k, x, (0.35 + 0.6 * k) * v + bob, -s, k === 2 ? 0.85 : 0.22, k === 2 ? 0.1 : 0.05); }
      for (let j = 0; j < 5400; j++) { const i = 41000 + j; set(B, i, -60 + 120 * RA[i], 0, -70 + 180 * RB[i], 0.1, 0.06); }
      const grow = 30 * c.side; for (let j = 0; j < 3000; j++) { const i = NW + 5000 + j, s = sL + 0.6 + grow * RA[i], tip = clamp(1 - (grow * (1 - RA[i])) / 2); set(B, i, X6(s) + (RB[i] - 0.5) * 0.12, 0.05 + 0.3 * tip * RC[i], -s, 0.95 * clamp(grow / 6), 0.05 + 0.07 * tip * clamp(grow / 6)); }   // nothing while the line has no length yet
      dust(B, 46400, 2500, [Lp.x, 6, Lp.z + 20], [90, 14, 120], f, 0.18, 0.09);
    },
    cam: cam6,
  };

  // ── 07 · the possibility / 08 · the consequence ──────────────────────────────────────────────────────────────
  const HB = 22, UB = 77, SPAN = 16, cx = (u: number) => 0.0009 * u * u, YC = HB - 3.4 - 5.6, ARC = 5.6 * Math.PI, PLEN = 2.4 + YC + ARC + YC + 2.4 + SPAN;
  const US = [...Array.from({ length: 9 }, (_, k) => UB - SPAN * (k + 1)), ...Array.from({ length: 17 }, (_, k) => UB + SPAN * k)];   // nine spans on this side of the break, seventeen beyond
  /** a point of one span's face: along (0…16) and height, walking its outline: foot, pier, arch, pier, foot, then the deck edge */
  const outline = (q: number): [number, number] => { let s = q * PLEN; if (s < 2.4) return [s, 0]; s -= 2.4; if (s < YC) return [2.4, s]; s -= YC; if (s < ARC) { const a = Math.PI - s / 5.6; return [8 + 5.6 * Math.cos(a), YC + 5.6 * Math.sin(a)]; } s -= ARC; if (s < YC) return [13.6, YC - s]; s -= YC; if (s < 2.4) return [13.6 + s, 0]; return [s - 2.4, HB]; };
  const CITY = Array.from({ length: 42 }, (_, i) => { const x = (rnd(i, 7) - 0.5) * 100, z = (rnd(i, 8) - 0.5) * 50; return { x, z, h: 8 + 46 * Math.exp(-(x * x) / 900) * (0.4 + 0.6 * rnd(i, 9)), w: 7 + 7 * rnd(i, 10) }; });
  const E8 = V(cx(UB) + 0.7, HB + 0.06, -UB), TAN = V(2 * 0.0009 * UB, 0, -1).normalize();
  const sc7: Sc = {
    draw(f, B) {
      const dark = f >= T.cut, td = f - T.cut;
      US.forEach((u0, m) => { if (dark && m >= 9) return; const th = -Math.atan(0.0018 * (u0 + 8)), fx = -Math.sin(th), fz = -Math.cos(th), ax = Math.cos(th), az = -Math.sin(th), bX = cx(u0), bZ = -u0;
        for (let j = 0; j < 720; j++) { const i = m * 720 + j; let al: number, y: number, ac: number, a = dark ? 0.28 : 1, s = dark ? 0.1 : 0.17; if (j < 520) { [al, y] = outline(RA[i]); ac = j % 2 ? 4.5 : -4.5; } else { al = SPAN * RA[i]; y = HB; ac = (RB[i] - 0.5) * 9; a = dark ? 0.1 : 0.3; }
          let x = bX + fx * al + ax * ac, z = bZ + fz * al + az * ac; if (dark && m === 0 && al > 7) { const t0 = Math.max(0, td - (SPAN - al) * 5 - 10 * RC[i]); y -= 0.03 * t0 * t0; x += (RD[i] - 0.5) * 0.05 * t0; z -= RC[i] * 0.04 * t0; a *= Math.exp(-t0 / 40); }   // the last span comes apart from its end
          set(B, i, x, y, z, a, s); } });
      if (!dark) {
        for (let j = 0; j < 1500; j++) { const a = (j / 1500) * 6.2832; set(B, 18720 + j, cx(340) + 10 + (150 + (j % 3) * 2.2) * Math.cos(a), 80 + (150 + (j % 3) * 2.2) * Math.sin(a), -720, 0.9, 1.5); }
        const up = Math.max(0.001, outCubic(seg(f, 454, 488))); CITY.forEach((c, m) => { for (let j = 0; j < 192; j++) { const i = 20220 + m * 192 + j, e = j % 12, t = RA[i], sx = e < 4 ? t - 0.5 : ((e >> 1) & 1) - 0.5, sy = e < 4 ? (e & 1) : e < 8 ? ((e >> 1) & 1) : t, sz = e < 4 ? ((e >> 1) & 1) - 0.5 : e < 8 ? t - 0.5 : (e & 1) - 0.5; set(B, i, cx(350) + c.x + sx * c.w, sy * c.h * up, -366 + c.z + sz * c.w, 0.9, 0.55); } });
      } else for (let j = 0; j < 9564; j++) { const i = 18720 + j; set(B, i, cx(UB) + (RA[i] - 0.5) * 150, 70 * frac(RB[i] - td * 0.0016 * (0.5 + RD[i])) - 12, -UB - 12 - 240 * RC[i], j % 3 ? 0 : 0.1 + 0.14 * RD[i], 0.22 + 0.3 * RA[i]); }   // what was the city is ash in the dark
      for (let n = 0; n < 2500; n++) { const i = 28284 + n * 4, u0 = -60 + 136 * Math.pow(RA[n + 7], 1.1), v = 0.88 + 0.26 * RB[n + 7], at510 = u0 + 0.09 * 60 * v, stop = T.cut + 2 + (75.5 - at510) * 0.32 + 5 * RC[n + 7], u = Math.min(UB - 0.6, f < stop ? u0 + 0.09 * (f - 450) * v : u0 + 0.09 * (stop - 450) * v + 0.36 * (1 - Math.exp(-(f - stop) / 4))), bob = f < stop ? 0.05 * Math.abs(Math.sin(RD[n + 7] * 6.28 + f * 0.5)) : 0; for (let k = 0; k < 4; k++) set(B, i + k, cx(u) + (RD[n + 7] - 0.5) * 7.2, HB + (0.3 + 0.42 * k) * v + bob, -u, dark ? (k === 3 ? 0.5 : 0.3) : 1, dark ? 0.075 : 0.19); }
      const grow = outCubic(seg(f, 458, 486)); for (let j = 0; j < 6000; j++) { const i = NW + j, u = j < 2500 ? -40 + (UB + 40) * RA[i] : UB + (340 - UB) * RA[i]; if (j >= 2500 && (dark || RA[i] > grow)) continue; set(B, i, cx(u) + 0.7 + (RB[i] - 0.5) * 0.14, HB + 0.06, -u, 0.95, 0.16); }
      if (dark) {
        const len = 11 * outCubic(seg(f, 516, T.snap)), snapped = f >= T.snap, t = f - T.snap, keep = snapped ? len * (0.5 - 0.22 * (1 - Math.exp(-t / 4))) : len;
        for (let j = 0; j < 1500; j++) { const i = NW + 6000 + j, s = 11 * RA[i]; if (s > len) continue; let x = E8.x + TAN.x * s, y = E8.y + (snapped && s <= keep ? 0.5 * ring(f, T.snap, 8, 7) * (s / Math.max(0.1, keep)) : 0), z = E8.z + TAN.z * s; if (snapped && s > keep) { y -= 0.04 * t * t * (0.5 + RB[i]); x += (RC[i] - 0.5) * 0.12 * t; z += (RD[i] - 0.5) * 0.12 * t; } set(B, i, x + (RB[i] - 0.5) * 0.12, y, z, snapped && s > keep ? 0.95 * Math.exp(-t / 8) : 0.95, 0.16); }
        const tipS = snapped ? keep : len; for (let j = 0; j < 800; j++) { const i = NW + 7500 + j, a1 = RA[i] * 6.28, a2 = (RB[i] - 0.5) * 3, r = 1 + 5 * RC[i]; set(B, i, E8.x + TAN.x * tipS + Math.cos(a1) * Math.cos(a2) * r, E8.y + 0.6 + Math.sin(a2) * r * 0.6, E8.z + TAN.z * tipS + Math.sin(a1) * Math.cos(a2) * r, len > 0 ? 0.035 * (snapped ? 0.3 + 0.7 * Math.exp(-t / 3) : 1) : 0, 0.9); }   // the red haze around the end of the line
      }
    },
    cam(f) {
      const dark = f >= T.cut, e = outExpo(seg(f, 450, 474)), uc = mix(-66, -46, e) + 10 * seg(f, 474, 510), p7 = V(cx(uc) - mix(17, 23, e), HB + mix(8, 12, e), -uc), t7 = V(cx(uc + 110) + 6, HB + mix(8, 12, e) + 4, -(uc + 110)), near8 = smooth(seg(f, 515, 584)), fall = inExpo(seg(f, 584, 598));
      const pos = p7.clone().lerp(V(cx(58) - 15 + 6 * near8, HB + 7.4, -50), dark ? near8 : 0), tgt = t7.clone().lerp(V(cx(UB) + 1, HB - 1.5, -UB - 3), dark ? near8 : 0); pos.y -= 95 * fall; pos.z -= 26 * fall; tgt.y -= 170 * fall;
      return { pos, tgt, fov: 38, focus: dark ? mix(70, 30, near8) : 110, aper: dark ? 1.2 : 0.8, inv: dark ? 0 : smooth(seg(f, 449, 453)) };
    },
  };

  // ── 09 · the weight ──────────────────────────────────────────────────────────────────────────────────────────
  const P9 = 122, X9 = (x: number) => (x - 147) / P9, Y9 = (y: number) => (459 - y) / P9, upB = sample("upper", ["black"], 9000, 22), upR = sample("upper", ["red", "dred"], 8000, 25), lgB = sample("legs", ["black"], 5000, 28);
  const UNDER = [[-70, 150], [-20, 176], [40, 196], [95, 207], [125, 215], [235, 215], [262, 199], [300, 193], [340, 176], [364, 150]], under = (x: number) => { for (let k = 1; k < UNDER.length; k++) if (x <= UNDER[k][0]) return mix(UNDER[k - 1][1], UNDER[k][1], (x - UNDER[k - 1][0]) / (UNDER[k][0] - UNDER[k - 1][0])); return 150; };
  const N9 = 76, ORDER = Array.from({ length: N9 }, (_, i) => i).sort((a, b) => rnd(a, 5) - rnd(b, 5)), arrive = (j: number) => (j < 5 ? 662 + j * 3.4 : j < 25 ? 681 + (j - 5) * 1.15 : 706 + (j - 25) * 0.55), AT9 = Array.from({ length: N9 }, (_, i) => arrive(ORDER.indexOf(i))), LANDED = AT9.map((a) => a + 5).sort((a, b) => a - b);
  const FROM9 = [[-9, 1.2, 2], [9, 2, 3], [-10, 0.2, -2], [9, 0.3, -3], [6, 7, -2], [-3, 0.1, 6]];
  const sc9: Sc = {
    draw(f, B) {
      const g = f >= T.land && f < T.land + 2 ? T.land : f, sag = smooth(LANDED.filter((a) => g >= a).length / N9), press = outCubic(seg(g, T.land + 2, T.land + 5)), trem = g > 650 ? (0.35 + sag) * (1 + 1.2 * seg(g, 795, 840)) * 0.008 : 0;
      const dy = (g >= T.land + 5 ? 0.06 * ring(g, T.land + 4, 10, 7) : 0) + 0.12 * smooth(sag) + 0.012 * ring(g, 664, 8, 6) + 0.016 * ring(g, 690, 8, 6) + 0.02 * ring(g, 716, 8, 6), slabY = (g < T.land ? mix(19, 0.5, inCubic(seg(g, 616, T.land))) : mix(0.5, 0, press)) - dy;
      const rise = seg(g, 606, 632), tx = trem * Math.sin(g * 2.9), ty = trem * Math.cos(g * 3.7) - dy, glow9 = g > T.leader - 4 ? Math.exp(-(((g - T.leader - 12) / 16) ** 2)) : 0, legK = (1.53 - dy) / 1.53;
      for (let j = 0; j < 9000; j++) { const y = Y9(upB[j * 2 + 1]), e = outExpo(clamp((rise * 1.6 - y / 3.2 - 0.3 * RB[j]) / 0.5)); set(B, j, X9(upB[j * 2]) + tx, mix(y - 1.2, y + ty, e), (RA[j] - 0.5) * 0.08, 0.7 * e, 0.0095); }
      for (let j = 0; j < 8000; j++) { const i = NW + j, y = Y9(upR[j * 2 + 1]), e = outExpo(clamp((rise * 1.6 - y / 3.2 - 0.3 * RB[i]) / 0.5)); set(B, i, X9(upR[j * 2]) + tx, mix(y - 1.2, y + ty, e), (RA[i] - 0.5) * 0.08, (0.8 + 0.2 * glow9) * e, 0.011 + 0.012 * glow9); }
      for (let j = 0; j < 5000; j++) { const i = 9000 + j, e = outExpo(clamp((rise * 1.6 - 0.3 * RB[i]) / 0.5)); set(B, i, X9(lgB[j * 2]), Y9(lgB[j * 2 + 1]) * legK, (RA[i] - 0.5) * 0.08, 0.7 * e, 0.0095); }
      for (let j = 0; j < 26000; j++) { const i = 14000 + j, x = -70 + 434 * RA[i], top = j >= 24000, y = top ? 132 : mix(132, under(x), Math.pow(RB[i], 0.8)); set(B, i, X9(x), Y9(y) + slabY, (RC[i] - 0.5) * 1.9, top ? 0.7 : 0.3, top ? 0.016 : 0.012); }
      for (let n = 0; n < N9; n++) { if (g < AT9[n]) continue; const drop = 0.45 * (1 - inCubic(clamp((g - AT9[n]) / 5))), fl = Math.exp(-Math.max(0, g - AT9[n] - 5) / 5); person(B, 40000 + n * 80, 80, X9(-58 + (412 * (n + 0.5)) / N9) + (RA[n + 40] - 0.5) * 0.05, Y9(132) + slabY + drop, [-0.55, 0, 0.55][n % 3] + (RB[n + 40] - 0.5) * 0.2, 0.5 + 0.18 * RC[n + 40], 1, 0, 0.8 + 0.2 * fl, 0.0105 + 0.006 * fl); }
      if (g >= T.land) for (let j = 0; j < 2500; j++) { const i = 46080 + j, x = -70 + 434 * RA[i], u = frac(RB[i] + (g - T.land) * 0.012 * (0.5 + RC[i])), y0 = Y9(under(x)) + slabY; set(B, i, X9(x) + (RD[i] - 0.5) * 0.1, y0 - u * u * y0, (RC[i] - 0.5) * 1.6, 0.5 * (1 - u) * (0.25 + 0.75 * sag), 0.014); }   // grit falls from under it, more as more stand on it
      const tb = g - T.land - 3; for (let j = 0; j < 5400; j++) { const i = 48580 + j, x = -8 + 16 * RA[i], z = -5 + 10 * RB[i], w = tb > 0 ? Math.exp(-(((Math.hypot(x - 0.3, z) - tb * 0.28) / 0.4) ** 2)) * Math.exp(-tb / 14) : 0; set(B, i, x, 0.22 * w, z, 0.1 + 0.6 * w, 0.018); }
      const chest = [0.21, 1.32 - dy, 0]; for (let k = 0; k < 6; k++) { const hd = outCubic(seg(g, 742 + k * 2, 765 + k * 2)), tl = outCubic(seg(g, 751 + k * 2, 777 + k * 2)); for (let j = 0; j < 700; j++) { const i = NW + 8000 + k * 700 + j, u = RA[i]; if (u > hd || u < tl) continue; const w = 0.03 + 0.1 * RB[i] * (1 - u); set(B, i, mix(FROM9[k][0], chest[0], u) + (RC[i] - 0.5) * w, mix(FROM9[k][1], chest[1], u) + (RD[i] - 0.5) * w + 0.3 * Math.sin(u * Math.PI) * (k % 2 ? 1 : -0.3), mix(FROM9[k][2], chest[2], u), 0.95, 0.022 + 0.03 * clamp(1 - (hd - u) / 0.05)); } }
      dust(B, 53980, 2500, [0, 3, -2], [22, 9, 20], f, 0.2, 0.03);
    },
    cam(f) { const g = f >= T.land && f < T.land + 2 ? T.land : f, crash = outExpo(seg(g, T.land + 4, T.land + 13)), a = mix(-0.2, 0.18, smooth(seg(g, 648, 800))), D = mix(mix(30, 13.6, crash), 12.9, inOut(seg(g, 795, 842))), tgt = V(0.55 - Math.cos(a) * 2.4 * (1 - crash), mix(3.6, 2.14, crash), Math.sin(a) * 2.4 * (1 - crash)); return { pos: V(tgt.x + Math.sin(a) * D, tgt.y + 0.1, tgt.z + Math.cos(a) * D), tgt, fov: 30, focus: D, aper: 0.8 }; },
  };

  const SC = [sc1, sc2, sc3, sc4, sc5, sc6, sc7, sc9], START = [0, 60, 150, 210, 300, 362, 450, 600], HW = 5;
  const BOX: [number, number[]][] = [[60, [40, 340, 600, 590]], [150, [40, 340, 800, 660]], [210, [40, 340, 600, 590]], [300, [40, 340, 820, 670]], [362, [230, 340, 850, 600]], [450, [40, 340, 800, 680]], [600, [40, 350, 800, 520]], [900, [40, 340, 780, 590]]];
  return (f: number) => {
    let i = START.length - 1; while (i > 0 && f < START[i]) i--;
    let j = -1; if (i + 1 < SC.length && f >= START[i + 1] - HW) j = i + 1; else if (i > 0 && f < START[i] + HW) { j = i; i--; }
    const t = j < 0 ? 0 : seg(f, START[j] - HW, START[j] + HW), a = SC[i].cam(f); let c = a;
    A.a.fill(0); SC[i].draw(f, A);
    if (j < 0) { out.p.set(A.p); out.a.set(A.a); out.s.set(A.s); }
    else {   // between two scenes every grain flies from its place in one to its place in the other, each in its own time, on an arc
      Bb.a.fill(0); SC[j].draw(f, Bb); const b = SC[j].cam(f), ts = smooth(t); c = { pos: a.pos.clone().lerp(b.pos, ts), tgt: a.tgt.clone().lerp(b.tgt, ts), fov: mix(a.fov, b.fov, ts), focus: mix(a.focus, b.focus, ts), aper: mix(a.aper, b.aper, ts) + 1.2 * Math.sin(Math.PI * t), inv: mix(a.inv ?? 0, b.inv ?? 0, ts) };
      for (let k = 0; k < N; k++) { const e = smooth(clamp((t * 1.5 - 0.5 * RD[k]))), k3 = k * 3, aa = A.a[k], ba = Bb.a[k]; if (aa <= 0 && ba <= 0) { out.a[k] = 0; continue; }
        const ax = aa > 0 ? A.p[k3] : Bb.p[k3], ay = aa > 0 ? A.p[k3 + 1] : Bb.p[k3 + 1], az = aa > 0 ? A.p[k3 + 2] : Bb.p[k3 + 2], bx2 = ba > 0 ? Bb.p[k3] : ax, by = ba > 0 ? Bb.p[k3 + 1] : ay, bz2 = ba > 0 ? Bb.p[k3 + 2] : az, arc = 0.16 * Math.hypot(bx2 - ax, by - ay, bz2 - az) * Math.sin(Math.PI * e);
        out.p[k3] = mix(ax, bx2, e) + arc * Math.sin(k * 1.7); out.p[k3 + 1] = mix(ay, by, e) + arc * Math.cos(k * 2.3); out.p[k3 + 2] = mix(az, bz2, e) + arc * Math.sin(k * 0.9 + 1); out.a[k] = mix(aa, ba, e); out.s[k] = mix(aa > 0 ? A.s[k] : Bb.s[k], ba > 0 ? Bb.s[k] : A.s[k], e); }
    }
    geo.attributes.position.needsUpdate = geo.attributes.aAlpha.needsUpdate = geo.attributes.aSize.needsUpdate = true;
    cam.position.copy(c.pos); cam.fov = c.fov; cam.up.set(0, 1, 0); cam.lookAt(c.tgt); cam.updateProjectionMatrix();
    const inv = c.inv ?? 0, day = inv > 0.5, bg = cK.clone().lerp(cI, inv), u = pm.uniforms, box = BOX.find((b) => f < b[0])![1];
    u.uScale.value = H / (2 * Math.tan((c.fov * Math.PI) / 360)); u.uFocus.value = c.focus; u.uAper.value = c.aper; u.uGain.value = Math.abs(1 - 2 * inv); u.uW.value.copy(day ? cK : cI); u.uR.value.copy(cR); u.uBox.value.set(box[0], box[1], box[2], box[3]);
    pm.blendDst = pm.blendDstAlpha = day ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor;   // light adds up in the dark; in daylight the grains are ink
    scene.background = bg; R.setRenderTarget(rt); R.render(scene, cam);
    blur.uniforms.t.value = rt.texture; blur.uniforms.dir.value.set(1.6 / W, 0); pass(blur, rA); blur.uniforms.t.value = rA.texture; blur.uniforms.dir.value.set(0, 1.6 / H); pass(blur, rS);
    blur.uniforms.t.value = rS.texture; blur.uniforms.dir.value.set(5 / W, 0); pass(blur, rA); blur.uniforms.t.value = rA.texture; blur.uniforms.dir.value.set(0, 5 / H); pass(blur, rL);
    comp.uniforms.bg.value.copy(bg); comp.uniforms.glow.value = 1 - inv; comp.uniforms.vig.value = mix(0.55, 0.25, inv); pass(comp, null);
  };
};

export const FilmFX: React.FC<{ f: number }> = ({ f }) => {
  const ref = useRef<HTMLCanvasElement>(null), world = useRef<((f: number) => void) | null>(null);
  useLayoutEffect(() => { if (!world.current) world.current = build(ref.current!); world.current(f); }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />;
};
