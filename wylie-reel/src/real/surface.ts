import * as THREE from "three";
import { SPAN, STUFF, Stuff } from "./stuff";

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
/** 유리에 또렷하게 비치는 둘레의 풍경(하늘과 거리)과 낮의 밝기 */
export const MIRROR: { value: THREE.Texture | null } = { value: null }, DAYLIGHT = { value: 1 };
/** 방향 d로 본 둘레의 풍경 */
const SEE = "vec3 see(vec3 d){return textureLod(tTown,vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5),0.).rgb;}";
/** 지하철 계단 구멍 [x0, x1, z0, z1] */
export const PIT = [-112.88, -102.42, 13.32, 16.08];
/** 실내 그늘: 건물 안에는 하늘빛이 창 쪽에서만 들어온다. box (x0, x1, z0, z1), top 높이 */
export const ROOM = { box: new THREE.Vector4(-10.7, 10.7, -8.1, 7.0), top: 26 };

/** 창이 난 벽. 한 칸은 w×h(m), 창은 그 안에서 m [옆, 아래, 위]만큼 들어온 자리에 deep(m)만큼 들어가 있다.
 *  split 창 한 칸을 나누는 유리 수, rail 가로살의 자리(0~1), bar 창틀 굵기, tint 유리색, line 창틀색, f0 정면에서 비치는 정도, blinds 블라인드가 내려온 창의 비율, room 방 하나가 차지하는 칸 수, y0 첫 층의 높이, top 창이 끝나는 높이
 *  fit: 벽이 아니라 유리 상자 하나하나에 입힐 때 유리 한 장의 폭 */
export type Wall = { w: number; h: number; m?: [number, number, number]; deep?: number; split?: number; rail?: number; bar?: number; tint?: string; line?: string; f0?: number; blinds?: number; room?: number; x0?: number; y0?: number; from?: number; top?: number; fit?: number };
export type Look = { /** 가까이서 보이는 재질 그림과 그 세기 */ stuff?: Stuff; mix?: number; relief?: number; /** 줄눈의 밝기 (0이면 검고 1이면 보이지 않는다) */ gap?: number; /** 판마다 다른 색 */ tones?: string[]; /** 판마다 조금씩 다른 기울기 */ tilt?: number; /** 닳아서 바닥이 드러난 정도와 그 색 */ worn?: [number, string]; /** 아스팔트의 땜질과 갈라진 금 */ patch?: boolean; wall?: Wall; scale?: number; grain?: number; blot?: number; peb?: number; fiber?: number; bump?: number; rough?: number; dirt?: number; joint?: number[]; depth?: number; tint?: number; grid?: number[]; local?: boolean; lane?: boolean; hole?: boolean; through?: number; seed?: number; /** 무늬의 자리를 도형의 aQ(벽을 따라간 거리, 높이)에서 읽는다. 비스듬한 벽에도 창과 벽돌이 반듯하게 놓인다 */ flat?: boolean };
const f = (n: number) => { const s = n.toFixed(4); return s[0] === "-" ? `(${s})` : s; };

/** 아스팔트: 차로를 따라 새로 깐 자리, 자른 자국의 검은 실선, 잔금 */
const PATCH = `{vec2 q=vec2(vW.x,vW.z-18.)/vec2(13.7,3.35);vec2 id=floor(q),e=min(fract(q),1.-fract(q))*vec2(13.7,3.35);float r=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5),n=(texture2D(tDetail,p*.6).g-.5)*.05;
      float on=step(r,.3),w=fract(r*7.);c*=mix(1.,.76+.42*w,on*smoothstep(.0,.03,min(e.x,e.y)+n-.02));float aa=max(fwidth(p.x),fwidth(p.y));c*=1.-on*.42*(1.-smoothstep(.018,.03+aa,abs(min(e.x,e.y)+n*.6)));
      vec4 A=texture2D(tDetail,p*.045+.13),B=texture2D(tDetail,p*.16+.6);float l=abs(A.g+.22*(B.g-.5)-.5),z=smoothstep(.45,.62,texture2D(tDetail,p*.012).g);c*=1.-.5*z*(1.-smoothstep(.0012,.0034+aa*.05,l))*clamp(1.4-aa*28.,0.,1.);
      c*=1.-.22*smoothstep(.66,.86,texture2D(tDetail,p*.07+.4).g);}`;
