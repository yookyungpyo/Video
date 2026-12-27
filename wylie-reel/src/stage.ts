import * as THREE from "three";
import { createWylie } from "../../wylie-building/model.js";

// 두 릴스가 함께 쓰는 3D 무대: 모형을 만들고, 층별 유리와 로고 불빛을 붙인다.
export type Stage = { gl: THREE.WebGLRenderer; cam: THREE.PerspectiveCamera; w: any; cars: number[]; panes: Record<string, THREE.MeshStandardMaterial>; halo: THREE.Sprite; lamp: THREE.PointLight };

// 로고 뒤에 번지는 빛
const haloTexture = () => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!, r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(168,96,255,.95)"); r.addColorStop(0.35, "rgba(125,35,244,.4)"); r.addColorStop(1, "rgba(125,35,244,0)");
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
};
const LIT = new THREE.Color("#ffdca6"), DARK = new THREE.Color("#0b0722"), GLOW = new THREE.Color("#ffffff");

export const createStage = (canvas: HTMLCanvasElement, width: number, height: number, fov: number, opt: Record<string, unknown>): Stage => {
  (THREE as any).ColorManagement.legacyMode = false;
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1);
  gl.setSize(width, height, false);
  const w = createWylie(THREE, gl, { crowd: true, ...opt });
  const cam = new THREE.PerspectiveCamera(fov, width / height, 1, 500);
  // 창을 층마다 따로 켜고 끌 수 있게 유리 재료를 층별로 나눈다
  const panes: Stage["panes"] = {};
  for (const k of w.ORDER as string[]) for (const [m, id] of [[w.M.glass, k], [w.M.curtain, k + " 유리벽"]]) w.F[k].traverse((o: any) => {
    if (o.material === m) { o.material = panes[id] ??= m.clone(); Object.assign(o.material.userData, { floor: k, base: m }); if (opt.kit) Object.assign(o.material, { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey }); }
  });
  for (const m of w.signs) m.emissiveMap = null; // 글자 색을 프레임마다 바꾸려고 색 지도 대신 단색으로 빛낸다
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), transparent: true, depthWrite: false, toneMapped: false }));
  halo.position.set(8.8, w.Y.R + 1.75, 8.5); halo.scale.set(9, 6, 1); halo.renderOrder = 3;
  const lamp = new THREE.PointLight("#a45cff", 0, 16, 2); lamp.position.set(8.8, w.Y.R + 1.6, 10.4);
  w.F.R.add(halo, lamp);
  return { gl, cam, w, cars: w.cars.map((c: any) => c.g.position.x), panes, halo, lamp };
};

/** 켜진 로고의 빛. on: 0 꺼짐, 1 켜짐 */
export const glowSign = ({ w, halo, lamp }: Stage, on: number) => {
  (halo.material as THREE.SpriteMaterial).opacity = on * 0.34; halo.visible = on > 0.01; lamp.intensity = on * 13;
  w.signs.forEach((m: any, i: number) => m.emissive.set(i < 2 ? "#7d23f4" : "#ffffff").lerp(GLOW, Math.min(1, on) * 0.75)); // 켜진 로고는 흰빛에 가깝게
};

/** 불 꺼진 창은 어두운 유리, 켜진 창은 안이 비치는 따뜻한 유리. lit: 층 → 켜진 정도(0~1) */
export const paintPanes = ({ w, panes }: Stage, night: number, lit: (k: string) => number) => {
  for (const k in panes) {
    const p = panes[k], { base, floor } = p.userData as { base: THREE.MeshStandardMaterial; floor: string }, wall = base === w.M.curtain, l = Math.min(1, lit(floor));
    p.color.copy(base.color).lerp(DARK, night * (1 - l)); p.envMapIntensity = base.envMapIntensity;
    p.opacity = Math.min(1, base.opacity + night * (1 - l) * (wall ? 0.4 : 0.66));
    p.emissive.copy(LIT); p.emissiveIntensity = night * l * (wall ? 0.03 : 0.28);
  }
};

export const placeCamera = (cam: THREE.PerspectiveCamera, c: { az: number; el: number; d: number; x: number; y: number; z: number }) => {
  const r = c.d * Math.cos(c.el);
  cam.position.set(c.x + r * Math.sin(c.az), c.y + c.d * Math.sin(c.el), c.z + r * Math.cos(c.az));
  cam.lookAt(c.x, c.y, c.z);
};
