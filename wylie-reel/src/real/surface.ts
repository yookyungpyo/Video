import * as THREE from "three";

// 실사 모드의 재료. 사진을 쓰지 않고, 반복되는 잡음 무늬 한 장으로 돌, 아스팔트, 벽돌, 천의 알갱이와 얼룩을 만든다.

export const random = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const S = 1024;
/** 이음매 없이 반복되는 구름무늬 */
const cloudNoise = (base: number, octaves: number, seed: number, gain = 0.55) => {
  const out = new Float32Array(S * S), r = random(seed); let amp = 1, sum = 0;
  for (let o = 0, n = base; o < octaves; o++, n *= 2, amp *= gain) {
    const g = new Float32Array(n * n).map(() => r()); sum += amp;
    for (let y = 0; y < S; y++) { const v = (y / S) * n, j = Math.floor(v), t = v - j, ty = t * t * (3 - 2 * t), a = j * n, b = ((j + 1) % n) * n;
      for (let x = 0; x < S; x++) { const u = (x / S) * n, i = Math.floor(u), s = u - i, tx = s * s * (3 - 2 * s), i2 = (i + 1) % n; out[y * S + x] += amp * ((g[a + i] * (1 - tx) + g[a + i2] * tx) * (1 - ty) + (g[b + i] * (1 - tx) + g[b + i2] * tx) * ty); } }
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
};
/** r 알갱이, g 얼룩, b 결(가로로 긴 무늬), a 자갈 */
const detail = () => {
  const d = new Uint8Array(S * S * 4), blot = cloudNoise(5, 7, 11), fine = cloudNoise(256, 2, 23, 0.8), wide = cloudNoise(8, 6, 37), r = random(51), peb = new Float32Array(S * S).fill(9);
  for (let k = 0; k < 16000; k++) { const cx = r() * S, cy = r() * S, R = 2.2 + r() * 3.6; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const q = Math.hypot(x, y) / R; const i = ((Math.floor(cy) + y + S) % S) * S + ((Math.floor(cx) + x + S) % S); if (q < peb[i]) peb[i] = q; } }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x; d[i * 4] = 255 * Math.min(1, Math.max(0, (fine[i] - 0.5) * 1.9 + 0.5 + (r() - 0.5) * 0.35)); d[i * 4 + 1] = 255 * Math.min(1, Math.max(0, (blot[i] - 0.5) * 2.2 + 0.5)); d[i * 4 + 2] = 255 * Math.min(1, Math.max(0, (wide[((y * 6) % S) * S + (x >> 1)] - 0.5) * 2 + 0.5)); d[i * 4 + 3] = 255 * Math.min(1, Math.max(0, 1 - peb[i])); }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};
let shared: THREE.DataTexture | null = null;
export const detailMap = () => (shared ??= detail());

/** 실내등이 고르게 퍼진 빛 (x: 1층, y: 4층, z: 나머지 층)과 먼 건물의 켜진 창 */
export const FILL = { value: new THREE.Vector3() }, LAMPS = { value: 0 };
/** 지하철 계단 구멍 [x0, x1, z0, z1] */
export const PIT = [-112.88, -102.42, 13.32, 16.08];
/** 실내 그늘: 건물 안에는 하늘빛이 창 쪽에서만 들어온다. box (x0, x1, z0, z1), top 높이 */
export const ROOM = { box: new THREE.Vector4(-10.7, 10.7, -8.1, 7.0), top: 26 };

export type Look = { scale?: number; grain?: number; blot?: number; peb?: number; fiber?: number; bump?: number; rough?: number; dirt?: number; joint?: number[]; depth?: number; tint?: number; grid?: number[]; local?: boolean; lane?: boolean; hole?: boolean; through?: number; seed?: number; /** 무늬의 자리를 도형의 aQ(벽을 따라간 거리, 높이)에서 읽는다. 비스듬한 벽에도 창과 벽돌이 반듯하게 놓인다 */ flat?: boolean };
const f = (n: number) => n.toFixed(4);