/** 창이 난 벽: 들어간 창, 창틀, 유리에 비친 풍경, 그 너머의 방과 블라인드 */
const windows = (o: Required<Omit<Wall, "fit">> & { fit?: number }) => {
  const c3 = (c: string) => `vec3(${new THREE.Color(c).toArray().map(f).join()})`;
  return `if(a.y<.6){vec3 T=a.x>a.z?vec3(0.,0.,1.):vec3(1.,0.,0.),N=normalize(vM),rd=normalize(vW-cameraPosition);vec3 r=vec3(dot(rd,T),rd.y,max(.06,-dot(rd,N)));vec2 px=vec2(fwidth(p.x),fwidth(p.y))*.75+1e-5;
      ${o.fit ? `vec2 S=a.x>a.z?vS.zy:vS.xy;float n=max(1.,floor(S.x/${f(o.fit)}+.5));vec2 sz=vec2(S.x/n,S.y),P=(a.x>a.z?vU.zy:vU.xy)*S;vec2 id=vec2(floor(P.x/sz.x),0.);P.y=clamp(P.y,0.,S.y-1e-3);id.x=clamp(id.x,0.,n-1.);vec2 key=id+floor(vO.xy*3.7+vO.z);` : `vec2 sz=vec2(${f(o.w)},${f(o.h)}),P=vec2(p.x-${f(o.x0)},p.y-${f(o.y0)});vec2 id=floor(P/sz);vec2 key=id+floor(a.x>a.z?vW.x*.05:vW.z*.05)*7.;`}
      vec2 q=P-id*sz,lo=vec2(${f(o.m[0])},${f(o.m[1])}),hi=sz-vec2(${f(o.m[0])},${f(o.m[2])}),sh=r.xy/r.z*${f(o.deep)};
      vec2 A=smoothstep(lo-px,lo+px,q)*(1.-smoothstep(hi-px,hi+px,q));float hole=A.x*A.y*step(${f(o.from)},p.y)*step(p.y,${f(o.top)});vec2 g=q+sh;
      vec2 B=smoothstep(lo-px,lo+px,g)*(1.-smoothstep(hi-px,hi+px,g));float pane=${o.deep ? "B.x*B.y*hole" : "hole"};vec2 z=clamp((g-lo)/(hi-lo),0.,.9999);
      float sx=z.x*${f(o.split)},w1=(hi.x-lo.x)/${f(o.split)},ex=min(fract(sx),1.-fract(sx))*w1,ey=min(g.y-lo.y,hi.y-g.y);${o.rail ? `ey=min(ey,abs(z.y-${f(o.rail)})*(hi.y-lo.y));` : ""}
      float bar=${o.bar ? `max(1.-smoothstep(${f(o.bar)}-px.x,${f(o.bar)}+px.x,ex),1.-smoothstep(${f(o.bar)}-px.y,${f(o.bar)}+px.y,ey))` : "0."};vec2 pid=vec2(key.x*${f(o.split)}+floor(sx),key.y);
      float r1=hash(pid),r2=hash(pid+17.3),r3=hash(pid+41.9),r4=hash(floor(vec2(key.x/${f(o.room)},key.y))+5.7);
      vec3 n2=normalize(N+(T*(r1-.5)+vec3(0.,1.,0.)*(r2-.5))*.03+T*(texture2D(tDetail,p*.11).g-.5)*.02),R=reflect(rd,n2);float fr=${f(o.f0)}+${f(1 - o.f0)}*pow(1.-clamp(dot(-rd,n2),0.,1.),5.);
      vec3 tint=${c3(o.tint)};vec2 rs=vec2(sz.x*${f(o.room)},sz.y);vec3 O=vec3(mod(P.x+sh.x,rs.x),g.y,0.);vec3 t3=vec3(((r.x>0.?rs.x:0.)-O.x)/(abs(r.x)<.001?.001:r.x),((r.y>0.?rs.y-.42:.0)-O.y)/(abs(r.y)<.001?.001:r.y),5.5/r.z);t3=max(t3,0.);
      float t=min(t3.x,min(t3.y,t3.z));vec3 hp=O+r*t;bool up=t==t3.y&&r.y>0.;vec3 wall=mix(vec3(.62,.60,.56),mix(vec3(.50,.44,.36),vec3(.42,.46,.50),r4),.6),ic=t==t3.y?(up?vec3(.74):vec3(.20,.18,.16)):t==t3.z?wall*.8:wall;
      vec2 lc=abs(fract(hp.xz/vec2(1.45,1.7))-.5);float lamp=up?step(lc.x,.34)*step(lc.y,.07)*step(.35,r4):0.,day=uDay*exp(-hp.z*.34)*.42,on=step(.35,r4)*(.16*uDay+uLamps*1.1);
      vec3 in0=ic*(day+on*vec3(1.,.90,.76)*.55)+lamp*(.5*uDay+uLamps*2.4)*vec3(1.,.95,.86);
      float desk=t==t3.z?step(hp.y,1.1)*step(.35,hash(vec2(floor(hp.x*1.6),key.y))):0.;in0*=1.-.55*desk;
      float yy=(hi.y-g.y)/(hi.y-lo.y),bl=step(r3,${f(o.blinds)})*step(yy,.18+.82*fract(r3*31.7));vec3 cloth=mix(vec3(.66,.65,.62),vec3(.46,.47,.48),step(.6,fract(r3*73.)))*(1.-.10*step(.5,fract(g.y*18.))*clamp(1.-px.y*30.,0.,1.));
      float gl=pane*(1.-bar);c=mix(c,c*.62,hole*(1.-pane));c=mix(c,${c3(o.line)},pane*bar);c=mix(c,mix(vec3(.012),cloth*tint*.62,bl),gl);float eave=smoothstep(0.,${f(0.05 + o.deep * 1.6)},hi.y-g.y);c*=mix(1.,.45+.55*eave,gl);
      inside=gl*(in0*tint*(1.-bl*.94)*(1.-fr)*(.6+.4*eave)+see(R)*fr*mix(vec3(1.),tint*1.5+.15,.45)*(.55+.45*eave));isGlass=gl;isPane=gl;hBump*=1.-hole;}`;
};
/** 재료 m에 알갱이, 얼룩, 줄눈, 울퉁불퉁함을 입힌다 */
export const surface = (m: THREE.MeshStandardMaterial, o: Look) => {
  const { scale = 0.7, grain = 0.12, blot = 0.16, peb = 0, fiber = 0, bump = 0.002, rough = 0.12, dirt = 0, joint, depth = 0.004, tint = 0, grid, local = false, lane, hole, flat, stuff, mix = 1, relief = 0.002, tones, tilt = 0, worn, patch, wall, gap = 0.5 } = o;
  const lin = (c: string) => new THREE.Color(c).toArray(), v3 = (c: number[]) => `vec3(${c.map(f).join()})`, base = m.color.toArray(), ratio = (c: string) => v3(lin(c).map((v, i) => v / Math.max(1e-3, base[i]))), pick = tones?.map((c, i) => (i < tones.length - 1 ? `r3<${f((i + 1) / tones.length)}?${ratio(c)}:` : ratio(c))).join("");
  const W = wall && { m: [0, 0, 0] as [number, number, number], deep: 0.12, split: 1, rail: 0, bar: 0.05, tint: "#8fb0b4", line: "#3a3d42", f0: 0.12, blinds: 0.3, room: 2, x0: 0, y0: 0, from: -1, top: 999, ...wall };
  m.onBeforeCompile = (s) => {
    s.uniforms.tDetail = { value: detailMap() }; s.uniforms.uRoom = { value: ROOM.box }; s.uniforms.uFill = FILL; s.uniforms.uLamps = LAMPS; if (stuff) s.uniforms.tStuff = STUFF[stuff]; if (wall) { s.uniforms.tTown = MIRROR; s.uniforms.uDay = DAYLIGHT; }
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vQ;varying vec3 vM;varying vec3 vW;${flat ? "attribute vec3 aQ;" : ""}${wall?.fit ? "varying vec3 vU;varying vec3 vS;varying vec3 vO;" : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 q4=vec4(position,1.);vec3 n4=normal;
      #ifdef USE_INSTANCING
      q4=instanceMatrix*q4;n4=mat3(instanceMatrix)*(normal/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
      #endif
      vW=(modelMatrix*q4).xyz;${flat ? "vQ=aQ;" : local ? "vQ=q4.xyz;" : "vQ=vW;"}vM=normalize(n4);${wall?.fit ? `vU=position+vec3(.5,0.,.5);vS=vec3(1.);vO=vec3(0.);
      #ifdef USE_INSTANCING
      vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vO=instanceMatrix[3].xyz;
      #endif` : ""}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vQ;varying vec3 vM;varying vec3 vW;uniform sampler2D tDetail;uniform vec4 uRoom;uniform vec3 uFill;uniform float uLamps;float hBump=0.,rAdd=0.,isPane=0.,isLit=0.,isGlass=0.;vec3 inside=vec3(0.),lean=vec3(0.);${stuff ? "uniform sampler2D tStuff;" : ""}${wall ? `uniform sampler2D tTown;uniform float uDay;${SEE}float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}` : ""}${wall?.fit ? "varying vec3 vU;varying vec3 vS;varying vec3 vO;" : ""}
      float room(vec3 w){vec2 i=smoothstep(vec2(0.),vec2(.35),min(w.xz-uRoom.xz,uRoom.yw-w.xz));float d=max(0.,uRoom.w-w.z);return (w.y<${f(ROOM.top)}&&w.y>-.02)?i.x*i.y*(.62+.2*smoothstep(1.,9.,d)):(w.y<-.02&&w.x>${f(PIT[0] - 0.3)}&&w.x<${f(PIT[1] + 0.1)}&&w.z>${f(PIT[2] - 0.3)}&&w.z<${f(PIT[3] + 0.3)})?1.-exp(w.y*.62):0.;}
      vec3 lampFill(vec3 w){vec2 i=step(uRoom.xz,w.xz)*step(w.xz,uRoom.yw+vec2(0.,1.3));return i.x*i.y*vec3(1.,.90,.77)*(w.y<4.3?uFill.x:(w.y>11.5&&w.y<15.2)?uFill.y:w.y<26.?uFill.z:0.);}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
      ${hole ? `if(vW.x>${f(PIT[0])}&&vW.x<${f(PIT[1])}&&vW.z>${f(PIT[2])}&&vW.z<${f(PIT[3])})discard;` : ""}
      {vec3 a=abs(vM);vec2 p=a.y>.6?vQ.xz:(a.x>a.z?vQ.zy:vQ.xy);
      vec4 d=texture2D(tDetail,p*${f(scale)}),D=texture2D(tDetail,p*${f(scale * 0.13)}+.37);float big=texture2D(tDetail,p*.021+.11).g;
      vec3 c=diffuseColor.rgb;float near=clamp(1.25-max(fwidth(p.x),fwidth(p.y))*${f(scale * 60)},0.,1.);
      c*=1.+${f(grain)}*(d.r-.5)*2.*near+${f(blot)}*((D.g-.5)*1.3+(big-.5)*1.3)+${f(fiber)}*(d.b-.5)*2.;
      ${stuff ? `{vec2 o=vec2(0.);${joint ? `{vec2 u=p/vec2(${f(joint[0])},${f(joint[1])});u.x+=${f(joint[4] ?? 0.5)}*floor(u.y);vec2 id=floor(u);o=fract(sin(vec2(dot(id,vec2(12.98,78.23)),dot(id,vec2(39.34,11.13))))*43758.5);}` : ""}
      vec4 t=texture2D(tStuff,p*${f(1 / SPAN[stuff])}+o);c*=mix(vec3(1.),t.rgb*2.,${f(mix)});hBump+=t.a*${f(relief)}*clamp(1.6-max(fwidth(p.x),fwidth(p.y))*160.,0.,1.);rAdd+=(.5-t.a)*.16;}` : ""}
      ${peb ? `c*=mix(1.,.72+.62*d.a,${f(peb)}*near);hBump+=d.a*${f(peb * bump * 2)}*near;` : ""}
      hBump+=(d.r*.5+D.g*2.)*${f(bump)}*near;rAdd=((D.g-.5)*1.4+(d.r-.5)*.5)*${f(rough)};
      ${joint ? `{vec2 sz=vec2(${f(joint[0])},${f(joint[1])});vec2 u=p/sz;vec2 fw=fwidth(u);u.x+=${f(joint[4] ?? 0.5)}*floor(u.y);vec2 id=floor(u);vec2 e=min(fract(u),1.-fract(u))*sz;
      float px=max(fwidth(p.x),fwidth(p.y)),l=smoothstep(${f(joint[2] * 0.35)},${f(joint[2])}+px*.7,min(e.x,e.y)),k=clamp(1.35-max(fw.x,fw.y)*1.7,0.,1.);
      float r=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5),r2=fract(r*57.31);
      c*=mix(1.,mix(${f(gap)},1.,l)*(1.-${f(joint[3])}*(r-.35)),k);${tones ? `{float r3=fract(r*91.73);c*=mix(vec3(1.),${pick},clamp(1.5-max(fw.x,fw.y)*1.1,0.,1.));}` : ""}${tilt ? `lean=vec3(r-.5,r2-.5,fract(r*17.3)-.5)*${f(tilt)}*k;` : ""}${tint ? `c=mix(c,c*vec3(1.+${f(tint)}*(r2-.5),1.,1.-${f(tint)}*(r2-.5)),k);` : ""}hBump+=l*${f(depth)}*k*(vM.y<-.5?.12:1.);rAdd+=(1.-l)*.2*k+(r-.5)*.1*k;}` : ""}
      ${grid ? `{vec2 sz=vec2(${f(grid[0])},${f(grid[1])});vec2 u=p/sz;vec2 id=floor(u),q=fract(u),m=vec2(${f(grid[2])},${f(grid[3])});float r=fract(sin(dot(id+floor(vQ.xz*.02).x,vec2(12.98,78.23)))*43758.5);
      float w=a.y>.6?0.:smoothstep(m.x-.02,m.x+.02,q.x)*smoothstep(m.x-.02,m.x+.02,1.-q.x)*smoothstep(m.y-.02,m.y+.02,q.y)*smoothstep(.06,.1,1.-q.y);w*=step(${f(grid[4] ?? 3)},p.y);
      float bar=smoothstep(.015,.03,abs(q.x-.5));c=mix(c,mix(vec3(.05,.07,.085),vec3(.2,.22,.23),step(.62,r)*step(q.y,.35+.6*fract(r*7.)))*(.35+.65*bar),w);isPane=w*bar;isLit=w*bar*step(.5,fract(r*131.7));}` : ""}
      ${dirt ? `if(a.y<.6)c*=1.-${f(dirt)}*(1.-smoothstep(0.,1.1,vW.y+(D.g-.5)*.7))-${f(dirt * 0.5)}*smoothstep(.55,.9,texture2D(tDetail,vec2(p.x*.31,p.y*.018)).g);` : ""}
      ${lane ? "{float t=abs(mod(vW.z-18.1,3.3)-1.65)-.8;c*=1.-(.07+.12*big)*exp(-t*t*9.)-.16*smoothstep(.62,.9,texture2D(tDetail,vec2(vW.x*.03,vW.z*.11)).g);}" : ""}
      ${patch ? PATCH : ""}${worn ? `{vec2 q=p*vec2(.9,1.1);float k=texture2D(tDetail,q*.33).g*.6+texture2D(tDetail,q*1.7+.3).r*.4,l=abs(texture2D(tDetail,p*.09+.21).g-.5);k=max(smoothstep(${f(0.72 - worn[0] * 0.4)},${f(0.8 - worn[0] * 0.4)},k),1.-smoothstep(.004,.012,l));c=mix(c,${v3(lin(worn[1]))}*(.7+.6*d.r),k*.86);rAdd+=k*.1;}` : ""}
      ${W ? windows(W) : ""}
      diffuseColor.rgb=max(c,vec3(0.));}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\nroughnessFactor=clamp(mix(roughnessFactor+rAdd,.06,isPane),.04,1.);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      {vec3 X=dFdx(-vViewPosition),Yy=dFdy(-vViewPosition);vec3 r1=cross(Yy,normal),r2=cross(normal,X);float det=dot(X,r1);det*=faceDirection;
      vec3 g=sign(det)*(dFdx(hBump)*r1+dFdy(hBump)*r2);normal=normalize(abs(det)*normal-g*(1.-isPane)${tilt ? "+(viewMatrix*vec4(lean,0.)).xyz*abs(det)" : ""});}`)
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>\n{float k=1.-room(vW);iblIrradiance*=k;radiance*=k*(1.+isPane*.8)*(1.-isGlass);irradiance*=mix(1.,k,.6);irradiance+=lampFill(vW)*(.72+.28*vM.y);}`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=inside+isLit*uLamps*vec3(1.,.72,.42);");
  };
  if (hole) m.userData.cut = true; // 미리 걸러내기(look.ts)에서 뺀다
  m.customProgramCacheKey = () => JSON.stringify(o); m.needsUpdate = true; return m;
};

/** 유리: 비스듬히 볼수록 하늘과 거리가 또렷하게 비친다. clear 0이면 거울, 1이면 맑은 유리 */
export const glassy = (m: THREE.MeshStandardMaterial, color: string, base: number, env: number, wave = 0.0012, f0 = 0.045, sharp?: [number, number, number]) => {
  m.color.set(color); m.metalness = 0; m.roughness = 0.03; m.envMapIntensity = env; m.opacity = base; m.transparent = true; m.depthWrite = false; m.premultipliedAlpha = true; m.emissiveIntensity = 0;
  m.onBeforeCompile = (s) => {
    s.uniforms.tDetail = { value: detailMap() }; if (sharp) s.uniforms.tTown = MIRROR;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", `#include <begin_vertex>
      vec4 q4=vec4(position,1.);
      #ifdef USE_INSTANCING
      q4=instanceMatrix*q4;
      #endif
      vW=(modelMatrix*q4).xyz;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;uniform sampler2D tDetail;float wv=0.,pv=1.;" + (sharp ? "uniform sampler2D tTown;" + SEE : ""))
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      {vec2 p=vec2(vW.x+vW.z,vW.y);vec2 cell=floor(p/vec2(.92,.9));vec2 r=fract(sin(vec2(dot(cell,vec2(12.98,78.23)),dot(cell,vec2(39.34,11.13))))*43758.5)-.5;vec4 w=texture2D(tDetail,p*.05);${sharp ? "pv=1.+r.x*.5;" : ""}
      normal=normalize(normal+vec3((r*.022+(w.gb-.5)*.03)*${f(wave * 800)},0.));}`)
      .replace("#include <output_fragment>", `float fr=${f(f0)}+${f(1 - f0)}*pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),5.);
      vec3 mir=${sharp ? "mix(radiance,see(reflect(normalize(vW-cameraPosition),inverseTransformDirection(normal,viewMatrix)))*pv*vec3(" + sharp.map(f).join() + "),.88)" : "radiance"}*fr*${f(env)}+reflectedLight.directSpecular;float al=saturate(diffuseColor.a+fr*.6);
      gl_FragColor=vec4(totalDiffuse*diffuseColor.a+mir+totalEmissiveRadiance*diffuseColor.a,al);`)
      .replace("#include <premultiplied_alpha_fragment>", "");
  };
  m.customProgramCacheKey = () => "glassy" + [wave, env, f0, sharp].join(); m.needsUpdate = true; return m;
};
