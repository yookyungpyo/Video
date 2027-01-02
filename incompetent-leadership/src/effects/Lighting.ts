import * as THREE from "three";
import { COL } from "../config";

/** Materials and lights. One key from high up that throws the shadows, a rim from behind so that black cloth comes
 *  off a black room, a whisper of fill. Metal gets the studio reflection; nothing else does. */
export const ENV: { tex: THREE.Texture | null } = { tex: null };
const noise = (size: number, draw: (g: CanvasRenderingContext2D, s: number) => void) => { const c = document.createElement("canvas"); c.width = c.height = size; draw(c.getContext("2d")!, size); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** fine grit for stone and cloth */
export const GRIT = noise(256, (g, s) => { const d = g.createImageData(s, s); for (let i = 0; i < s * s; i++) { const v = 118 + r() * 70 + (r() < 0.02 ? 50 : 0); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } g.putImageData(d, 0, 0); });
/** fine lines along one axis: the brush of the steel, the reeding of a coin, the edge of a ream */
export const LINES = noise(256, (g, s) => { for (let x = 0; x < s; x++) { const v = 90 + r() * 150; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, s); } });
export const M = {
  ceramic: () => new THREE.MeshStandardMaterial({ color: "#E9E5DD", roughness: 0.62, metalness: 0 }),
  suit: (c = "#121214") => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.86, bumpMap: GRIT, bumpScale: 0.6 }); return m; },
  shoe: () => new THREE.MeshStandardMaterial({ color: "#08080A", roughness: 0.22, metalness: 0.1, envMap: ENV.tex, envMapIntensity: 0.9 }),
  red: (rough = 0.42) => new THREE.MeshPhysicalMaterial({ color: COL.red, roughness: rough, clearcoat: 0.35, clearcoatRoughness: 0.4, envMap: ENV.tex, envMapIntensity: 0.5 }),
  steel: (rot = 0) => { const t = LINES.clone(); t.repeat.set(1, 1); t.rotation = rot; t.needsUpdate = true; return new THREE.MeshPhysicalMaterial({ color: COL.silver, metalness: 1, roughness: 0.24, roughnessMap: t, anisotropy: 0.7, anisotropyRotation: rot, envMap: ENV.tex, envMapIntensity: 0.6 }); },
  stone: () => { const t = GRIT.clone(); t.repeat.set(2, 2); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ color: COL.floor, roughness: 0.84, bumpMap: t, bumpScale: 0.9, metalness: 0.05 }); },
  plastic: (c: string, rough = 0.5) => new THREE.MeshStandardMaterial({ color: c, roughness: rough }),
  paper: () => new THREE.MeshStandardMaterial({ color: "#F6F3EE", roughness: 0.92, side: THREE.DoubleSide }),
};
export const shadow = <T extends THREE.Object3D>(o: T, cast = true, recv = true) => { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = cast; m.receiveShadow = recv; } }); return o; };

export class Lights {
  key = new THREE.SpotLight(0xfff4e6, 130, 90, 0.42, 0.6, 1.6); rim = new THREE.DirectionalLight(0xcfdcff, 2.2); fill = new THREE.HemisphereLight(0x9aa4c0, 0x050506, 0.32); kick = new THREE.PointLight(0xffffff, 0, 30, 1.8);
  beam: THREE.Mesh;
  constructor(scene: THREE.Scene) {
    this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.03; this.key.shadow.radius = 5;
    // the visible shaft of the spotlight: a cone that only adds light
    this.beam = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 48, 1, true).translate(0, -0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0.1 } }, vertexShader: "varying vec2 vUv; varying vec3 vN, vV; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }", fragmentShader: "uniform float k; varying vec2 vUv; varying vec3 vN, vV; void main() { float e = pow(abs(dot(vN, vV)), 1.6); float a = k * e * pow(vUv.y, 1.4) * smoothstep(0.0, 0.25, vUv.y); gl_FragColor = vec4(vec3(1.0, 0.96, 0.9) * a, a); }" }));
    this.beam.visible = false; scene.add(this.key, this.key.target, this.rim, this.rim.target, this.fill, this.kick, this.beam);
  }
  /** point the key at `at` from `from`; the rim comes from the opposite side of the camera */
  aim(from: THREE.Vector3, at: THREE.Vector3, power = 130, angle = 0.42, rimFrom?: THREE.Vector3, rimPower = 2.2) {
    this.key.position.copy(from); this.key.target.position.copy(at); this.key.target.updateMatrixWorld(); this.key.intensity = power * 0.62;   // scenes give the key on one scale; this is where it is trimmed this.key.angle = angle;
    const d = from.distanceTo(at); this.key.shadow.camera.near = Math.max(0.5, d - 14); this.key.shadow.camera.far = d + 16; this.key.shadow.camera.updateProjectionMatrix();
    if (rimFrom) { this.rim.position.copy(rimFrom); this.rim.target.position.copy(at); this.rim.target.updateMatrixWorld(); } this.rim.intensity = rimPower;
  }
  shaft(on: boolean, from?: THREE.Vector3, at?: THREE.Vector3, radius = 3, k = 0.1) { this.beam.visible = on; if (!on || !from || !at) return; this.beam.position.copy(from); const len = from.distanceTo(at); this.beam.scale.set(radius, len, radius); this.beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), at.clone().sub(from).normalize()); (this.beam.material as THREE.ShaderMaterial).uniforms.k.value = k; }
}
