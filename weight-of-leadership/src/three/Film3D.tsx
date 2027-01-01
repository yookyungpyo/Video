import React, { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { H, INK, IVORY, RED, STONE, T, W } from "../config";
import { inExpo } from "../components/kit";
import { clamp, inCubic, inOut, mix, outCubic, outExpo, ring, rnd, seg, smooth, swell } from "../motion";
import { People, V, aim, beam, card, col, flat, ribbon, show } from "./world";

/** The film in three dimensions. The same nine scenes, the same clock — but the crowds are bodies on a ground, the
 *  bridge is a bridge, and the camera really rises, follows, pulls back and falls. The leader stays what the
 *  storyboard drew: a cut-out, standing in that space like a card. Everything is a function of the frame. */
const cI = col(IVORY), cK = col(INK), cR = col(RED), TONES = [cK, cK, col("#24231F"), col("#35332E")], D0 = 35.8;   // at D0 the stage scenes show 10.8 × 19.2 units (100 px = 1)
const yawOf = (hx: number, hz: number) => Math.atan2(-hx, -hz);

const build = (canvas: HTMLCanvasElement) => {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H, false);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 4000);
  const G = Array.from({ length: 8 }, () => { const g = new THREE.Group(); scene.add(g); return g; });
  const look = (p: THREE.Vector3, t: THREE.Vector3, fov = 30) => { cam.position.copy(p); cam.fov = fov; cam.up.set(0, 1, 0); cam.lookAt(t); cam.updateProjectionMatrix(); };
  const stage = (k: number, ax: number, ay: number) => { cam.position.set(ax * (1 - 1 / k), ay * (1 - 1 / k), D0 / k); cam.rotation.set(0, 0, 0); cam.fov = 30; cam.updateProjectionMatrix(); };

  // ── 01 · the thought ─────────────────────────────────────────────────────────────────────────────────────────
  const T1 = V(-0.404, 0.742, 0), profile = card("profile", 100 / 2.7, 0, 0); profile.position.set(-5.48, 3.766, 0); G[0].add(profile);
  const curve = new THREE.CatmullRomCurve3([V(T1.x, T1.y, 0.15), V(0.4, 0.5, 0.7), V(1.1, 0.42, 1.1), V(1.75, 1.0, 1.3), V(2.8, 1.9, 1.3), V(4.4, 2.15, 1.3), V(8.5, 2.05, 1.3)]);
  const thought = new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.034, 6), new THREE.MeshBasicMaterial({ color: RED })); G[0].add(thought);
  const s1 = (f: number) => {
    const k = mix(3.1, 1, outExpo(seg(f, 10, 40))), whip = inExpo(seg(f, 52, 60)); stage(k, T1.x, T1.y); cam.rotation.y = -0.95 * whip;
    const len = f < 42 ? 0.6 * outCubic(seg(f, 26, 41)) : f < 50 ? mix(0.6, 0.16, smooth(seg(f, 42, 50))) : mix(0.16, 1, inExpo(seg(f, 50, 56)));
    thought.geometry.setDrawRange(0, Math.floor(120 * len) * 36); thought.visible = f >= 26; thought.scale.setScalar(1);
  };

  // ── 02 · the ripple ──────────────────────────────────────────────────────────────────────────────────────────
  const F2 = [66, 90, 120], RM = 27, stand = () => card("stand", 163 / 1.8, 166, 380), lead2 = stand(); G[1].add(flat(900, 900, IVORY), lead2);
  const P2 = Array.from({ length: 96 }, (_, i) => { const r = 3.2 + 21 * Math.sqrt(rnd(i, 1)), th = 0.5 + 5.3 * rnd(i, 2) + Math.PI / 2, x = r * Math.cos(th), z = r * Math.sin(th); return { x, z, r, hide: false, y0: rnd(i, 3) * 6.28, v: 0.88 + 0.26 * rnd(i, 4), hits: F2.map((s) => s + 46 * (1 - Math.cbrt(Math.max(0, 1 - r / RM)))) }; }).filter((p) => !(p.z > 2 && Math.abs(p.x) < 3.2));
  const ppl2 = new People(120); G[1].add(ppl2.group);
  const rings = F2.map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 160).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: RED, side: THREE.DoubleSide, fog: false })); m.position.y = 0.04; G[1].add(m); return m; });
  const s2 = (f: number) => {
    const z = mix(1.3, 1.05, outCubic(seg(f, 66, 88))) * mix(1, 0.8, outCubic(seg(f, 90, 116))) * mix(1, 0.74, outCubic(seg(f, 120, 142))), p = clamp((1.3 - z) / 0.68), crash = inExpo(seg(f, 142, 150));
    const pos = V(0, mix(2.3, 19, p), mix(8, 24, p)), elev = Math.atan2(pos.y - 1, pos.z); lead2.rotation.x = -elev * 0.85;
    const r3 = RM * outCubic(seg(f, F2[2], F2[2] + 46)), tgt = V(0, mix(1.2, 0, p), mix(-3, -6, p)).lerp(V(-0.94 * r3, 0, -0.34 * r3), crash); look(pos, tgt, mix(32, 3, crash));
    rings.forEach((m, i) => { const r = RM * outCubic(seg(f, F2[i], F2[i] + 46)); m.visible = f >= F2[i] && r > 0.05; m.scale.set(r, 1, r); });
    ppl2.begin();
    for (const q of P2) { if (q.hide) continue; const n = q.hits.filter((h) => f >= h).length, last = n ? q.hits[n - 1] : -99, t1 = smooth(clamp((f - q.hits[0]) / 9)), t3 = smooth(clamp((f - q.hits[2]) / 9)); ppl2.add(q.x, q.z, 1.75 * q.v, mix(mix(q.y0, yawOf(-q.x, -q.z), t1), 0, t3), 0, 0, cK, 0.28 * swell(f, last + 1, 2.5)); }
    ppl2.end();
  };

  // nobody stands half behind the caption's paper strip (x 0–700, y 352–644 on screen): whoever would is left out
  for (let f = 64; f <= 141; f += 7) { s2(f); cam.updateMatrixWorld(); for (const q of P2) { const a = V(q.x, 1.85 * q.v, q.z).project(cam), b = V(q.x, 0, q.z).project(cam); if ((a.x + 1) * 540 < 750 && (1 - b.y) * 960 > 340 && (1 - a.y) * 960 < 656) q.hide = true; } }

  // ── 03 · the decision ────────────────────────────────────────────────────────────────────────────────────────
  const F3 = V(2.04, 2.4, 0), U3 = V(0.8415, 0.5403, 0), DIR3 = V(0.8415, 0.5403, -2.6).normalize(), hand = card("hand", 100 / 3, 0, 0), fire = beam(0.05), match = beam(0.045); G[2].add(hand, fire, match);
  const s3 = (f: number) => {
    const g = f >= T.decide && f < T.decide + 2 ? T.decide : f;
    const d = (g < 174 ? mix(-1000, -34, outExpo(seg(g, 157, 174))) : g < 183 ? mix(-34, -78, smooth(seg(g, 174, 181))) : mix(-78, 0, inExpo(seg(g, 183, 186))) + 12 * ring(g, T.decide + 1, 7, 5)) / 100;
    hand.position.set(-5.7 + U3.x * d, 5.04 + U3.y * d, 0);
    const k = 1 + 0.32 * outCubic(seg(f, 189, 204)), go = inExpo(seg(f, 203, 211)); stage(k, F3.x, F3.y); cam.position.addScaledVector(DIR3, 60 * go);
    aim(fire, F3, F3.clone().addScaledVector(DIR3, 120), 0, g >= T.decide ? outExpo(seg(g, T.decide, T.decide + 5)) : 0);
    aim(match, F3.clone().addScaledVector(U3, -16), F3.clone().addScaledVector(U3, 18), f < 158 ? inExpo(seg(f, 150, 157)) : 1, 1);
  };

  // ── 04 · the movement ────────────────────────────────────────────────────────────────────────────────────────
  const DF = V(0.42, 0, -0.9075), NN = V(0.9075, 0, 0.42), P0 = V(-16, 0, 22), LEN = 125, front = (f: number) => LEN * inOut(seg(f, 222, 266)), FR = Array.from({ length: 50 }, (_, i) => front(220 + i));
  const path4 = (s: number) => P0.clone().addScaledVector(DF, s).addScaledVector(NN, 4 * Math.sin(s / 22)).setY(0.05), line4 = ribbon(Array.from({ length: 126 }, (_, i) => path4(i)), 0.24, RED);
  const P4 = Array.from({ length: 460 }, (_, i) => {
    const x = -38 + 76 * rnd(i, 1), z = -95 + 123 * rnd(i, 2), rel = V(x, 0, z).sub(P0), s = rel.dot(DF), l = rel.dot(NN) - 4 * Math.sin(s / 22), k = FR.findIndex((v) => v >= s), at = 220 + (k < 0 ? 52 : k) + Math.abs(l) / 0.95 + 7 * rnd(i, 3);
    const c = (4 / 22) * Math.cos(s / 22), aF = Math.atan2(DF.z + NN.z * c, DF.x + NN.x * c) + (rnd(i, 4) - 0.5) * 0.2;
    return { x, z, at, aF, a0: aF + 1 + 4.2 * rnd(i, 5), v0: 0.03 + 0.04 * rnd(i, 6), v1: 0.13 + 0.06 * rnd(i, 7), h: 1.75 * (0.88 + 0.24 * rnd(i, 8)), ph: 6.28 * rnd(i, 9), c: TONES[i % 4] };
  });
  const ppl4 = new People(470); G[3].add(flat(1200, 1200, IVORY), line4, ppl4.group);
  const s4 = (f: number) => {
    const t = f - 210, rise = inOut(seg(f, 262, 290)), run = t < 20 ? 0 : t < 50 ? (0.15 * (t - 20) * (t - 20)) / 60 : 0.15 * (15 + t - 50), C = V(0, 0, 6).addScaledVector(DF, run), enter = 1 - outExpo(seg(f, 209, 219));
    look(C.clone().addScaledVector(DF, -mix(7, 27, rise) - 14 * enter).addScaledVector(NN, mix(2.6, 0, rise)).setY(mix(1.9, 36, rise)), C.clone().addScaledVector(DF, mix(8, 20, rise)).setY(mix(1.2, 0, rise)), 34);
    show(line4, front(f) / LEN);
    ppl4.begin();
    for (const p of P4) { const a = Math.min(t, p.at - 210), b = Math.max(0, f - p.at), turn = smooth(b / 12), ang = mix(p.a0, p.aF, turn); ppl4.add(p.x + Math.cos(p.a0) * p.v0 * a + Math.cos(p.aF) * p.v1 * b, p.z + Math.sin(p.a0) * p.v0 * a + Math.sin(p.aF) * p.v1 * b, p.h, yawOf(Math.cos(ang), Math.sin(ang)), p.ph + (p.v0 * a + p.v1 * b) / 0.36, 0.55 + 0.45 * turn, p.c); }
    ppl4.end();
  };

  // ── 05 · the choice ──────────────────────────────────────────────────────────────────────────────────────────
  const branch = (sd: number, y = 0.02) => Array.from({ length: 61 }, (_, i) => V(sd * 44 * (i / 60) ** 2, y, -150 * (i / 60)));
  const lead5 = stand(), redL = ribbon([V(0, 0.06, 4), ...branch(-1, 0.06)], 0.17, RED), redR = ribbon([V(0, 0.06, 4), ...branch(1, 0.06)], 0.17, RED), redR2 = ribbon([V(0, 0.07, 4), ...branch(1, 0.07)], 0.36, RED);
  const shadow5 = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32).rotateX(-Math.PI / 2).scale(1, 1, 0.55).translate(0, 0.04, 4.05), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.22 }));
  G[4].add(ribbon([V(0, 0.02, 40), V(0, 0.02, 0)], 5.4, IVORY), ribbon(branch(-1), 5.4, IVORY), ribbon(branch(1), 5.4, IVORY), shadow5, redL, redR, redR2, lead5);
  const s5 = (f: number) => {
    const g = f >= 341 && f < 346 ? 341 : f, a = outCubic(seg(g, 310, 326)), b = outCubic(seg(g, 316, 334)), pick = smooth(seg(g, 334, 341)), st = seg(f, 346, T.step), land = f >= T.step ? 1 : 0, go = inExpo(seg(f, 354, 362));
    show(redL, a * (1 - pick) * 0.8); show(redR, b * 0.66); show(redR2, pick > 0 ? mix(b * 0.66, 1, pick * (land ? 1 : 0.4)) : 0);
    lead5.position.set(0.1 * (land ? 1 : st), Math.sin(Math.PI * st) * 0.1 * (1 - land), 4 - 0.55 * (land ? 1 : st));
    const th = go * 0.5; lead5.rotation.x = -0.18 * (1 - go); look(V(44 * th * th, mix(4.8, 1.6, go), mix(mix(22, 20.5, smooth(seg(g, 300, 341))), -150 * th + 3, go)), V(44 * (th + 0.12) ** 2 * go, mix(0.8, 0.6, go), mix(-10, -15 - 150 * th, go)), 32);
  };

  // ── 06 · the scale ───────────────────────────────────────────────────────────────────────────────────────────
  const X6 = (s: number) => 8 * Math.sin(s / 26 + 0.706), HW6 = (d: number) => 0.7 + 9.4 * smooth(clamp(d / 17));
  const band = (n: number, a: number, b: number, salt: number) => Array.from({ length: n }, (_, i) => ({ d: a + (b - a) * Math.pow(rnd(i, salt), 0.8), o: rnd(i, salt + 1) + rnd(i, salt + 2) - 1, v: 0.86 + 0.28 * rnd(i, salt + 3), ph: 6.28 * rnd(i, salt + 4), w: rnd(i, salt + 5) * 6.28, c: TONES[i % 4] }));
  const P6 = [...band(36, 2.7, 6.4, 11), ...band(340, 6.4, 19, 21), ...band(2700, 19, 98, 31)], ppl6 = new People(3100), lead6 = stand(), ahead = ribbon(Array.from({ length: 150 }, (_, i) => V(X6(i), 0.05, -i)), 0.16, RED);
  G[5].add(flat(3000, 3000, IVORY), ahead, ppl6.group, lead6);
  const s6 = (f: number) => {
    const e1 = outExpo(seg(f, 378, 394)), e2 = outExpo(seg(f, 396, 412)), e3 = outExpo(seg(f, 414, 434)), sL = 0.09 * (f - 360), xL = X6(sL), m3 = (a: number, b: number, c: number, d: number) => mix(mix(mix(a, b, e1), c, e2), d, e3);
    const back = m3(4.6, 9, 24, 66) * mix(1, 0.94, seg(f, 360, 378)) * mix(1, 1.05, seg(f, 436, 450)), hgt = m3(1.7, 3.6, 13, 44), pos = V(xL, hgt, -sL + back); look(pos, V(xL, mix(1.25, 0, e1), -sL + m3(-3, -6.2, -3.4, 3)), 34);
    lead6.position.set(xL, Math.abs(Math.sin(f * 0.55)) * 0.03, -sL); lead6.rotation.x = -Math.atan2(hgt - 1, back) * 0.85;
    show(ahead, sL / 149, (sL + mix(mix(30, 13, e1), 6.5, outCubic(seg(f, 412, 428))) * outCubic(seg(f, 362, 380))) / 149);
    ppl6.begin();
    for (const p of P6) { const d = p.d + 0.16 * Math.sin(f * 0.05 + p.w), s = sL - d; if (Math.abs(-s - pos.z) < 2.6 && hgt < 3) continue; ppl6.add(X6(s) + p.o * HW6(d) + 0.12 * Math.sin(f * 0.04 + p.w * 1.7), -s, 1.75 * p.v, yawOf((X6(s + 0.4) - X6(s - 0.4)) / 0.8, -1), p.ph + f * 0.55 * p.v, 1, p.c); }
    ppl6.end();
  };

  // ── 07 · the possibility / 08 · the consequence ──────────────────────────────────────────────────────────────
  const HB = 22, UB = 77, cx = (u: number) => 0.0009 * u * u, deckPts = (a: number, b: number, y: number, dx = 0) => Array.from({ length: Math.ceil((b - a) / 4) + 1 }, (_, i) => { const u = Math.min(b, a + i * 4); return V(cx(u) + dx, y, -u); });
  const near = new THREE.Group(), far = new THREE.Group(), light = new THREE.Group(), dark = new THREE.Group(); G[6].add(near, far, light, dark);
  for (const [g, a, b] of [[near, -40, UB], [far, UB, 340]] as const) {
    g.add(ribbon(deckPts(a, b, HB), 9, IVORY));
    for (const sd of [-1, 1]) g.add(ribbon(deckPts(a, b, HB - 0.9, sd * 4.5), 1.8, STONE, V(1, 0, 0)), ribbon(deckPts(a, b, HB + 0.05, sd * 4.45), 0.14, INK));
    const us = Array.from({ length: 24 }, (_, k) => 5 + 16 * k - 32).filter((u) => u >= a - 1 && u < b - 2), piers = new THREE.InstancedMesh(new THREE.BoxGeometry(9, HB - 1.8, 2.4), new THREE.MeshBasicMaterial({ color: STONE }), us.length);
    us.forEach((u, i) => piers.setMatrixAt(i, new THREE.Matrix4().makeTranslation(cx(u), (HB - 1.8) / 2, -u))); piers.frustumCulled = false; g.add(piers);
    const arch = new THREE.InstancedMesh(new THREE.BoxGeometry(8.6, 6, 13.6), new THREE.MeshBasicMaterial({ color: "#A39A89" }), us.length); us.forEach((u, i) => arch.setMatrixAt(i, new THREE.Matrix4().makeTranslation(cx(u + 8), HB - 4.8, -u - 8))); arch.frustumCulled = false; g.add(arch);
  }
  const red7a = ribbon(deckPts(-30, UB, HB + 0.07, 0.7), 0.2, RED), red7b = ribbon(deckPts(UB, 336, HB + 0.07, 0.7), 0.2, RED), sun = new THREE.Mesh(new THREE.CircleGeometry(150, 72), new THREE.MeshBasicMaterial({ color: "#FCF8F0", fog: false })); sun.position.set(cx(336) + 10, 80, -700);
  const city = new THREE.Group(); Array.from({ length: 42 }, (_, i) => { const x = (rnd(i, 7) - 0.5) * 100, z = (rnd(i, 8) - 0.5) * 50, h = 8 + 46 * Math.exp(-(x * x) / 900) * (0.4 + 0.6 * rnd(i, 9)), w = 7 + 7 * rnd(i, 10), g = new THREE.BoxGeometry(w, h, w).translate(x, h / 2, z);
    city.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: IVORY, fog: false })), new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: INK, fog: false }))); }); city.position.set(cx(336), 0, -352);
  light.add(flat(6000, 6000, IVORY), sun, city, red7b); G[6].add(red7a);
  const ext = beam(0.1), frag = beam(0.1), E = V(cx(UB) + 0.7, HB + 0.07, -UB), TAN = V(2 * 0.0009 * UB, 0, -1).normalize(); dark.add(ext, frag);
  const rubble = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: STONE }), 40); rubble.frustumCulled = false; dark.add(rubble);
  const P7 = Array.from({ length: 300 }, (_, i) => ({ u: -8 + 78 * Math.pow(rnd(i, 1), 1.15), o: (rnd(i, 2) - 0.5) * 7.4, v: 0.88 + 0.26 * rnd(i, 3), ph: 6.28 * rnd(i, 4), j: rnd(i, 5), c: TONES[i % 4] })), ppl7 = new People(300); G[6].add(ppl7.group);
  const s7 = (f: number) => {
    const isDark = f >= T.cut; far.visible = light.visible = !isDark; dark.visible = isDark; ppl7.shadow.visible = !isDark;
    const e = outExpo(seg(f, 450, 474)), uc = mix(-66, -46, e) + 10 * seg(f, 474, 510), p7 = V(cx(uc) - mix(17, 23, e), HB + mix(8, 12, e), -uc), t7 = V(cx(uc + 110) + 6, HB + mix(8, 12, e) + 4, -(uc + 110));
    const near8 = smooth(seg(f, 515, 584)), fall = inExpo(seg(f, 584, 598));
    const pos = p7.clone().lerp(V(cx(58) - 15, HB + 8, -52), isDark ? near8 : 0), tgt = t7.clone().lerp(V(cx(UB) + 1, HB - 2, -UB - 3), isDark ? near8 : 0);
    pos.y -= 95 * fall; pos.z -= 26 * fall; tgt.y -= 170 * fall; look(pos, tgt, 38);
    city.scale.y = outCubic(seg(f, 454, 488)); show(red7b, outCubic(seg(f, 458, 486)));
    ppl7.begin();
    for (const p of P7) { const at510 = p.u + 0.09 * 60 * p.v, stop = T.cut + 2 + (75.5 - at510) * 0.32 + 5 * p.j, u = f < stop ? p.u + 0.09 * (f - 450) * p.v : p.u + 0.09 * (stop - 450) * p.v + 0.36 * (1 - Math.exp(-(f - stop) / 4)); ppl7.add(cx(Math.min(u, UB - 0.6)) + p.o, -Math.min(u, UB - 0.6), 1.75 * p.v, 0, p.ph + Math.min(f, stop) * 0.55, f < stop ? 1 : Math.exp(-(f - stop) / 5), p.c, HB); }
    ppl7.end();
    if (isDark) {
      const len = 11 * outCubic(seg(f, 516, T.snap)), snapped = f >= T.snap, keep = snapped ? len * (0.5 - 0.22 * (1 - Math.exp(-(f - T.snap) / 4))) : len, tip = E.clone().addScaledVector(TAN, keep).setY(E.y + (snapped ? 0.5 * ring(f, T.snap, 8, 7) : 0));
      aim(ext, E, tip, 0, len > 0 ? 1 : 0); const t = f - T.snap, a = E.clone().addScaledVector(TAN, len * 0.62).setY(E.y - 0.05 * t * t), b = E.clone().addScaledVector(TAN, len).setY(E.y - 0.035 * t * t); aim(frag, a, b, 0, snapped && t < 14 ? 1 : 0);
      for (let i = 0; i < 40; i++) { const at = T.cut + (i < 14 ? 0 : 2 + Math.floor(66 * Math.pow(rnd(i, 11), 1.6))), tt = Math.max(0, f - at), s = i < 14 ? 0.5 + 1.1 * rnd(i, 13) : 0.18 + 0.4 * rnd(i, 13);
        rubble.setMatrixAt(i, new THREE.Matrix4().compose(V(cx(UB) + (rnd(i, 14) - 0.5) * 9 + (rnd(i, 12) - 0.5) * 0.06 * tt, HB - (i < 14 ? 0.3 + 1.6 * rnd(i, 15) : 0.2) - (i < 14 ? 0 : 0.03 * tt * tt), -UB - (i < 14 ? 0.1 + 0.7 * rnd(i, 16) : 0.3 + 0.03 * tt)), new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(i, 17) * 3 + tt * 0.1 * (i < 14 ? 0 : 1), rnd(i, 18) * 3, rnd(i, 19))), V(s * 1.4, s, s))); }
      rubble.instanceMatrix.needsUpdate = true;
    }
  };

  // ── 09 · the weight ──────────────────────────────────────────────────────────────────────────────────────────
  const X9 = (x: number) => -3.38 + 0.023 * x, Y9 = (y: number) => 4.557 - 0.023 * y, GY = -6, UNDER = [[-70, 150], [-20, 176], [40, 196], [95, 207], [125, 215], [235, 215], [262, 199], [300, 193], [340, 176], [364, 150]];
  const shp = new THREE.Shape(); shp.moveTo(X9(-70), Y9(132)); UNDER.forEach(([x, y]) => shp.lineTo(X9(x), Y9(y))); shp.lineTo(X9(364), Y9(132)); shp.closePath();
  const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: 3.6, bevelEnabled: false }).translate(0, 0, -1.8), [new THREE.MeshBasicMaterial({ color: INK }), new THREE.MeshBasicMaterial({ color: "#34322D" })]);
  const upper = card("upper", 100 / 2.3, 0, 0), legs = card("legs", 100 / 2.3, 0, 459), rig = new People(1, false), arms = [-1, 1].map((sd) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.7, 0.42).translate(0, -1.35, 0), new THREE.MeshBasicMaterial({ color: RED })); m.position.set(sd * 1.1, GY + 5.2, 0); return m; });
  const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.7 })); shade.position.set(0.2, GY + 0.02, 0);
  const N9 = 76, ORDER = Array.from({ length: N9 }, (_, i) => i).sort((a, b) => rnd(a, 5) - rnd(b, 5)), arrive = (j: number) => (j < 5 ? 662 + j * 3.4 : j < 25 ? 681 + (j - 5) * 1.15 : 706 + (j - 25) * 0.55);
  const P9 = Array.from({ length: N9 }, (_, i) => ({ x: X9(-58 + (412 * (i + 0.5)) / N9) + (rnd(i, 1) - 0.5) * 0.1, z: [-1.2, 0, 1.2][i % 3] + (rnd(i, 6) - 0.5) * 0.5, h: 1.3 + 0.45 * rnd(i, 2), at: arrive(ORDER.indexOf(i)), yaw: (rnd(i, 3) - 0.5) * 2, c: TONES[i % 4] })), LANDED = P9.map((p) => p.at + 5).sort((a, b) => a - b), ppl9 = new People(80, false);
  const back9 = Array.from({ length: 6 }, () => beam(0.06)), FROM = [V(-26, 2, 14), V(26, 4, 14), V(-30, -4, 8), V(30, -3, 8), V(22, 20, 10), V(12, -5.6, 20)], CHEST = V(0.6, -2.3, 0.2);
  G[7].add(flat(3000, 3000, IVORY, GY), shade, legs, upper, rig.group, ...arms, slab, ppl9.group, ...back9);
  const s9 = (f: number) => {
    const g = f >= T.land && f < T.land + 2 ? T.land : f, sag = LANDED.filter((a) => g >= a).length / N9, press = outCubic(seg(g, T.land + 2, T.land + 5)), rest = g >= T.land + 5;
    const fallY = g < T.land ? mix(-2300, -167, inCubic(seg(g, 616, T.land))) : mix(-167, 0, press), dy = (rest ? 15 * ring(g, T.land + 4, 10, 7) : 0) + 26 * smooth(sag) + 3 * ring(g, 664, 8, 6) + 4 * ring(g, 690, 8, 6) + 5 * ring(g, 716, 8, 6), sy = -(fallY + dy) / 100;
    const trem = g > 650 ? (0.35 + sag) * (1 + 1.2 * seg(g, 795, 840)) * 0.012 : 0, traced = g >= T.land + 5, up = smooth(seg(g, 618, 634));
    slab.position.y = sy; upper.visible = legs.visible = traced; rig.group.visible = arms[0].visible = arms[1].visible = !traced;
    upper.position.set(X9(0) + trem * Math.sin(g * 2.9), Y9(0) - dy / 100 + trem * Math.cos(g * 3.7), 0); legs.position.set(X9(0), GY, 0); legs.scale.y = 1 - dy / 400;
    rig.begin(); rig.add(0, 0, mix(6.4, 5.3, press), Math.PI, 0, 0, cR, GY, cK); rig.end(); arms.forEach((m, i) => { m.rotation.z = (i ? 1 : -1) * up * 2.95; m.position.y = GY + mix(5.2, 4.3, press); });
    const sh = seg(g, 616, T.land); shade.scale.set(mix(0.9, 5.2, sh), 1, mix(0.5, 1.9, sh)); shade.material.opacity = mix(0.25, 0.75, sh);
    ppl9.begin(); for (const p of P9) if (g >= p.at) ppl9.add(p.x, p.z, p.h, p.yaw, 0, 0, p.c, Y9(132) + sy + 0.8 * (1 - inCubic(clamp((g - p.at) / 5)))); ppl9.end();
    back9.forEach((m, i) => { const h = outCubic(seg(g, 742 + i * 2, 765 + i * 2)), t = outCubic(seg(g, 751 + i * 2, 777 + i * 2)); aim(m, FROM[i], CHEST, t, g >= T.leader - 3 && h > t ? h : t); });
    const crash = outExpo(seg(g, T.land + 4, T.land + 13)), back = smooth(seg(g, 735, 795)), into = inOut(seg(g, 795, 842)), m3 = (a: number, b: number, c: number, d: number) => mix(mix(mix(a, b, crash), c, back), d, into);
    const k = m3(0.45, 1, 0.86, 1.16), tgt = V(m3(0, 0, 0, 0.6), m3(3.78, 0, -0.4, 0), 0); look(V(tgt.x + m3(-16, 3, -4, 4), tgt.y + 2.6 / k, D0 / k), tgt, 30);
  };

  const spans: [number, number, (f: number) => void, string, [number, number] | null][] = [[0, 61, s1, IVORY, null], [59, 150, s2, IVORY, [60, 260]], [150, 211, s3, IVORY, null], [209, 301, s4, IVORY, [50, 230]], [299, 362, s5, INK, null], [362, 450, s6, IVORY, [80, 380]], [450, 600, s7, IVORY, [150, 900]], [600, 840, s9, IVORY, null]];
  return (f: number) => {
    let i = spans.length - 1; while (i > 0 && !(f >= spans[i][0] && f < spans[i][1])) i--;      // the later scene wins where two overlap
    G.forEach((g, k) => (g.visible = k === i));
    const dark = i === 6 && f >= T.cut, bg = dark ? INK : spans[i][3], fog = spans[i][4];
    scene.background = col(bg); scene.fog = fog ? new THREE.Fog(bg, dark ? 50 : fog[0], dark ? 240 : fog[1]) : null;
    spans[i][2](f); R.render(scene, cam);
  };
};

export const Film3D: React.FC<{ f: number }> = ({ f }) => {
  const ref = useRef<HTMLCanvasElement>(null), world = useRef<((f: number) => void) | null>(null);
  useLayoutEffect(() => { if (!world.current) world.current = build(ref.current!); world.current(f); }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} />;
};
