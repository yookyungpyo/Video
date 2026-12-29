import * as THREE from "three";
import { mergeBufferGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { random } from "./surface";

// 느티나무: 줄기가 갈라지며 자라는 가지와, 잎 무리를 그린 작은 판 수백 장으로 만든다.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** 잎이 달린 잔가지 그림. 가장자리가 검게 번지지 않게 색과 투명도를 따로 그려 합친다 */
const leafTexture = (kind: "zelkova" | "box") => {
  const S = kind === "box" ? 512 : 1024, r = random(kind === "box" ? 91 : 73), a = document.createElement("canvas"), b = document.createElement("canvas"); a.width = a.height = b.width = b.height = S;
  const ca = a.getContext("2d")!, cb = b.getContext("2d")!; ca.fillStyle = "#4c6b2c"; ca.fillRect(0, 0, S, S); cb.fillStyle = "#000"; cb.fillRect(0, 0, S, S);
  const leaf = (x: number, y: number, rot: number, l: number) => {
    const w = l * (kind === "box" ? 0.55 : 0.4), g = 70 + r() * 62, col = [g * (0.62 + r() * 0.2), g, g * (0.26 + r() * 0.14)];
    for (const c of [ca, cb]) { c.save(); c.translate(x, y); c.rotate(rot); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.25, -w * 0.75, l * 0.7, -w * 0.5, l, 0); c.bezierCurveTo(l * 0.7, w * 0.5, l * 0.25, w * 0.75, 0, 0); c.fillStyle = c === ca ? `rgb(${col.map(Math.round)})` : "#fff"; c.fill();
      if (c === ca) { c.strokeStyle = "rgba(200,215,140,.35)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * 0.95, 0); c.stroke(); c.fillStyle = "rgba(0,0,0,.13)"; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.25, w * 0.75, l * 0.7, w * 0.5, l, 0); c.fill(); } c.restore(); }
  };
  // 떨기나무는 가운데에서 빽빽하게 퍼지고, 느티나무는 짧은 잔가지들이 성기게 흩어져 하늘이 비친다
  const thick = kind === "box", twigs = thick ? 26 : 17;
  for (let t = 0; t < twigs; t++) {
    const an = (t / twigs) * 6.283 + r() * (thick ? 0.5 : 2.2), len = S * (thick ? 0.2 + r() * 0.25 : 0.17 + r() * 0.13), at = thick ? 0 : S * 0.36 * Math.sqrt(r()), x = S / 2 + (thick ? (r() - 0.5) * 90 : Math.cos(an) * at * 0.7 + (r() - 0.5) * S * 0.12), y = S / 2 + (thick ? (r() - 0.5) * 90 : Math.sin(an) * at * 0.7 + (r() - 0.5) * S * 0.12), n = thick ? 7 : 8;
    if (!thick) for (const c of [ca, cb]) { c.strokeStyle = c === ca ? "#5a4a36" : "#fff"; c.lineWidth = 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(an) * len * 0.96, y + Math.sin(an) * len * 0.96); c.stroke(); }
    for (let i = 0; i < n; i++) { const u = i / n, px = x + Math.cos(an) * len * u, py = y + Math.sin(an) * len * u, side = i % 2 ? 1 : -1, l = thick ? 20 + r() * 14 : (44 + r() * 26) * (1 - 0.35 * u); leaf(px, py, an + side * (0.6 + r() * 0.5), l); if (thick && r() > 0.5) leaf(px, py, an - side * (0.3 + r()), l * 0.85); }
    if (!thick) leaf(x + Math.cos(an) * len * 0.94, y + Math.sin(an) * len * 0.94, an, 40);
  }
  const da = ca.getImageData(0, 0, S, S).data, db = cb.getImageData(0, 0, S, S).data, out = new Uint8Array(S * S * 4);
  for (let i = 0; i < out.length; i += 4) { out[i] = da[i]; out[i + 1] = da[i + 1]; out[i + 2] = da[i + 2]; out[i + 3] = db[i]; }
  const t = new THREE.DataTexture(out, S, S, THREE.RGBAFormat); t.encoding = THREE.sRGBEncoding; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
};

/** 잎 재료: 해가 뒤에서 비치면 잎이 밝게 투과되어 보인다 */
export const leafMaterial = (kind: "zelkova" | "box", color = "#ffffff") => {
  const m = new THREE.MeshStandardMaterial({ map: leafTexture(kind), color, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.62, envMapIntensity: 0.85, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace("#include <alphatest_fragment>", `{vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));diffuseColor.a*=smoothstep(.12,.4,abs(dot(fn,normalize(vViewPosition))));vec2 px=fwidth(vUv)*${kind === "box" ? 512 : 1024}.;diffuseColor.a*=1.+max(0.,log2(max(px.x,px.y)))*.28;}
#include <alphatest_fragment>`)
      .replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing ? 1.0 : - 1.0", "1.0"))
      .replace("#include <lights_physical_pars_fragment>", THREE.ShaderChunk.lights_physical_pars_fragment.replace("float dotNL = saturate( dot( geometry.normal, directLight.direction ) );", "float dn=dot(geometry.normal,directLight.direction);float dotNL=saturate(.10+.62*max(dn,0.)+.42*max(-dn,0.));").split("reflectedLight.directSpecular += irradiance *").join("reflectedLight.directSpecular += saturate(dn)*directLight.color*"));
  };
  return m;
};

const tube = (pts: THREE.Vector3[], r0: number, r1: number, seg: number, sides: number) => new THREE.CatmullRomCurve3(pts).getLength() > 0.02 ? (() => {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, 1, sides, false), p = g.attributes.position as THREE.BufferAttribute, c = new THREE.CatmullRomCurve3(pts), q = V(), o = V();
  for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const R = r0 + (r1 - r0) * Math.pow(i / seg, 0.8); for (let j = 0; j <= sides; j++) { const k = i * (sides + 1) + j; q.fromBufferAttribute(p, k).sub(o).multiplyScalar(R).add(o); p.setXYZ(k, q.x, q.y, q.z); } }
  g.deleteAttribute("uv"); return g;
})() : null;

