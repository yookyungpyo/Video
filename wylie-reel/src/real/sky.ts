import * as THREE from "three";

// 여름 한낮의 하늘. 뭉게구름을 잡음으로 만들어 한 번만 그려 두고, 배경과 유리 반사에 함께 쓴다.
export const SUN = new THREE.Vector3(-0.5, 0.74, 0.42).normalize();

const quad = (frag: string, uniforms: Record<string, THREE.IUniform>) => {
  const s = new THREE.Scene(), m = new THREE.ShaderMaterial({ uniforms, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: frag, depthTest: false, depthWrite: false });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return s;
};
const CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const SKY = `varying vec2 u;uniform vec3 uSun;uniform float uTown;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*91.7);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;mat2 m=mat2(.8,.6,-.6,.8);for(int i=0;i<8;i++){s+=a*n(p);p=m*p*2.03+3.1;a*=.5;}return s;}
float dens(vec2 p){return fbm(p*.55+vec2(4.2,1.7))*.70+fbm(p*2.1)*.35;}
void main(){float az=(u.x-.5)*6.2831853,el=(u.y-.5)*3.1415927;vec3 d=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
  float y=max(d.y,0.),mu=max(dot(d,uSun),0.);
  vec3 c=mix(vec3(.66,.80,.95),vec3(.21,.45,.86),smoothstep(0.,.30,y));c=mix(c,vec3(.09,.25,.62),smoothstep(.25,1.,y));
  c+=vec3(1.,.93,.8)*(.22*pow(mu,8.)+.5*pow(mu,90.));
  vec2 p=d.xz/(y+.16)*1.15+vec2(7.3,2.1);float b=dens(p),k=smoothstep(.49,.62,b),shade=clamp(.62-(dens(p+uSun.xz*.10)-b)*5.5-(dens(p+uSun.xz*.3)-b)*1.6-smoothstep(.58,.80,b)*.45,0.,1.);
  vec3 cl=mix(vec3(.60,.67,.79),vec3(1.75,1.70,1.62),shade);cl+=vec3(1.,.95,.85)*pow(mu,6.)*.25;
  c=mix(c,cl,k*smoothstep(.0,.13,y)*.92);c=mix(c,vec3(.78,.86,.94),exp(-y*20.)*.7);
  if(uTown>0.){ // 유리와 차에 비칠 건너편 건물과 가로수
    float s=az*9.,i=floor(s),r=h(vec2(i,3.)),top=.10+.30*r*r+.05*sin(i*1.7),w=fract(s);vec3 b=mix(vec3(.36,.37,.40),vec3(.62,.60,.56),h(vec2(i,9.)));
    vec2 g=fract(vec2(w*7.,el*46.));b*=mix(.45,1.,step(.3,g.x)*step(.42,g.y)*.0+1.-step(.3,g.x)*step(.42,g.y)*.55);
    if(el<top&&el>-.02)c=mix(b,vec3(.72,.78,.85),.22);
    float tr=.075+.05*fbm(vec2(az*16.,1.))+.03*sin(az*21.);if(el<tr)c=mix(vec3(.07,.11,.045),vec3(.17,.24,.09),fbm(vec2(az*50.,el*60.)));
    if(el<-.02)c=mix(vec3(.23,.23,.235),vec3(.40,.39,.38),smoothstep(-.1,-.7,el));}
  else if(d.y<0.)c=mix(c,vec3(.42,.41,.40),smoothstep(0.,-.05,d.y));
  gl_FragColor=vec4(c,1.);}`;

export const makeSky = (gl: THREE.WebGLRenderer) => {
  const paint = (w: number, town: number) => {
    const t = new THREE.WebGLRenderTarget(w, w / 2, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
    gl.setRenderTarget(t); gl.render(quad(SKY, { uSun: { value: SUN }, uTown: { value: town } }), CAM); gl.setRenderTarget(null); t.texture.mapping = THREE.EquirectangularReflectionMapping; return t.texture;
  };
  const view = paint(4096, 0), town = paint(2048, 1), pm = new THREE.PMREMGenerator(gl);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(440, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: view } }, vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec3 d;uniform sampler2D t;void main(){vec3 n=normalize(d);vec2 u=vec2(atan(n.z,n.x)/6.2831853+.5,asin(clamp(n.y,-1.,1.))/3.1415927+.5);gl_FragColor=vec4(textureLod(t,u,0.).rgb*1.05,1.);}" }));
  dome.renderOrder = -10; dome.frustumCulled = false;
  return { dome, env: pm.fromEquirectangular(town).texture };
};
export { quad, CAM };
