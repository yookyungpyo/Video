import * as THREE from "three";
import { CAM, quad } from "./sky";

// 실사 모드의 화면 처리: 넓은 밝기 범위로 그린 뒤 구석 그늘, 공기 중의 뿌연 느낌, 필름 같은 색을 입히고, 조금씩 어긋나게 여러 번 그려 겹친다.
const AIR = `varying vec2 u;uniform sampler2D tC,tD;uniform mat4 uInv;uniform vec2 uPx,uClip;uniform float uP,uTurn,uExp,uHaze,uW;uniform vec3 uFog;
float lin(float d){float z=d*2.-1.;return 2.*uClip.x*uClip.y/(uClip.y+uClip.x-z*(uClip.y-uClip.x));}
vec3 at(vec2 p){float d=texture2D(tD,p).x;vec4 v=uInv*vec4(p*2.-1.,d*2.-1.,1.);return v.xyz/v.w;}
vec3 film(vec3 x){x*=uExp;mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
void main(){vec4 c=texture2D(tC,u);float d=texture2D(tD,u).x,z=lin(d);vec3 o=c.rgb;
  if(d<.99999){
    if(z<130.){vec3 P=at(u),r=at(u+vec2(uPx.x,0.)),l=at(u-vec2(uPx.x,0.)),t=at(u+vec2(0.,uPx.y)),b=at(u-vec2(0.,uPx.y));
      vec3 X=abs(r.z-P.z)<abs(P.z-l.z)?r-P:P-l,Y=abs(t.z-P.z)<abs(P.z-b.z)?t-P:P-b;vec3 N=normalize(cross(X,Y));
      float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832+uTurn,occ=0.;
      for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,R=1.25*k*k+.03,a=an+float(i)*2.39996;vec2 q=u+vec2(cos(a),sin(a))*vec2(uPx.x/uPx.y,1.)*clamp(R*uP/z,1.5*uPx.y,.16);
        vec3 v=at(q)-P;float L=length(v);occ+=max(0.,dot(v/L,N)-.06)*smoothstep(1.9,.5,L);}
      float ao=clamp(1.-occ/12.*2.1,0.,1.);float lum=dot(o,vec3(.3,.6,.1));o*=mix(mix(ao,1.,clamp(lum*.45-.1,0.,.55)),1.,smoothstep(70.,130.,z));}
    float h=1.-exp(-max(0.,z-8.)*uHaze);o=mix(o,uFog,h);}
  gl_FragColor=vec4(film(o)*uW,uW);}`;
const OUT = `varying vec2 u;uniform sampler2D t;uniform float uSeed;
void main(){vec3 c=texture2D(t,u).rgb;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.06);c*=mix(vec3(.985,1.,1.025),vec3(1.02,1.,.975),smoothstep(.05,.7,l));
  vec2 q=u-.5;c*=1.-dot(q,q)*.26;c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
  float n=fract(sin(dot(gl_FragCoord.xy+uSeed,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(c+n*.014,1.);}`;

export const createLook = (gl: THREE.WebGLRenderer, w: number, h: number, half = false) => { // half: 휴대폰 GPU도 겹쳐 그릴 수 있는 형식
  const pic = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); pic.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  const sum = new THREE.WebGLRenderTarget(w, h, { type: half ? THREE.HalfFloatType : THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const U = { tC: { value: pic.texture }, tD: { value: pic.depthTexture }, uInv: { value: new THREE.Matrix4() }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) }, uClip: { value: new THREE.Vector2() }, uP: { value: 1 }, uTurn: { value: 0 }, uExp: { value: 1 }, uHaze: { value: 0.0018 }, uFog: { value: new THREE.Vector3() }, uW: { value: 1 } }, O = { t: { value: sum.texture }, uSeed: { value: 0 } };
  const air = quad(AIR, U), out = quad(OUT, O), m = (air.children[0] as THREE.Mesh).material as THREE.ShaderMaterial; m.transparent = true; m.blending = THREE.CustomBlending; m.blendSrc = m.blendDst = THREE.OneFactor; m.blendEquation = THREE.AddEquation;
  // 가려질 면을 먼저 걸러낸다: 불투명한 것들의 깊이만 그려 두면, 무거운 재질 계산을 보이는 면에서만 한다. 그림은 달라지지 않는다
  // 구멍을 뚫어 그리는 재질(userData.cut)은 빼고, 앞면만 보이는 판은 앞면만 그린다. 그러지 않으면 구멍 너머가 검게 막힌다
  const only = [THREE.FrontSide, THREE.DoubleSide].map((side) => new THREE.MeshBasicMaterial({ colorWrite: false, side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 })), HARD = 9; let marked: THREE.Scene | null = null;
  const solid = (k: THREE.Material) => !k.transparent && !k.alphaTest && k.depthWrite && k.side !== THREE.BackSide && !k.userData.cut && !(k as THREE.ShaderMaterial).isShaderMaterial;
  const mark = (scene: THREE.Scene) => { marked = scene; scene.traverse((o) => { const m = (o as THREE.Mesh).material; if (!m || !(o as THREE.Mesh).isMesh) return; const l = Array.isArray(m) ? m : [m]; if (l.every(solid)) o.layers.enable(HARD + (l.every((k) => k.side === THREE.DoubleSide) ? 1 : 0)); }); };
  const deep = (scene: THREE.Scene, cam: THREE.PerspectiveCamera) => { const n = gl.shadowMap.needsUpdate, l = cam.layers.mask, bg = scene.background; gl.shadowMap.needsUpdate = false; scene.background = null; only.forEach((m, i) => { cam.layers.set(HARD + i); scene.overrideMaterial = m; gl.render(scene, cam); }); scene.overrideMaterial = null; scene.background = bg; cam.layers.mask = l; gl.shadowMap.needsUpdate = n; };
  /** 화면을 samples번 어긋나게 그려 gl 캔버스에 완성한다 */
  return (scene: THREE.Scene, cam: THREE.PerspectiveCamera, samples: number, exposure: number, haze: number, fog: THREE.Vector3, seed: number) => {
    gl.toneMapping = THREE.NoToneMapping; gl.autoClear = false; gl.setRenderTarget(sum); gl.setClearColor(0, 0); gl.clear();
    for (let i = 0; i < samples; i++) {
      cam.setViewOffset(w, h, ((i + 0.5) / samples - 0.5) * 1.15, ((((i * 0.618034) % 1) + 0.5 / samples) % 1 - 0.5) * 1.15, w, h);
      gl.setRenderTarget(pic); gl.clear(); if (!half) { if (marked !== scene) mark(scene); deep(scene, cam); } gl.render(scene, cam);
      U.uInv.value.copy(cam.projectionMatrixInverse); U.uClip.value.set(cam.near, cam.far); U.uP.value = 0.5 / Math.tan((cam.fov * Math.PI) / 360); U.uTurn.value = i * 2.4; U.uExp.value = exposure; U.uHaze.value = haze; U.uFog.value.copy(fog); U.uW.value = 1 / samples;
      gl.setRenderTarget(sum); gl.render(air, CAM);
    }
    cam.clearViewOffset(); O.uSeed.value = seed % 97; gl.setRenderTarget(null); gl.clear(); gl.render(out, CAM);
  };
};
