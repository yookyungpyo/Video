import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { COL, H, W } from "./config";

/** The renderer and the lens: an HDR target with depth, then one pass that does focus, motion blur, bloom, vignette,
 *  ACES and grain. Captions are not in this picture — they are DOM, on top, and never blurred. */
export type Look = { focus: number; aperture: number; blurX: number; blurY: number; bloom: number; exposure: number; vignette: number; fade: number };
export const defaultLook = (): Look => ({ focus: 8, aperture: 0, blurX: 0, blurY: 0, bloom: 0.22, exposure: 0.95, vignette: 0.55, fade: 1 });

const QUAD = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const BRIGHT = /* glsl */ `uniform sampler2D t; uniform vec2 dir; uniform float cut; varying vec2 vUv;
vec3 s(vec2 uv) { vec3 c = texture2D(t, uv).rgb; return cut > 0.0 ? c * smoothstep(cut, cut * 2.2, max(c.r, max(c.g, c.b))) : c; }
void main() { vec3 c = s(vUv) * 0.227; c += (s(vUv + dir) + s(vUv - dir)) * 0.1945; c += (s(vUv + dir * 2.0) + s(vUv - dir * 2.0)) * 0.1216; c += (s(vUv + dir * 3.0) + s(vUv - dir * 3.0)) * 0.054; c += (s(vUv + dir * 4.0) + s(vUv - dir * 4.0)) * 0.0162; gl_FragColor = vec4(c, 1.0); }`;
const FINAL = /* glsl */ `
#include <packing>
uniform sampler2D tColor, tDepth, tBloomA, tBloomB; uniform vec2 px, mb; uniform float focus, aper, maxR, near, far, bloom, vig, grain, seed, exposure, fade; varying vec2 vUv;
float vz(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, near, far); }
float coc(float z) { return clamp(abs(1.0 / focus - 1.0 / z) * aper, 0.0, 1.0); }
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
void main() {
  vec3 acc = texture2D(tColor, vUv).rgb; float wsum = 1.0;
  if (aper > 0.0) { float zc = vz(vUv), cc = coc(zc);
    for (int i = 1; i <= 26; i++) { float fi = float(i), r = sqrt(fi / 26.0) * maxR, a = fi * 2.39996323; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * px;
      float zs = vz(uv), cs = coc(zs), w = smoothstep(r - 2.0, r + 2.0, (zs < zc ? cs : min(cs, cc)) * maxR); acc += texture2D(tColor, uv).rgb * w; wsum += w; } }
  vec3 c = acc / wsum;
  if (dot(mb, mb) > 0.5) { vec3 m = c; for (int i = 1; i <= 7; i++) { float k = float(i) / 7.0; m += texture2D(tColor, vUv + mb * px * k).rgb + texture2D(tColor, vUv - mb * px * k).rgb; } c = m / 15.0; }   // a fast move smears along its own direction
  c += bloom * (0.6 * texture2D(tBloomA, vUv).rgb + 0.9 * texture2D(tBloomB, vUv).rgb);
  vec2 d = vUv - 0.5; c *= exposure * (1.0 - vig * dot(d, d) * 1.6);
  c = aces(c); c += (hash(vUv / px) - 0.5) * grain; c *= fade;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

export class Renderer {
  gl: THREE.WebGLRenderer; scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 400); look = defaultLook();
  private rt: THREE.WebGLRenderTarget; private a: THREE.WebGLRenderTarget; private b: THREE.WebGLRenderTarget; private c: THREE.WebGLRenderTarget;
  private quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); private qs = new THREE.Scene(); private qc = new THREE.Camera(); private blur: THREE.ShaderMaterial; private fin: THREE.ShaderMaterial; private q: number;
  constructor(canvas: HTMLCanvasElement, quality = 1) {
    const q = (this.q = quality), w = Math.round(W * q), h = Math.round(H * q);
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    this.gl.setPixelRatio(1); this.gl.setSize(w, h, false); this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFSoftShadowMap; this.gl.toneMapping = THREE.NoToneMapping;
    this.scene.background = new THREE.Color(COL.bg);
    const pm = new THREE.PMREMGenerator(this.gl); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; this.scene.environmentIntensity = 0.16;   // a studio to be reflected in metal, barely a light
    const hdr = (ww: number, hh: number, depth: boolean) => new THREE.WebGLRenderTarget(ww, hh, { type: THREE.HalfFloatType, samples: depth ? 4 : 0, depthBuffer: depth, depthTexture: depth ? new THREE.DepthTexture(ww, hh) : undefined });
    this.rt = hdr(w, h, true); this.a = hdr(w >> 1, h >> 1, false); this.b = hdr(w >> 1, h >> 1, false); this.c = hdr(w >> 1, h >> 1, false);
    this.blur = new THREE.ShaderMaterial({ uniforms: { t: { value: null }, dir: { value: new THREE.Vector2() }, cut: { value: 0 } }, vertexShader: QUAD, fragmentShader: BRIGHT, depthTest: false, depthWrite: false });
    this.fin = new THREE.ShaderMaterial({ uniforms: { tColor: { value: this.rt.texture }, tDepth: { value: this.rt.depthTexture }, tBloomA: { value: this.b.texture }, tBloomB: { value: this.c.texture }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, mb: { value: new THREE.Vector2() }, focus: { value: 8 }, aper: { value: 0 }, maxR: { value: 30 * q }, near: { value: 0.05 }, far: { value: 400 }, bloom: { value: 0.5 }, vig: { value: 0.5 }, grain: { value: 0.007 }, seed: { value: 0 }, exposure: { value: 1 }, fade: { value: 1 } }, vertexShader: QUAD, fragmentShader: FINAL, depthTest: false, depthWrite: false });
    this.quad.frustumCulled = false; this.qs.add(this.quad);
  }
  private pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.gl.setRenderTarget(to); this.gl.render(this.qs, this.qc); }
  render(frame: number) {
    const L = this.look, u = this.fin.uniforms, bu = this.blur.uniforms, w = this.rt.width, h = this.rt.height;
    this.camera.updateProjectionMatrix(); u.near.value = this.camera.near; u.far.value = this.camera.far;
    this.gl.setRenderTarget(this.rt); this.gl.render(this.scene, this.camera);
    bu.t.value = this.rt.texture; bu.cut.value = 1.0; bu.dir.value.set(1.6 / w, 0); this.pass(this.blur, this.a);
    bu.t.value = this.a.texture; bu.cut.value = 0; bu.dir.value.set(0, 1.6 / h); this.pass(this.blur, this.b);
    bu.t.value = this.b.texture; bu.dir.value.set(5 / w, 0); this.pass(this.blur, this.a);
    bu.t.value = this.a.texture; bu.dir.value.set(0, 5 / h); this.pass(this.blur, this.c);
    u.focus.value = L.focus; u.aper.value = L.aperture; u.mb.value.set(L.blurX * this.q, L.blurY * this.q); u.bloom.value = L.bloom; u.exposure.value = L.exposure; u.vig.value = L.vignette; u.fade.value = L.fade; u.seed.value = (frame % 997) * 0.618;
    this.pass(this.fin, null);
  }
}
