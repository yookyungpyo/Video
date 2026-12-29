import * as THREE from "three";
import { DAYLIGHT, MIRROR } from "./surface";

// 하늘: 구름 모양은 한 번만 그려 두고, 해의 높이와 색만 바꿔 낮, 노을, 저녁, 아침을 만든다. 배경과 유리 반사에 함께 쓴다.
const quad = (frag: string, uniforms: Record<string, THREE.IUniform>) => {
  const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ uniforms, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: frag, depthTest: false, depthWrite: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return s;
};
const CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

/** 시간대: sun 해의 방향, beam 햇빛 색과 세기, zenith/middle/horizon 하늘색, warm 해 쪽 지평선 색, lit/shade 구름의 밝은 면과 그늘, world 둘레 건물의 밝기, lamp 켜진 불, exposure 노출 */
export type Hour = { sun: [number, number, number]; beam: string; power: number; zenith: number[]; middle: number[]; horizon: number[]; warm: number[]; lit: number[]; shade: number[]; world: number; lamp: number; exposure: number; haze: number[] };
const KEYS = ["zenith", "middle", "horizon", "warm", "lit", "shade", "haze"] as const, NUMS = ["power", "world", "lamp", "exposure"] as const;
export type Now = { sun: THREE.Vector3; beam: THREE.Color } & Record<(typeof KEYS)[number], THREE.Vector3> & Record<(typeof NUMS)[number], number>;
/** 두 시간대 사이 */
export const between = (a: Hour, b: Hour, t: number): Now => {
  const v = (p: number[], q: number[]) => new THREE.Vector3(...p).lerp(new THREE.Vector3(...q), t);
  const o: any = { sun: v([...new THREE.Vector3(...a.sun).normalize().toArray()], [...new THREE.Vector3(...b.sun).normalize().toArray()]).normalize(), beam: new THREE.Color(a.beam).lerp(new THREE.Color(b.beam), t) };
  for (const k of KEYS) o[k] = v(a[k], b[k]); for (const k of NUMS) o[k] = a[k] + (b[k] - a[k]) * t; return o;
};

const NOISE = `float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*91.7);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<8;i++){s+=a*n(p);p=m*p*2.03+3.1;a*=.5;}return s;}`;
// 구름의 두께와, 두 방향으로 조금 옮겼을 때의 두께 차이(볕이 드는 면을 구하려고)
const CLOUD = `varying vec2 u;${NOISE}
float dens(vec2 p){return fbm(p*.55+vec2(4.2,1.7))*.70+fbm(p*2.1)*.35;}
void main(){float az=(u.x-.5)*6.2831853,el=(u.y-.5)*3.1415927;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));vec2 p=d.xz/(max(d.y,0.)+.16)*1.15+vec2(7.3,2.1);
  float b=dens(p);gl_FragColor=vec4(b,dens(p+vec2(.08,0.))-b,dens(p+vec2(0.,.08))-b,1.);}`;
const PAINT = `uniform sampler2D tCloud;uniform vec3 uSun,uZen,uMid,uHor,uWarm,uLit,uShade;uniform float uGlow;
vec3 heaven(vec3 d,vec2 e){float y=max(d.y,0.),mu=max(dot(d,uSun),0.),side=max(dot(normalize(d.xz+1e-4),normalize(uSun.xz)),0.);
  vec3 low=mix(uHor,uWarm,pow(side,2.)*.85+.15*(1.-smoothstep(.0,.5,uSun.y))*(1.-side)),c=mix(low,uMid,smoothstep(0.,.30,y));c=mix(c,uZen,smoothstep(.25,1.,y));
  c+=uWarm*uGlow*(.10*pow(mu,8.)+.30*pow(mu,90.));
  vec4 q=textureLod(tCloud,e,0.);float b=q.x,k=smoothstep(.49,.62,b),s=clamp(.62-dot(q.yz,normalize(uSun.xz))*9.-smoothstep(.58,.80,b)*.45,0.,1.);
  vec3 cl=mix(uShade,uLit,s)+uWarm*uGlow*pow(mu,6.)*.16;c=mix(c,cl,k*smoothstep(.0,.13,y)*.92);return mix(c,low*1.02,exp(-y*20.)*.7);}`;