/** 재료 m에 알갱이, 얼룩, 줄눈, 울퉁불퉁함을 입힌다 */
export const surface = (m: THREE.MeshStandardMaterial, o: Look) => {
  const { scale = 0.7, grain = 0.12, blot = 0.16, peb = 0, fiber = 0, bump = 0.002, rough = 0.12, dirt = 0, joint, depth = 0.004, tint = 0, grid, local = false, lane, hole, flat } = o;
  m.onBeforeCompile = (s) => {
    s.uniforms.tDetail = { value: detailMap() }; s.uniforms.uRoom = { value: ROOM.box }; s.uniforms.uFill = FILL; s.uniforms.uLamps = LAMPS;
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vQ;varying vec3 vM;varying vec3 vW;${flat ? "attribute vec3 aQ;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 q4=vec4(position,1.);vec3 n4=normal;
      #ifdef USE_INSTANCING
      q4=instanceMatrix*q4;n4=mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
      #endif
      vW=(modelMatrix*q4).xyz;${flat ? "vQ=aQ;" : local ? "vQ=q4.xyz;" : "vQ=vW;"}vM=normalize(n4);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vQ;varying vec3 vM;varying vec3 vW;uniform sampler2D tDetail;uniform vec4 uRoom;uniform vec3 uFill;uniform float uLamps;float hBump=0.,rAdd=0.,isPane=0.,isLit=0.;
      float room(vec3 w){vec2 i=smoothstep(vec2(0.),vec2(.35),min(w.xz-uRoom.xz,uRoom.yw-w.xz));float d=max(0.,uRoom.w-w.z);return (w.y<${f(ROOM.top)}&&w.y>-.02)?i.x*i.y*(.62+.2*smoothstep(1.,9.,d)):(w.y<-.02&&w.x>${f(PIT[0] - 0.3)}&&w.x<${f(PIT[1] + 0.1)}&&w.z>${f(PIT[2] - 0.3)}&&w.z<${f(PIT[3] + 0.3)})?1.-exp(w.y*.62):0.;}
      vec3 lampFill(vec3 w){vec2 i=step(uRoom.xz,w.xz)*step(w.xz,uRoom.yw+vec2(0.,1.3));return i.x*i.y*vec3(1.,.90,.77)*(w.y<4.3?uFill.x:(w.y>11.5&&w.y<15.2)?uFill.y:w.y<26.?uFill.z:0.);}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      ${hole ? `if(vW.x>${f(PIT[0])}&&vW.x<${f(PIT[1])}&&vW.z>${f(PIT[2])}&&vW.z<${f(PIT[3])})discard;` : ""}
      {vec3 a=abs(vM);vec2 p=a.y>.6?vQ.xz:(a.x>a.z?vQ.zy:vQ.xy);
      vec4 d=texture2D(tDetail,p*${f(scale)}),D=texture2D(tDetail,p*${f(scale * 0.13)}+.37);float big=texture2D(tDetail,p*.021+.11).g;
      vec3 c=diffuseColor.rgb;float near=clamp(1.25-max(fwidth(p.x),fwidth(p.y))*${f(scale * 60)},0.,1.);
      c*=1.+${f(grain)}*(d.r-.5)*2.*near+${f(blot)}*((D.g-.5)*1.3+(big-.5)*1.3)+${f(fiber)}*(d.b-.5)*2.;
      ${peb ? `c*=mix(1.,.72+.62*d.a,${f(peb)}*near);hBump+=d.a*${f(peb * bump * 2)}*near;` : ""}
      hBump+=(d.r*.5+D.g*2.)*${f(bump)}*near;rAdd=((D.g-.5)*1.4+(d.r-.5)*.5)*${f(rough)};
      ${joint ? `{vec2 sz=vec2(${f(joint[0])},${f(joint[1])});vec2 u=p/sz;vec2 fw=fwidth(u);u.x+=${f(joint[4] ?? 0.5)}*floor(u.y);vec2 id=floor(u);vec2 e=min(fract(u),1.-fract(u))*sz;
      float px=max(fwidth(p.x),fwidth(p.y)),l=smoothstep(${f(joint[2] * 0.35)},${f(joint[2])}+px*.7,min(e.x,e.y)),k=clamp(1.35-max(fw.x,fw.y)*1.7,0.,1.);
      float r=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5),r2=fract(r*57.31);
      c*=mix(1.,mix(.5,1.,l)*(1.-${f(joint[3])}*(r-.35)),k);${tint ? `c=mix(c,c*vec3(1.+${f(tint)}*(r2-.5),1.,1.-${f(tint)}*(r2-.5)),k);` : ""}hBump+=l*${f(depth)}*k*(vM.y<-.5?.12:1.);rAdd+=(1.-l)*.2*k+(r-.5)*.1*k;}` : ""}
      ${grid ? `{vec2 sz=vec2(${f(grid[0])},${f(grid[1])});vec2 u=p/sz;vec2 id=floor(u),q=fract(u),m=vec2(${f(grid[2])},${f(grid[3])});float r=fract(sin(dot(id+floor(vQ.xz*.02).x,vec2(12.98,78.23)))*43758.5);
      float w=a.y>.6?0.:smoothstep(m.x-.02,m.x+.02,q.x)*smoothstep(m.x-.02,m.x+.02,1.-q.x)*smoothstep(m.y-.02,m.y+.02,q.y)*smoothstep(.06,.1,1.-q.y);w*=step(${f(grid[4] ?? 3)},p.y);
      float bar=smoothstep(.015,.03,abs(q.x-.5));c=mix(c,mix(vec3(.05,.07,.085),vec3(.2,.22,.23),step(.62,r)*step(q.y,.35+.6*fract(r*7.)))*(.35+.65*bar),w);isPane=w*bar;isLit=w*bar*step(.5,fract(r*131.7));}` : ""}
      ${dirt ? `if(a.y<.6)c*=1.-${f(dirt)}*(1.-smoothstep(0.,1.1,vW.y+(D.g-.5)*.7))-${f(dirt * 0.5)}*smoothstep(.55,.9,texture2D(tDetail,vec2(p.x*.31,p.y*.018)).g);` : ""}
      ${lane ? "{float t=abs(mod(vW.z-18.1,3.3)-1.65)-.8;c*=1.-(.07+.12*big)*exp(-t*t*9.)-.16*smoothstep(.62,.9,texture2D(tDetail,vec2(vW.x*.03,vW.z*.11)).g);}" : ""}
      diffuseColor.rgb=max(c,vec3(0.));}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(roughnessFactor+rAdd,.06,isPane),.04,1.);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      {vec3 X=dFdx(-vViewPosition),Yy=dFdy(-vViewPosition);vec3 r1=cross(Yy,normal),r2=cross(normal,X);float det=dot(X,r1);det*=faceDirection;
      vec3 g=sign(det)*(dFdx(hBump)*r1+dFdy(hBump)*r2);normal=normalize(abs(det)*normal-g*(1.-isPane));}`)
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>\n{float k=1.-room(vW);iblIrradiance*=k;radiance*=k*(1.+isPane*.8);irradiance*=mix(1.,k,.6);irradiance+=lampFill(vW)*(.72+.28*vM.y);}`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=isLit*uLamps*vec3(1.,.72,.42);");
  };
  m.customProgramCacheKey = () => JSON.stringify(o); m.needsUpdate = true; return m;
};

