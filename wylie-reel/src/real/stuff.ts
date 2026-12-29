import * as THREE from "three";
import { CAM, quad } from "./sky";

// 재질 그림: 아스팔트의 자갈, 화강석의 결정, 콘크리트의 기공을 GPU로 한 번 그려 두고 되풀이해 쓴다. 사진 파일은 쓰지 않는다.
// rgb: 평균이 0.5인 색의 얼룩(두 배로 곱한다), a: 높이
const SIDE = 2048;
export type Stuff = "asphalt" | "granite" | "concrete";
/** 한 장이 덮는 크기(m) */
export const SPAN: Record<Stuff, number> = { asphalt: 1.7, granite: 0.9, concrete: 1.6 };
export const STUFF: Record<Stuff, { value: THREE.Texture | null }> = { asphalt: { value: null }, granite: { value: null }, concrete: { value: null } };

const HEAD = `varying vec2 u;
uvec3 pcg(uvec3 v){v=v*1664525u+1013904223u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;v^=v>>16u;v.x+=v.y*v.z;v.y+=v.z*v.x;v.z+=v.x*v.y;return v;}
vec3 h3(ivec2 c,int n,int s){c=ivec2(((c.x%n)+n)%n,((c.y%n)+n)%n);return vec3(pcg(uvec3(uint(c.x),uint(c.y),uint(s))))/4294967295.;}
float noise(vec2 p,int n,int s){p*=float(n);ivec2 i=ivec2(floor(p));vec2 f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h3(i,n,s).x,h3(i+ivec2(1,0),n,s).x,f.x),mix(h3(i+ivec2(0,1),n,s).x,h3(i+ivec2(1,1),n,s).x,f.x),f.y);}
float fbm(vec2 p,int n,int s,int o){float a=.5,v=0.,t=0.;for(int i=0;i<o;i++){v+=a*noise(p,n,s+i);t+=a;a*=.55;n*=2;}return v/t;}
/** 가까운 알갱이: x 거리, y 둘째 거리, zw 알갱이의 난수 */
vec4 cell(vec2 p,int n,int s){p*=float(n);ivec2 i=ivec2(floor(p));vec2 f=fract(p);float a=9.,b=9.;vec2 id=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 r=h3(i+ivec2(x,y),n,s);float d=length(vec2(float(x),float(y))+.15+.7*r.xy-f);if(d<a){b=a;a=d;id=vec2(r.z,fract(r.x*57.3+r.y*91.1));}else if(d<b)b=d;}return vec4(a,b,id);}`;
const DRAW: Record<Stuff, string> = {
  // 검은 역청에 박힌 크고 작은 자갈. 닳은 윗면이 밝다
  asphalt: `void main(){vec4 a=cell(u,125,1),b=cell(u,300,2);float w=fbm(u,6,7,5),g=noise(u,900,12);
    float A=(1.-smoothstep(.30+.26*a.w,.42+.26*a.w,a.x))*step(.22,a.z),B=(1.-smoothstep(.38,.56,b.x))*step(.3,b.z);
    vec3 c=vec3(.30+.09*g);float t=fract(a.z*7.7),q=fract(b.z*9.1);
    vec3 S=mix(vec3(.40,.40,.41),vec3(.62,.61,.59),t);S=mix(S,vec3(.80,.78,.74),step(.93,fract(t*13.)));S=mix(S,vec3(.54,.45,.38),step(.92,fract(t*29.)));
    vec3 s=mix(vec3(.36),vec3(.62,.61,.60),q);c=mix(c,s,B*.85);c=mix(c,S,A);c*=.80+.40*w;c*=.96+.10*g;
    gl_FragColor=vec4(c*1.02,clamp(.18+.40*A*(1.-a.x)+.24*B*(1.-A)+.14*w,0.,1.));}`,
  // 장석(밝음), 석영(회색), 흑운모(검은 점)
  granite: `void main(){vec4 a=cell(u,135,21),b=cell(u,330,22);float w=fbm(u,5,31,5),v=fbm(u+.31,28,41,3);
    float t=a.z;vec3 c=t<.60?mix(vec3(.54,.52,.51),vec3(.63,.60,.575),a.w):t<.86?mix(vec3(.43),vec3(.52,.52,.525),a.w):mix(vec3(.15),vec3(.30,.29,.28),a.w);
    c=mix(c,vec3(.50),.22*(1.-smoothstep(.0,.10,a.y-a.x)));c=mix(c,b.z<.12?vec3(.20):vec3(.44+.16*b.w),.36);c*=.86+.28*w;c*=.93+.14*v;
    gl_FragColor=vec4(c,clamp(.5+.25*(b.w-.5)+.3*(v-.5)-step(.86,t)*.12,0.,1.));}`,
  // 모래 섞인 시멘트: 잔 모래알, 기공, 물 자국
  concrete: `void main(){vec4 p=cell(u,95,51),q=cell(u,210,52);float w=fbm(u,4,61,6),v=fbm(u+.17,36,71,4),g=noise(u,1000,81);
    float hole=(1.-smoothstep(.05+.10*p.w,.10+.12*p.w,p.x))*step(.80,p.z)+(1.-smoothstep(.10,.2,q.x))*step(.86,q.z)*.7;
    vec3 c=vec3(.50)*(.80+.40*w)*(.90+.20*v)*(.93+.14*g);c*=mix(vec3(1.02,1.,.97),vec3(.98,1.,1.02),noise(u,9,91));c*=1.-.5*hole;
    gl_FragColor=vec4(c,clamp(.55+.35*(v-.5)+.2*(g-.5)-.5*hole,0.,1.));}`,
};
/** 재질 그림을 그려 둔다. 거리를 짓기 전에 한 번 부른다 */
export const makeStuff = (gl: THREE.WebGLRenderer, side = SIDE) => {
  for (const k of Object.keys(DRAW) as Stuff[]) {
    const t = new THREE.WebGLRenderTarget(side, side, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, depthBuffer: false, anisotropy: Math.min(4, gl.capabilities.getMaxAnisotropy()) });
    gl.setRenderTarget(t); gl.render(quad(HEAD + DRAW[k], {}), CAM); STUFF[k].value = t.texture;
  }
  gl.setRenderTarget(null);
};