const TOWN = `varying vec2 u;uniform float uWorld,uLamp;${NOISE}${PAINT}
void main(){float az=(u.x-.5)*6.2831853,el=(u.y-.5)*3.1415927;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az)),c=heaven(d,u);
  float s=az*9.,i=floor(s),r=h(vec2(i,3.)),top=.10+.30*r*r+.05*sin(i*1.7),w=fract(s);vec3 b=mix(vec3(.36,.37,.40),vec3(.62,.60,.56),h(vec2(i,9.)));
  vec2 gc=vec2(w*7.,el*46.),g=fract(gc);float win=step(.3,g.x)*step(.42,g.y);b*=1.-win*.55;b=b*uWorld+win*step(.55,h(floor(gc)+i*7.))*vec3(1.,.74,.44)*uLamp*.55;
  if(el<top&&el>-.02)c=mix(b,uHor,.16);
  float tr=.075+.05*fbm(vec2(az*16.,1.))+.03*sin(az*21.);if(el<tr)c=mix(vec3(.07,.11,.045),vec3(.17,.24,.09),fbm(vec2(az*50.,el*60.)))*uWorld;
  if(el<-.02)c=mix(vec3(.23,.23,.235),vec3(.40,.39,.38),smoothstep(-.1,-.7,el))*uWorld;
  gl_FragColor=vec4(c,1.);}`;

export const makeSky = (gl: THREE.WebGLRenderer) => {
  const target = (w: number) => new THREE.WebGLRenderTarget(w, w / 2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
  const cloud = target(4096); gl.setRenderTarget(cloud); gl.render(quad(CLOUD, {}), CAM); gl.setRenderTarget(null);
  const U = { tCloud: { value: cloud.texture }, uSun: { value: new THREE.Vector3() }, uZen: { value: new THREE.Vector3() }, uMid: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uWarm: { value: new THREE.Vector3() }, uLit: { value: new THREE.Vector3() }, uShade: { value: new THREE.Vector3() }, uGlow: { value: 1 }, uWorld: { value: 1 }, uLamp: { value: 0 } };
  const town = target(1024), clear = target(2048), scene = quad(TOWN, U), pm = new THREE.PMREMGenerator(gl); town.texture.mapping = THREE.EquirectangularReflectionMapping; let env: THREE.WebGLRenderTarget | undefined, last = ""; MIRROR.value = clear.texture;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(440, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;uniform float uWorld;${PAINT}void main(){vec3 n=normalize(d);vec2 e=vec2(atan(n.z,n.x)/6.2831853+.5,asin(clamp(n.y,-1.,1.))/3.1415927+.5);vec3 c=heaven(n,e);if(n.y<0.)c=mix(c,vec3(.42,.41,.40)*uWorld,smoothstep(-.06,-.3,n.y));gl_FragColor=vec4(c*1.05,1.);}` }));
  dome.renderOrder = -10; dome.frustumCulled = false;
  /** 지금 시간으로 하늘을 맞추고, 유리와 그늘에 쓰는 둘레 빛을 돌려준다. 시간이 그대로면 다시 그리지 않는다 */
  const set = (n: Now) => {
    U.uSun.value.copy(n.sun); U.uZen.value.copy(n.zenith); U.uMid.value.copy(n.middle); U.uHor.value.copy(n.horizon); U.uWarm.value.copy(n.warm); U.uLit.value.copy(n.lit); U.uShade.value.copy(n.shade); U.uWorld.value = n.world; U.uLamp.value = n.lamp; DAYLIGHT.value = n.world;
    const key = [n.sun, n.zenith, n.horizon, n.lit].map((v) => v.toArray().map((x) => x.toFixed(4))).join(); if (key === last && env) return env.texture; last = key;
    const auto = gl.autoClear; gl.autoClear = true; gl.setRenderTarget(town); gl.render(scene, CAM); gl.setRenderTarget(clear); gl.render(scene, CAM); gl.setRenderTarget(null); env = (pm as any).fromEquirectangular(town.texture, env ?? null) as THREE.WebGLRenderTarget; gl.autoClear = auto; return env.texture;
  };
  return { dome, set };
};
export { quad, CAM };