/** 유리: 비스듬히 볼수록 하늘과 거리가 또렷하게 비친다. clear 0이면 거울, 1이면 맑은 유리 */
export const glassy = (m: THREE.MeshStandardMaterial, color: string, base: number, env: number, wave = 0.0012) => {
  m.color.set(color); m.metalness = 0; m.roughness = 0.03; m.envMapIntensity = env; m.opacity = base; m.transparent = true; m.depthWrite = false; m.premultipliedAlpha = true; m.emissiveIntensity = 0;
  m.onBeforeCompile = (s) => {
    s.uniforms.tDetail = { value: detailMap() };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 q4=vec4(position,1.);
      #ifdef USE_INSTANCING
      q4=instanceMatrix*q4;
      #endif
      vW=(modelMatrix*q4).xyz;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;uniform sampler2D tDetail;float wv=0.;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      {vec2 p=vec2(vW.x+vW.z,vW.y);vec2 cell=floor(p/vec2(.92,.9));vec2 r=fract(sin(vec2(dot(cell,vec2(12.98,78.23)),dot(cell,vec2(39.34,11.13))))*43758.5)-.5;vec4 w=texture2D(tDetail,p*.05);
      normal=normalize(normal+vec3((r*.022+(w.gb-.5)*.03)*${f(wave * 800)},0.));}`)
      .replace("#include <output_fragment>", `float fr=.045+.955*pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),5.);
      vec3 mir=radiance*fr*${f(env)}+reflectedLight.directSpecular;float al=saturate(diffuseColor.a+fr*.6);
      gl_FragColor=vec4(totalDiffuse*diffuseColor.a+mir+totalEmissiveRadiance*diffuseColor.a,al);`)
      .replace("#include <premultiplied_alpha_fragment>", "");
  };
  m.customProgramCacheKey = () => "glassy" + wave + env; m.needsUpdate = true; return m;
};