/** 잎 판 하나하나의 자리, 크기, 방향을 모아 도형 하나로 */
const cards = (list: { p: THREE.Vector3; s: number; n: THREE.Vector3; shade: number }[], r: () => number) => {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], idx: number[] = [], e = new THREE.Euler(), a = V(), b = V();
  list.forEach(({ p, s, n, shade }, i) => {
    e.set(r() * 6.28, r() * 6.28, r() * 6.28); a.set(s / 2, 0, 0).applyEuler(e); b.set(0, s / 2, 0).applyEuler(e); const warm = 0.92 + r() * 0.16;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(p.x + a.x * u + b.x * v, p.y + a.y * u + b.y * v, p.z + a.z * u + b.z * v); nor.push(n.x, n.y, n.z); uv.push((u + 1) / 2, (v + 1) / 2); col.push(shade * warm, shade, shade * (2 - warm) * 0.95); }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
};

/** 높이 약 10m의 느티나무 한 그루 */
export const zelkova = (seed: number) => {
  const r = random(seed), wood: THREE.BufferGeometry[] = [], tips: THREE.Vector3[] = [], up = V(0, 1, 0);
  const grow = (p: THREE.Vector3, d: THREE.Vector3, len: number, rad: number, lv: number) => {
    const bend = V(r() - 0.5, 0, r() - 0.5).multiplyScalar(0.5), m = p.clone().addScaledVector(d, len * 0.5).addScaledVector(bend, len * 0.16), e = p.clone().addScaledVector(d, len).addScaledVector(up, lv ? len * 0.05 : 0);
    const t = tube([p, m, e], rad, rad * 0.62, lv < 2 ? 6 : 3, lv < 1 ? 10 : lv < 3 ? 6 : 4); if (t) wood.push(t);
    if (lv >= 2) for (let i = 1; i <= 5; i++) tips.push(p.clone().lerp(e, i / 5).add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.0)));
    if (lv >= 4) { for (let i = 0; i < 4; i++) tips.push(e.clone().add(V(r() - 0.5, r() - 0.4, r() - 0.5).multiplyScalar(1.3))); return; }
    const n = lv === 0 ? 5 : lv === 1 ? 3 : 2 + (r() > 0.45 ? 1 : 0), spin = r() * 6.28, dir = e.clone().sub(m).normalize();
    for (let i = 0; i < n; i++) { const an = spin + (i / n) * 6.283 + r() * 0.7, open = lv === 0 ? 0.52 + r() * 0.3 : 0.42 + r() * 0.36, side = V(Math.cos(an), 0, Math.sin(an)); const nd = dir.clone().multiplyScalar(Math.cos(open)).addScaledVector(side, Math.sin(open)); if (lv > 1) nd.y += 0.05; grow(e, nd.normalize(), len * (lv === 0 ? 0.92 : 0.7) * (0.85 + r() * 0.3), rad * 0.56, lv + 1); }
  };
  grow(V(), V((r() - 0.5) * 0.08, 1, (r() - 0.5) * 0.08).normalize(), 3.5, 0.19, 0);
  const c = tips.reduce((s, q) => s.add(q), V()).divideScalar(tips.length); c.y -= 0.6;
  const list = tips.filter((q) => q.y > 4.3).map((p) => { const n = p.clone().sub(c), out = n.length(); n.normalize(); n.y += 0.35; n.add(V(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.7)).normalize(); return { p, s: 0.72 + r() * 0.5, n, shade: Math.min(1.12, 0.5 + out * 0.17) }; });
  return { wood: mergeBufferGeometries(wood)!, leaves: cards(list, r) };
};
/** 원뿔 모양 화분 나무, 둥근 떨기나무, 울타리 나무 */
export const bush = (seed: number, shape: "cone" | "ball" | "hedge" | "pot", n: number, size: number) => {
  const r = random(seed);
  return cards(Array.from({ length: n }, () => {
    if (shape === "cone") { const h = r(), a = r() * 6.283, R = 0.5 * Math.pow(1 - h, 0.85) * (0.8 + r() * 0.25); return { p: V(Math.cos(a) * R, h, Math.sin(a) * R), s: size * (0.7 + r() * 0.5), n: V(Math.cos(a), 0.5, Math.sin(a)).normalize(), shade: 0.6 + r() * 0.4 }; }
    if (shape === "pot") { const a = r() * 6.283, h = r(), R = (0.1 + 0.34 * Math.sqrt(r())) * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, h * 0.8 + 0.18))), d = V(Math.cos(a), 0.45, Math.sin(a)).normalize(); return { p: V(Math.cos(a) * R, h - 0.5 + (r() - 0.5) * 0.06, Math.sin(a) * R), s: size * (0.6 + r() * 0.7), n: d, shade: 0.45 + 0.35 * h + R * 0.7 }; } // 화분: 속까지 잎이 차 있다
    if (shape === "ball") { const d = V(r() - 0.5, r() - 0.4, r() - 0.5).normalize(); return { p: d.clone().multiplyScalar(0.42 + r() * 0.1), s: size * (0.7 + r() * 0.5), n: d.setY(d.y + 0.3).normalize(), shade: 0.6 + r() * 0.45 }; }
    const top = r() < 0.55, x = r() - 0.5, z = top ? r() - 0.5 : r() < 0.5 ? -0.5 : 0.5, y = top ? 0.97 + r() * 0.08 : r(); return { p: V(x, y, z), s: size * (0.7 + r() * 0.5), n: V((r() - 0.5) * 0.6, top ? 1 : 0.5, top ? (r() - 0.5) * 0.6 : Math.sign(z)).normalize(), shade: top ? 0.8 + r() * 0.35 : 0.4 + y * 0.5 };
  }), r);
};
