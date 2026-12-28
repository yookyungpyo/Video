import * as THREE from "three";
import { Wall } from "./bag";

// 가게 유리: 유리 한 장만 그리고, 눈길이 유리를 지나 가게 안의 벽, 천장, 진열대 어디에 닿는지 계산해 안쪽을 그린다. 옆으로 지나가면 안이 깊이 있게 움직인다.
export const INDOOR = { value: 1 }; // 가게 안의 밝기
const GLSL = `
float h1(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
vec3 goods(vec2 c,float s){float a=h1(c+s),b=h1(c+s+3.7);vec3 k=mix(vec3(.62,.58,.5),vec3(.13,.12,.12),step(.6,a));k=mix(k,vec3(.55,.2,.12),step(.84,a));k=mix(k,vec3(.16,.27,.3),step(.93,a));return k*(.6+.7*b);}
vec3 inside(vec2 q,vec3 rd){float W=vC.x,H=vC.y,s=floor(vC.z+.5),D=3.2+2.6*h1(vec2(s,1.));rd.z=max(rd.z,.02);
  vec3 t=vec3(((rd.x>0.?W:0.)-q.x)/(abs(rd.x)<1e-4?1e-4:rd.x),((rd.y>0.?H:0.)-q.y)/(abs(rd.y)<1e-4?1e-4:rd.y),D/rd.z);float m=min(t.x,min(t.y,t.z));vec3 p=vec3(q,0.)+rd*m,c;
  float k=h1(vec2(s,2.));vec3 paint=k<.35?vec3(.72,.69,.63):k<.6?vec3(.42,.3,.2):k<.8?vec3(.55,.53,.5):vec3(.16,.16,.17);
  float day=exp(-p.z*.42)*.55,lamp=.5+.5*smoothstep(0.,H,p.y);
  if(m==t.y&&rd.y>0.){vec2 g=abs(fract(vec2(p.x/1.3,p.z/1.2))-.5);c=vec3(.6,.58,.55)*.55+vec3(5.,4.3,3.3)*smoothstep(.09,.05,length(g*vec2(1.3,1.2)));}
  else if(m==t.y){c=(k<.6?vec3(.34,.25,.17):vec3(.3,.3,.3))*(.7+.3*h1(floor(vec2(p.x*7.,p.z*.8))))*(lamp*.6+day);}
  else{float u=m==t.z?p.x:p.z+W,a=h1(vec2(floor(u/2.1),s)),x=fract(u/2.1);c=paint*(.94+.06*h1(floor(vec2(u*3.,p.y*3.))));
    if(a<.3){vec2 cell=vec2(floor(u/.3),floor(p.y/.55)),f=vec2(fract(u/.3),fract(p.y/.55));float on=step(.06,x)*step(x,.94)*step(.3,p.y)*step(p.y,2.);float item=step(f.y,.3+.45*h1(cell+s))*step(.16,f.x)*step(.07,f.y)*step(.35,h1(cell+s+9.));c=mix(c,mix(paint*.62,goods(cell,s),item*.8),on);c=mix(c,vec3(.36,.29,.2),on*step(f.y,.06));}
    else if(a<.5){float on=step(.2,x)*step(x,.8)*step(1.05,p.y)*step(p.y,1.95);c=mix(c,mix(vec3(.5,.47,.4),goods(vec2(floor(u/2.1),1.),s),step(.27,x)*step(x,.73)*step(1.15,p.y)*step(p.y,1.85)),on);}
    else if(a<.68){float on=step(.1,x)*step(x,.9)*step(.75,p.y)*step(p.y,1.65);c=mix(c,goods(vec2(floor(u/.09),2.),s)*(.75+.35*sin(u*70.)),on*step(.3,h1(vec2(floor(u/.55),s+4.))));}
    c*=lamp+day;}
  float z=1.5+.5*k;vec3 r=vec3(q,0.)+rd*(z/rd.z);if(z/rd.z<m&&r.y>0.){float b=floor(r.x/1.5),o=h1(vec2(b,s+5.)),x=fract(r.x/1.5);float tall=o<.45?0.:.78+.35*h1(vec2(b,s));if(r.y<tall&&x>.1&&x<.9){c=mix(vec3(.36,.27,.18),goods(vec2(b,floor(r.y/.3)),s),step(.8,o))*(.75+.25*step(.05,tall-r.y))*(lamp*.55+day);}}
  return c;}`;
let shared: THREE.MeshStandardMaterial | undefined;
export const roomGlass = () => {
  if (shared) return shared; const m = (shared = new THREE.MeshStandardMaterial({ color: "#050607", roughness: 0.04, metalness: 0, envMapIntensity: 1.2 }));
  m.onBeforeCompile = (s) => {
    s.uniforms.uIn = INDOOR;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aP;attribute vec3 aC,aT;varying vec2 vP;varying vec3 vC,vT,vN,vE;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=aP;vC=aC;vT=aT;vN=normal;vE=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vP;varying vec3 vC,vT,vN,vE;uniform float uIn;${GLSL}`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n{vec3 e=normalize(vE);vec3 rd=vec3(dot(e,vT),e.y,-dot(e,vN));float fr=.04+.96*pow(1.-clamp(rd.z,0.,1.),5.);totalEmissiveRadiance+=inside(vP,rd)*uIn*(1.-fr);}");
  };
  return m;
};
/** 유리 여러 장을 도형 하나로 모은다 */
export const createRooms = () => {
  const p: number[] = [], n: number[] = [], a: number[] = [], c: number[] = [], t: number[] = [];
  return {
    /** 벽 w의 u0~u1에 있는 유리. 가게 전체는 s0~s1 */
    pane: (w: Wall, u0: number, u1: number, y0: number, y1: number, d: number, s0: number, s1: number, H: number, seed: number) => {
      const v = (u: number, y: number) => { p.push(w.o[0] + w.t[0] * u + w.n[0] * d, y, w.o[1] + w.t[1] * u + w.n[1] * d); n.push(w.n[0], 0, w.n[1]); a.push(u - s0, y); c.push(s1 - s0, H, seed); t.push(w.t[0], 0, w.t[1]); };
      for (const [u, y] of [[u0, y0], [u1, y1], [u1, y0], [u0, y0], [u0, y1], [u1, y1]]) v(u, y);
    },
    done: (g: THREE.Object3D) => { const b = new THREE.BufferGeometry(); for (const [k, v, s] of [["position", p, 3], ["normal", n, 3], ["aP", a, 2], ["aC", c, 3], ["aT", t, 3]] as [string, number[], number][]) b.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); const o = new THREE.Mesh(b, roomGlass()); o.receiveShadow = true; g.add(o); },
  };
};
