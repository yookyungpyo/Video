// 와일리 빌딩 3D 모형의 본체. 웹 페이지(building.js)와 릴스(../wylie-reel)가 함께 쓴다.
// 단위는 미터, y가 위, +z가 학동로(북쪽), -x가 강남구청역(동쪽).
// opt.route: 강남구청역 2번 출구부터 이어지는 실제 거리(약 105m)와 걸어가는 사람을 더한다.
// opt.open: 종이비행기가 지나갈 길을 연다. 1층 현관문과 미닫이 유리문, 4층 정면 창 한 칸. 2번 출구와 4층에 팔을 움직이는 사람(throwers)을 세운다.
// opt.crowd: 자리마다 앉은 사람을 더하고, 서 있는 사람을 움직일 수 있게 따로 만든다.
function createWylie(THREE, gl, opt = {}) {
// ---------------------------------------------------------------- 외관 설정
// 실제 외관 사진이 생기면 이 값부터 바꾼다.
const LOOK = {
  stone: '#cdc5b9',      // 외벽
  frame: '#2c2933',      // 창틀
  glass: '#8fa9bd',      // 유리
  frontBays: 8,          // 정면 창 칸 수
  sideBays: 6,           // 측면 창 칸 수
  pier: .34,             // 기둥 폭
};
const W = 21.6, D = 16.4;               // 기준층 폭, 깊이 (연면적에서 역산)
const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
const CX = 6.8;                         // 이 선부터 오른쪽이 계단·엘리베이터 코어
const TZ = 3.2;                         // 맨 위 7층은 여기까지 물러나고 앞은 테라스
const SL = .35;                         // 슬래브 두께
const ORDER = ['B2', 'B1', '1', '2', '3', '4', '5', '6', '7', 'R'];
const Y = { B2: -6.9, B1: -3.5, 1: 0, 2: 4.5, 3: 8.1, 4: 11.7, 5: 15.3, 6: 18.9, 7: 22.5, R: 26.1 };
const H = { B2: 3.4, B1: 3.5, 1: 4.5, 2: 3.6, 3: 3.6, 4: 3.6, 5: 3.6, 6: 3.6, 7: 3.6 };

gl.outputEncoding = THREE.sRGBEncoding;
gl.toneMapping = THREE.ACESFilmicToneMapping;
gl.shadowMap.enabled = true;
gl.shadowMap.type = THREE.PCFSoftShadowMap;
gl.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();

let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * seed / 2147483647; };

// 유리에 비칠 하늘
{
  const s = new THREE.Scene();
  const g = new THREE.SphereGeometry(50, 32, 16), c = [], p = g.attributes.position;
  const lo = new THREE.Color('#8a78b8'), mid = new THREE.Color('#ffffff'), hi = new THREE.Color('#7fb0ea'), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 50; k.copy(mid).lerp(t > 0 ? hi : lo, Math.min(1, Math.abs(t) * 1.8)); c.push(k.r, k.g, k.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(7, 12 + i % 4 * 6, 5), new THREE.MeshBasicMaterial({ color: i % 2 ? '#b9b3cc' : '#857da3' }));
    m.position.set(-34 + i * 8.5, 0, 34); s.add(m);
  }
  const pm = new THREE.PMREMGenerator(gl);
  scene.environment = pm.fromScene(s, .02).texture;
}

// ---------------------------------------------------------------- 재료
const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, envMapIntensity: .35, dithering: true, ...o });
// 벽돌, 데크, 보도블록의 줄눈을 위치값으로 그린다. 멀어지면 줄눈을 지워 모아레를 막는다.
function joints(m, len, row, joint, vary, stagger = .5) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;varying vec3 vM;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 q4=vec4(position,1.);vec3 n4=normal;
      #ifdef USE_INSTANCING
      q4=instanceMatrix*q4;n4=normalize(mat3(instanceMatrix)*normal);
      #endif
      vQ=q4.xyz;vM=n4;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;varying vec3 vM;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      {vec3 a=abs(vM);vec2 p=a.y>.5?vQ.xz:(a.x>.5?vQ.zy:vQ.xy);
      vec2 sz=vec2(${len.toFixed(3)},${row.toFixed(3)});vec2 u=p/sz;vec2 fw=fwidth(u);
      u.x+=${stagger.toFixed(2)}*floor(u.y);vec2 id=floor(u);vec2 f=fract(u);vec2 e=min(f,1.-f)*sz;
      float l=smoothstep(0.,${joint.toFixed(3)},min(e.x,e.y));
      float r=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);
      float k=clamp(1.3-max(fw.x,fw.y)*1.6,0.,1.);
      diffuseColor.rgb*=mix(1.,mix(.62,1.,l)*(1.-${vary.toFixed(2)}*r),k);}`);
  };
  m.customProgramCacheKey = () => [len, row, joint, vary, stagger].join();
  return m;
}
const M = {
  stone: joints(mat(LOOK.stone), .9, .22, .022, .16),
  brick: joints(mat('#cfccc6'), .6, .11, .016, .2),
  slab: mat('#dcd8d2'), plaster: mat('#efece8'), concrete: mat('#a9a29a'),
  frame: mat(LOOK.frame, { roughness: .45, metalness: .5, envMapIntensity: .8 }),
  steel: mat('#c3c1c9', { roughness: .3, metalness: .85, envMapIntensity: 1 }),
  glass: new THREE.MeshStandardMaterial({ color: LOOK.glass, roughness: .06, metalness: .55, transparent: true, opacity: .42, depthWrite: false, envMapIntensity: 1.25 }),
  clear: new THREE.MeshStandardMaterial({ color: '#dfe9f2', roughness: .05, metalness: .2, transparent: true, opacity: .24, depthWrite: false }),
  carpet: mat('#8d8a96'), tile: joints(mat('#d6c6b0'), 1.2, 1.2, .012, .06, 0),
  wood: joints(mat('#c08a52'), 2.2, .14, .008, .22), walnut: mat('#5d3a26'),
  deck: joints(mat('#8b4a34'), 2.4, .15, .014, .24), turf: mat('#2f9a5c'),
  white: mat('#f8f6fa'), black: mat('#24212b'), purple: mat('#7d23f4', { roughness: .7 }), violet: mat('#b79cff'),
  yellow: mat('#f5b80c'), orange: mat('#e05a1c'), ash: mat('#e0a95c'), skin: mat('#edc2a0'), denim: mat('#34405f'),
  pave: joints(mat('#d9d2de'), 1.2, .6, .02, .12), road: mat('#5a5468'), line: mat('#ffffff'), yline: mat('#ffc629'),
  alley: mat('#8a8299'), soil: mat('#5b1cb8', { roughness: 1 }), mass: mat('#ece6fb'), massTop: mat('#f8f5ff'),
  trunk: mat('#6c4a3a'), leaf: mat('#5fae4a', { flatShading: true }), leaf2: mat('#7cc257', { flatShading: true }), shrub: mat('#4b9a4f', { flatShading: true }),
  bus: mat('#2467d6', { roughness: .4 }), taxi: mat('#f28a1b', { roughness: .4 }), car: mat('#f4f2f7', { roughness: .35 }), car2: mat('#3a3547', { roughness: .35 }),
  lamp: new THREE.MeshStandardMaterial({ color: '#fff7e8', emissive: '#fff0d8', emissiveIntensity: .5 }),
  warm: new THREE.MeshStandardMaterial({ color: '#ffe2ae', emissive: '#ffb14a', emissiveIntensity: .3 }),
  screen: new THREE.MeshStandardMaterial({ color: '#2a1a4f', emissive: '#9a5cff', emissiveIntensity: .7 }),
  screen2: new THREE.MeshStandardMaterial({ color: '#23262e', emissive: '#7f93ad', emissiveIntensity: .35 }),
  tail: new THREE.MeshStandardMaterial({ color: '#d92b2b', emissive: '#ff2a2a', emissiveIntensity: .3 }),
};

// ---------------------------------------------------------------- 인스턴스 배치
const geos = {
  box: new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0),
  cyl: new THREE.CylinderGeometry(.5, .5, 1, 20).translate(0, .5, 0),
  cone: new THREE.CylinderGeometry(.06, .5, 1, 8).translate(0, .5, 0),
  sph: new THREE.SphereGeometry(.5, 16, 12),
  ico: new THREE.IcosahedronGeometry(.5, 1),
};
const jobs = new Map(), dummy = new THREE.Object3D();
function put(geo, g, m, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
  const k = [geo, g.id, m.id].join();
  if (!jobs.has(k)) jobs.set(k, { geo, g, m, l: [] });
  dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
  jobs.get(k).l.push(dummy.matrix.clone());
}
const box = (...a) => put('box', ...a), cyl = (...a) => put('cyl', ...a);
function flush() {
  for (const { geo, g, m, l } of jobs.values()) {
    const im = new THREE.InstancedMesh(geos[geo], m, l.length);
    l.forEach((x, i) => im.setMatrixAt(i, x));
    im.frustumCulled = false; im.castShadow = im.userData.cast = !m.transparent && !g.userData.flat; im.receiveShadow = true;
    if (m.transparent) im.renderOrder = 2;
    g.add(im);
  }
  jobs.clear();
}
// 가구처럼 방향이 있는 물건: 기준점과 회전을 받아 자식 좌표를 계산한다.
const at = (g, x, y, z, r = 0) => { const c = Math.cos(r), s = Math.sin(r);
  return (geo, m, dx, dy, dz, sx, sy, sz, ry = 0, rx = 0, rz = 0) => put(geo, g, m, x + dx * c + dz * s, y + dy, z - dx * s + dz * c, sx, sy, sz, r + ry, rx, rz); };

const F = {}, lift = {};
for (const k of ORDER) { F[k] = new THREE.Group(); lift[k] = { now: 0, to: 0 }; scene.add(F[k]); }
const earth = new THREE.Group(), block = new THREE.Group(); scene.add(earth, block); // 지하를 열 때만 earth(빈 구덩이), 평소에는 block(통짜)

// ---------------------------------------------------------------- 벽
function solid(g, axis, p, a, b, y, h, m = M.stone, t = .4) {
  axis === 'x' ? box(g, m, (a + b) / 2, y, p, b - a, h, t) : box(g, m, p, y, (a + b) / 2, t, h, b - a);
}
function windows(g, axis, p, a, b, y, h, { n, sill = 0, head = .35, pier = LOOK.pier, m = M.stone, open = -1 }) { // open: 유리를 뺄 칸 번호
  const top = y + h - SL;
  solid(g, axis, p, a, b, y - SL, SL + sill, m);
  solid(g, axis, p, a, b, top - head, head, m);
  const s = (b - a) / n;
  for (const [c, d] of open < 0 ? [[a, b]] : [[a, a + open * s], [a + (open + 1) * s, b]]) solid(g, axis, p, c, d, y + sill, h - SL - head - sill, M.glass, .05);
  for (let i = 0; i <= n; i++) { const c = a + i * s; solid(g, axis, p, c - pier / 2, c + pier / 2, y - SL + .002, h - .004, m, .62); }
  for (let i = 0; i < n; i++) if (i !== open) { const c = a + (i + .5) * s; solid(g, axis, p, c - .03, c + .03, y + sill, h - SL - head - sill, M.frame, .12); }
  solid(g, axis, p, a, b, y + sill, .07, M.frame, .14); solid(g, axis, p, a, b, top - head - .07, .07, M.frame, .14);
}

// ---------------------------------------------------------------- 가구와 사람
function chair(g, x, y, z, r, m = M.black) { const o = at(g, x, y, z, r); o('box', m, 0, .42, 0, .46, .07, .46); o('box', m, 0, .5, -.21, .44, .45, .06); o('cyl', M.steel, 0, 0, 0, .07, .42, .07); o('cyl', M.black, 0, 0, 0, .42, .05, .42); }
function desk(g, x, y, z, r, scr, cushion = M.black) { const o = at(g, x, y, z, r); o('box', M.white, 0, .7, 0, 1.35, .05, .68); o('box', M.steel, -.6, 0, 0, .05, .7, .6); o('box', M.steel, .6, 0, 0, .05, .7, .6); o('box', M.black, 0, .95, -.16, .72, .42, .04); o('box', scr, 0, .975, -.135, .67, .37, .012); o('box', M.black, 0, .75, -.18, .06, .22, .04); chair(g, x + Math.sin(r) * .72, y, z + Math.cos(r) * .72, r + Math.PI + rnd(-.3, .3), cushion); seated(g, x + Math.sin(r) * .7, y, z + Math.cos(r) * .7, r + Math.PI, scr === M.screen); }
const crew = []; // 영상에서 살짝 움직이는 사람들 { g, x, y, z, r }
function person(g0, x0, y0, z0, r0, top = M.purple) {
  let g = g0, x = x0, y = y0, z = z0, r = r0;
  if (opt.crowd) { g = new THREE.Group(); g0.add(g); g.position.set(x, y, z); g.rotation.y = r; crew.push({ g, x, y, z, r }); x = y = z = r = 0; }
  const o = at(g, x, y, z, r), s = rnd(.94, 1.05); o('cyl', M.denim, -.1, 0, 0, .17, .82 * s, .19); o('cyl', M.denim, .1, 0, 0, .17, .82 * s, .19); o('box', M.white, -.1, 0, .05, .15, .08, .28); o('box', M.white, .1, 0, .05, .15, .08, .28); o('sph', top, 0, 1.1 * s, 0, .5, .74, .34); o('cyl', top, -.27, .78 * s, .03, .13, .56, .13, 0, 0, -.1); o('cyl', top, .27, .78 * s, .03, .13, .56, .13, 0, 0, .1); o('sph', M.skin, 0, 1.6 * s, .02, .25, .29, .26); o('sph', M.black, 0, 1.66 * s, -.03, .29, .27, .28);
}
// 팔을 움직이는 사람. pose(왼팔, 오른팔): 0 내림, π/2 앞으로, π 위로. hand(a, 각도): 손의 위치(사람 기준, a는 -1 오른손, 1 왼손)
const throwers = {};
function thrower(name, g0, x, y, z, r, top) {
  const g = new THREE.Group(); g0.add(g); g.position.set(x, y, z); g.rotation.y = r;
  const o = at(g, 0, 0, 0, 0); for (const a of [-.1, .1]) { o('cyl', M.denim, a, 0, 0, .17, .82, .19); o('box', M.white, a, 0, .05, .15, .08, .28); }
  o('sph', top, 0, 1.1, 0, .5, .74, .34); o('sph', M.skin, 0, 1.62, .03, .25, .29, .26); o('sph', M.black, 0, 1.68, -.03, .29, .27, .28);
  const IN = .2, L = .56, arms = [1, -1].map(a => { const p = new THREE.Group(); p.position.set(a * .26, 1.31, .02); g.add(p); const q = at(p, 0, 0, 0, 0); q('cyl', top, 0, -.5, 0, .13, .5, .13); q('sph', top, 0, 0, 0, .17, .17, .17); q('sph', M.skin, 0, -L, 0, .13, .16, .13); return p; });
  const pose = (l, rt) => [l, rt].forEach((t, i) => arms[i].rotation.set(-t, 0, i ? IN : -IN));
  const hand = (a, t) => new THREE.Vector3(a * .26 - a * L * Math.sin(IN), 1.31 - L * Math.cos(IN) * Math.cos(t), .02 + L * Math.cos(IN) * Math.sin(t));
  pose(0, 0); throwers[name] = { g, pose, hand };
}
function sit(g, x, y, z, r, top = M.purple) { const o = at(g, x, y, z, r), s = .97; o('box', M.denim, -.1, .44, .2, .16, .16, .5); o('box', M.denim, .1, .44, .2, .16, .16, .5); o('cyl', M.denim, -.1, 0, .42, .15, .48, .15); o('cyl', M.denim, .1, 0, .42, .15, .48, .15); o('sph', top, 0, .86 * s, 0, .5, .74, .34); o('cyl', top, -.25, .66, .14, .13, .46, .13, 0, .7, 0); o('cyl', top, .25, .66, .14, .13, .46, .13, 0, .7, 0); o('sph', M.skin, 0, 1.36 * s, .03, .25, .29, .26); o('sph', M.black, 0, 1.42 * s, -.02, .29, .27, .28); }
// 자리마다 정해진 순서로 사람을 앉힌다 (rnd를 쓰지 않아 다른 배치는 그대로)
let seat = 0; const seated = (g, x, y, z, r, wy) => { const i = seat++; if (opt.crowd && [0, 2, 3, 5, 7, 8].includes(i % 10)) sit(g, x, y, z, r, wy ? [M.purple, M.purple, M.white, M.purple, M.yellow][i % 5] : [M.white, M.steel, M.denim, M.violet][i % 4]); };
function island(g, x, y, z, n, scr) { for (let i = 0; i < n; i++) { const dx = (i - (n - 1) / 2) * 1.4; desk(g, x + dx, y, z + .36, 0, scr); desk(g, x + dx, y, z - .36, Math.PI, scr); } box(g, scr === M.screen ? M.violet : M.steel, x, y + .7, z, n * 1.4, .42, .04); }
function plant(g, x, y, z, s = 1) { cyl(g, M.white, x, y, z, .5 * s, .5 * s, .5 * s); for (let i = 0; i < 5; i++) put('ico', g, M.shrub, x + rnd(-.2, .2) * s, y + (.75 + i * .16) * s, z + rnd(-.2, .2) * s, .55 * s, .6 * s, .55 * s, rnd(0, 6)); }
function wing(g, x, y, z, r, m = M.yellow) { const o = at(g, x, y, z, r); o('box', m, 0, .22, 0, .74, .24, .7); o('box', m, 0, .4, -.3, .74, .85, .14, 0, -.12); o('box', m, -.36, .4, -.06, .12, .4, .6); o('box', m, .36, .4, -.06, .12, .4, .6); for (const a of [-.28, .28]) for (const b of [-.26, .26]) o('cyl', M.walnut, a, 0, b, .05, .22, .05); }
function meeting(g, x0, x1, z0, z1, y, h) { // 검은 프레임의 유리 회의실
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  box(g, M.clear, cx, y, z1, w, h, .05); box(g, M.clear, x1, y, cz, .05, h, d);
  for (const x of [x0, cx, x1]) box(g, M.frame, x, y, z1, .07, h, .09);
  box(g, M.frame, cx, y + h - .08, z1, w, .08, .09); box(g, M.frame, x1, y + h - .08, cz, .09, .08, d); box(g, M.frame, cx, y, z1, w, .05, .09);
  box(g, M.walnut, cx, y + .7, cz, w * .56, .07, 1.1); box(g, M.black, cx, y, cz, .5, .7, .5);
  for (let i = -1; i <= 1; i++) { chair(g, cx + i * w * .17, y, cz + .95, Math.PI, M.black); chair(g, cx + i * w * .17, y, cz - .95, 0, M.black); }
  box(g, M.screen, x0 + .3, y + 1.1, cz, .05, .95, 1.7);
}
function tree(g, x, z, s = 1) { put('cone', g, M.trunk, x, 0, z, .5 * s, 4.6 * s, .5 * s); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = (i ? rnd(.7, 1.6) : 0) * s; put('ico', g, i % 3 ? M.leaf : M.leaf2, x + Math.cos(a) * r, (4.2 + rnd(0, 2.2)) * s, z + Math.sin(a) * r, rnd(1.7, 2.5) * s, rnd(1.5, 2.1) * s, rnd(1.7, 2.5) * s, rnd(0, 6), rnd(0, 6)); } box(g, M.alley, x, .005, z, 1.5, .02, 1.5); }
function carAt(g, x, y, z, r, m) { const o = at(g, x, y, z, r); o('box', m, 0, .32, 0, 4.4, .58, 1.78); o('box', M.black, -.15, .88, 0, 2.5, .5, 1.6); o('box', m, -.15, 1.36, 0, 2.2, .06, 1.52); for (const a of [-1.35, 1.35]) for (const b of [-.8, .8]) o('cyl', M.black, a, .33, b - .1, .66, .2, .66, 0, Math.PI / 2); for (const b of [-.62, .62]) { o('box', M.lamp, 2.2, .58, b, .04, .14, .34); o('box', M.tail, -2.2, .6, b, .04, .14, .34); } }

// ---------------------------------------------------------------- 코어: 엘리베이터와 계단
function core(k) {
  const g = F[k], y = Y[k], h = H[k], c = h - SL, under = k[0] === 'B';
  const m = under ? M.concrete : M.stone;
  if (under) { solid(g, 'z', X1, Z0, Z1, y - SL, h, m); solid(g, 'x', Z1, CX, X1, y - SL, h, m); }
  else {
    solid(g, 'z', X1, Z0, Z1, y - SL, h, m);
    solid(g, 'x', Z1, CX - .2, 8.3, y - SL, h, m); solid(g, 'x', Z1, 9.3, X1 + .2, y - SL, h, m);
    if (k === '1') { solid(g, 'x', Z1, 8.3, 9.3, y - SL, SL + 1.2, m); solid(g, 'x', Z1, 8.3, 9.3, y + 1.2, h - SL - 1.2, M.glass, .06); }
    else { solid(g, 'x', Z1, 8.3, 9.3, y - SL, h, M.glass, .06); solid(g, 'x', Z1, 8.3, 9.3, y - SL, SL, M.frame, .16); }
  }
  solid(g, 'z', CX, Z0, 2.6, y, c, M.plaster, .2); solid(g, 'z', CX, 4.2, Z1, y, c, M.plaster, .2); solid(g, 'z', CX, 2.6, 4.2, y + 2.3, c - 2.3, M.plaster, .2);
  solid(g, 'x', 1.9, CX, X1, y, c, M.plaster, .16); solid(g, 'x', -4.2, CX, X1, y, c, M.plaster, .16);
  for (const z of [-2.6, .2]) { box(g, M.steel, CX - .12, y, z, .06, 2.25, 1.3); box(g, M.frame, CX - .15, y, z, .03, 2.25, .03); box(g, M.lamp, CX - .13, y + 2.42, z, .04, .14, .42); box(g, M.black, 8.7, y, z, 2.6, 2.4, 2); }
  const n = 9, rise = (h / 2) / n; // 꺾인 계단
  for (let i = 0; i < n; i++) { box(g, M.slab, 7.75, y + i * rise, 7.1 - i * .33, 1.5, rise, .36); box(g, M.slab, 9.7, y + h / 2 + (i - 1) * rise, 4.1 + i * .33, 1.5, rise, .36); }
  box(g, M.slab, 8.75, y + h / 2 - rise, 3.1, 3.6, .16, 1.5);
}
function slab(k, z1 = Z1, m = M.carpet) { box(F[k], M.slab, 0, Y[k] - SL, (Z0 + z1) / 2, W - .3, SL - .02, z1 - Z0 - .3); box(F[k], m, (X0 + CX) / 2, Y[k] - .02, (Z0 + z1) / 2, CX - X0 - .3, .025, z1 - Z0 - .3); box(F[k], M.tile, (CX + X1) / 2, Y[k] - .02, 0, X1 - CX - .3, .024, D - .3); }
// 층별로 켜고 끌 수 있게 천장등 재료를 층마다 따로 둔다. k층 슬래브 밑 = 바로 아래층 천장
const ceil = {};
function ceilingLights(k, z1 = Z1) { const u = ORDER[ORDER.indexOf(k) - 1]; ceil[u] = M.lamp.clone(); for (let i = 0; i < 4; i++) box(F[k], ceil[u], -8.6 + i * 4.4, Y[k] - SL - .06, (Z0 + z1) / 2, .16, .05, z1 - Z0 - 2.4); }

// ---------------------------------------------------------------- 지하 1·2층
const PX = 12.4, PZ0 = -9.4, PZ1 = 9.4;
for (const k of ['B2', 'B1']) {
  const g = F[k], y = Y[k], h = H[k];
  box(g, M.concrete, 0, y - SL, 0, PX * 2, SL, PZ1 - PZ0); box(g, M.alley, 0, y, 0, PX * 2 - .6, .012, PZ1 - PZ0 - .6);
  for (const x of [-PX + .1, PX - .1]) box(g, M.plaster, x, y, 0, .2, h - SL, PZ1 - PZ0);
  for (const z of [PZ0 + .1, PZ1 - .1]) box(g, M.plaster, 0, y, z, PX * 2, h - SL, .2);
  for (const x of [-7, -1.4, 4.2]) for (const z of [-4, 4]) { box(g, M.white, x, y, z, .7, h - SL, .7); box(g, M.yellow, x, y, z, .74, 1, .74); }
  for (let i = 0; i <= 6; i++) for (const z of [-6.8, 6.8]) box(g, M.line, -11.6 + i * 2.55, y + .01, z, .1, .012, 4.4);
  [[-10.3, -6.8, M.car], [-7.75, -6.8, M.car2], [-2.65, -6.8, M.purple], [2.45, -6.8, M.car], [-10.3, 6.8, M.car2], [-5.2, 6.8, M.car], [-.1, 6.8, M.car]].forEach(([x, z, m], i) => { if (k === 'B1' || i % 2 === 0) carAt(g, x, y, z, z > 0 ? Math.PI / 2 : -Math.PI / 2, m); });
  core(k);
}

// ---------------------------------------------------------------- 1층 라운지
{
  const g = F[1], y = 0, c = H[1] - SL;
  slab('1', Z1, M.tile); core('1');
  solid(g, 'x', Z0, X0 - .2, X1, -SL, H[1], M.stone); solid(g, 'z', X0, Z0, -2.6, -SL, H[1], M.stone);
  windows(g, 'z', X0, -2.6, Z1 - 1.2, y, H[1], { n: 4, head: .5 });
  // 정면은 1.2m 물러난 통유리
  const zf = Z1 - 1.2; for (const [a, b] of opt.open ? [[X0, -6.4], [-4.2, 3.4], [5.4, CX]] : [[X0, CX]]) solid(g, 'x', zf, a, b, 0, c - .3, M.glass, .06); solid(g, 'x', zf, X0, CX, c - .3, .3, M.frame, .2); solid(g, 'x', zf, X0, CX, 0, .08, M.frame, .14);
  for (let i = 0; i <= 8; i++) if (!opt.open || i !== 7) box(g, M.frame, X0 + i * 2.2, 0, zf, .08, c, .16);
  for (const x of [-10.5, -4.2, 2.1]) box(g, M.stone, x, 0, Z1 - .15, .75, c + .001, .75);
  if (opt.open) { // 안쪽으로 활짝 열린 유리문, 왼쪽은 옆으로 밀어 둔 유리문
    box(g, M.clear, -7.5, .06, zf - .16, 2.1, c - .4, .04); for (const x of [-8.52, -6.48]) box(g, M.frame, x, .06, zf - .16, .07, c - .38, .07);
    for (const x of [3.36, 5.44]) { box(g, M.frame, x, 0, zf, .1, 2.7, .16); box(g, M.clear, x, .05, zf - .52, .05, 2.5, .95); box(g, M.frame, x, 0, zf - 1, .07, 2.6, .07); }
    box(g, M.frame, 4.4, 2.62, zf, 2.1, .1, .16); solid(g, 'x', zf, 3.4, 5.4, 2.72, c - 3.02, M.glass, .06);
  } else { box(g, M.black, 4.4, 0, zf, 2, 2.6, .1); box(g, M.glass, 4.4, .06, zf + .06, 1.8, 2.45, .05); for (const x of [4.25, 4.55]) box(g, M.steel, x, .8, zf + .14, .04, .9, .04); }
  box(g, M.frame, 4.4, 2.95, Z1 + .5, 3.4, .16, 2.8); box(g, M.purple, 4.4, 2.96, Z1 + 1.92, 3.4, .14, .05); // 캐노피
  solid(g, 'x', Z0 + .35, X0 + .2, CX - .1, 0, c, M.brick, .2); // 안쪽 벽돌 벽
  for (const [a, b] of [[-10.3, -5.2], [-2.8, 2.6]]) for (let i = 0; i < 4; i++) { const w = b - a, d = 3.4 - i * .85; box(g, M.wood, (a + b) / 2, i * .45, Z0 + .5 + d / 2, w, .45, d); if (i) for (const t of [.28, .72]) box(g, M.white, a + w * t, (i + 1) * .45, Z0 + .75 + d - .5, .42, .28, .3); }
  box(g, M.black, -4, 0, Z0 + .5, 1.7, 2.4, .12); box(g, M.clear, -4, .05, Z0 + .58, 1.55, 2.3, .04);
  for (const [i, s] of [[0, 1], [1, 1], [2, 1], [3, 1]]) { person(g, -9.6 + i * 1.25, .45 * (i % 3) - .05, Z0 + 3.1 - (i % 3) * .85, 0, i % 2 ? M.purple : M.white); }
  if (opt.crowd) { // 계단식 좌석의 청중과 발표자
    const tops = [M.purple, M.white, M.violet, M.denim, M.purple, M.yellow, M.steel]; let n = 0;
    for (const [a, b, i, ts] of [[-10.3, -5.2, 1, [.5, .9]], [-10.3, -5.2, 2, [.1, .5, .9]], [-10.3, -5.2, 3, [.12, .5, .88]], [-2.8, 2.6, 1, [.1, .5, .88]], [-2.8, 2.6, 2, [.12, .5, .9]], [-2.8, 2.6, 3, [.1, .48]]])
      for (const t of ts) sit(g, a + (b - a) * t, i * .45, Z0 + .3 + 3.4 - i * .85, (-4 - (a + (b - a) * t)) * .06, tops[n++ % 7]);
    person(g, -4, 0, Z0 + 5.3, Math.PI, M.yellow); sit(g, -.9, -.02, -1.55, Math.PI * .96, M.white); sit(g, .5, -.02, -1.55, Math.PI * 1.04, M.purple);
  }
  // 바 테이블, 긴 테이블, 주황 소파, 윙체어
  box(g, M.white, -9.9, 0, .1, .8, 1.05, 4.4); for (let i = 0; i < 4; i++) { cyl(g, M.ash, -8.95, .7, -1.5 + i * 1.05, .38, .07, .38); cyl(g, M.black, -8.95, 0, -1.5 + i * 1.05, .06, .7, .06); }
  box(g, M.walnut, -5.7, .7, 1.4, 1.05, .09, 5.4); for (const z of [-.7, 3.5]) box(g, M.black, -5.7, 0, z, .8, .7, .1);
  for (let i = 0; i < 5; i++) { chair(g, -6.55, 0, -.6 + i, Math.PI / 2, M.ash); chair(g, -4.85, 0, -.6 + i, -Math.PI / 2, M.ash); }
  if (opt.open) [[-6.55, .4, 1, M.purple], [-6.55, 2.4, 1, M.white], [-4.85, -.6, -1, M.denim], [-4.85, 1.4, -1, M.yellow], [-4.85, 2.4, -1, M.violet]].forEach(([x, z, d, m]) => sit(g, x, .02, z, d * Math.PI / 2, m)); // 긴 테이블에서 이야기하는 사람들
  box(g, M.white, -.6, 0, -1.7, 3.9, .3, .95); box(g, M.orange, -.6, .3, -1.7, 3.9, .18, .95); box(g, M.orange, -.6, .48, -2.1, 3.9, .42, .16);
  box(g, M.white, -2.1, 0, -.2, .95, .3, 2.1); box(g, M.orange, -2.1, .3, -.2, .95, .18, 2.1); box(g, M.orange, -2.5, .48, -.2, .16, .42, 2.1);
  cyl(g, M.walnut, -.2, .36, -.1, .95, .05, .95); cyl(g, M.black, -.2, 0, -.1, .08, .36, .08);
  wing(g, 2.3, 0, .9, -2.3); wing(g, 3.6, 0, 2.2, -2.1); wing(g, 1.2, 0, 3.6, 2.8, M.orange);
  for (const x of [-7.6, -1, 4.9]) box(g, M.wood, x, 0, 4.6, .85, c, .85);
  plant(g, 5.9, 0, 5.9, 1.3); plant(g, -10, 0, 5.9, 1.3); person(g, .5, 0, 1.2, 2.5); person(g, -3.2, 0, 4.7, .6, M.white);
}
// 1층 천장 배관과 레일 조명은 2층 바닥 아래에 매단다
for (let i = 0; i < 5; i++) { box(F[2], M.black, -9 + i * 3.6, Y[2] - SL - .5, 0, .06, .05, 13); for (let j = 0; j < 4; j++) cyl(F[2], M.warm, -9 + i * 3.6, Y[2] - SL - .72, -5 + j * 3.4, .14, .22, .14); }
for (const x of [-6, 1.5]) put('cyl', F[2], M.steel, x, Y[2] - SL - .35, -6.5, .35, 13, .35, 0, Math.PI / 2);

// ---------------------------------------------------------------- 2~6층
for (const k of ['2', '3', '4', '5', '6']) {
  const g = F[k], y = Y[k], h = H[k], c = h - SL, wy = k === '4' || k === '5';
  slab(k, Z1, wy ? M.tile : M.carpet); core(k);
  windows(g, 'x', Z1, X0, CX, y, h, { n: LOOK.frontBays, open: opt.open && k === '4' ? 3 : -1 });
  windows(g, 'z', X0, Z0, Z1, y, h, { n: LOOK.sideBays, sill: .8, pier: .5 });
  windows(g, 'x', Z0, X0, X1, y, h, { n: 6, sill: 1, head: .6, pier: 1.3 });
  for (const x of [-7.6, -1, 4.9]) for (const z of [-4, 4.6]) box(g, wy ? M.white : M.concrete, x, y, z, .6, c, .6);
  if (k !== '2') ceilingLights(k);
  if (wy) {
    // 정면 창 안쪽의 보라색 세로 블라인드
    for (const b of k === '4' ? [0, 1, 5] : [2, 3, 6]) for (let i = 0; i < 9; i++) box(g, M.purple, X0 + b * 2.2 + .3 + i * .2, y + .1, Z1 - .32, .13, c - .5, .02, .35);
    solid(g, 'x', Z0 + .32, X0 + .2, -4, y, c - 1.2, M.purple, .08);
    meeting(g, X0 + .2, -5.6, Z0 + .4, Z0 + 4.3, y, 2.7);
    if (k === '4') {
      meeting(g, -5.6, -1.4, Z0 + .4, Z0 + 4.3, y, 2.7);
      island(g, -6.4, y, -1, 3, M.screen); island(g, -6.4, y, 2.2, 3, M.screen); island(g, -6.4, y, 5.6, 3, M.screen);
      island(g, 1.9, y, 1.2, 3, M.screen); island(g, 1.9, y, 5.6, 3, M.screen); island(g, 2.4, y, -5.6, 3, M.screen);
      if (opt.open) { person(g, .5, y, 3.4, 1.4); person(g, 3.4, y, -2.4, 2.8); } else { person(g, -3.2, y, .8, 1); person(g, -.6, y, -2.4, .3); } person(g, 5.3, y, 3, -1.5, M.white);
      if (opt.open) thrower('desk', g, -2.6, y, -1.6, 0, M.yellow);
    } else {
      island(g, -1.4, y, -5.6, 3, M.screen); island(g, 3.6, y, -5.6, 2, M.screen);
      island(g, -6.4, y, -.8, 3, M.screen); island(g, -6.4, y, 2.4, 3, M.screen); island(g, .6, y, -1.6, 3, M.screen);
      box(g, M.violet, 2.4, y + .006, 4.4, 6.4, .015, 4.4); wing(g, .4, y, 3.6, 1.2); wing(g, .6, y, 5.2, 1.8); wing(g, 4.4, y, 3.5, -1.2); wing(g, 4.2, y, 5.3, -1.9, M.orange); cyl(g, M.walnut, 2.4, y + .4, 4.4, 1.3, .06, 1.3); cyl(g, M.black, 2.4, y, 4.4, .1, .4, .1);
      if (opt.crowd) { sit(g, .4, y, 3.6, 1.2); sit(g, 4.4, y, 3.5, -1.2, M.white); sit(g, 4.2, y, 5.3, -1.9, M.denim); }
      island(g, -6.4, y, 5.7, 3, M.screen); person(g, 2.3, y, 6.6, 3.1); person(g, -2.6, y, .9, 1.2); person(g, 5.4, y, .4, -2, M.white);
    }
    plant(g, 6, y, -1.2, 1.2); plant(g, -10, y, 7.2, 1.1); plant(g, 6, y, 7, 1.2);
  } else {
    for (const z of [-5.4, -1.2, 3]) for (const x of [-6.8, .6]) if ((x + z + +k) % 2 > -.9) island(g, x, y, z, 3, M.screen2);
    plant(g, 6, y, 7, 1.1);
  }
}

// ---------------------------------------------------------------- 7층과 테라스
{
  const g = F[7], y = Y[7], h = H[7], c = h - SL;
  box(g, M.slab, 0, y - SL, 0, W - .3, SL - .02, D - .3); box(g, M.carpet, (X0 + CX) / 2, y - .02, (Z0 + TZ) / 2, CX - X0 - .3, .025, TZ - Z0 - .2); box(g, M.tile, (CX + X1) / 2, y - .02, 0, X1 - CX - .3, .024, D - .3);
  core('7'); ceilingLights('7');
  windows(g, 'x', TZ, X0, CX, y, h, { n: LOOK.frontBays, pier: .16, m: M.frame });
  windows(g, 'z', X0, Z0, TZ, y, h, { n: 4, sill: .8, pier: .5 }); windows(g, 'x', Z0, X0, X1, y, h, { n: 6, sill: 1, head: .6, pier: 1.3 });
  box(g, M.deck, (X0 + CX) / 2, y - .02, (TZ + Z1) / 2, CX - X0 - .3, .06, Z1 - TZ - .2);
  solid(g, 'x', Z1, X0 - .2, CX, y - SL, SL + .3); solid(g, 'z', X0, TZ, Z1, y - SL, SL + .3);
  solid(g, 'x', Z1, X0, CX, y + .3, .85, M.clear, .04); solid(g, 'z', X0, TZ, Z1, y + .3, .85, M.clear, .04);
  solid(g, 'x', Z1, X0, CX, y + 1.15, .05, M.steel, .07); solid(g, 'z', X0, TZ, Z1, y + 1.15, .05, M.steel, .07);
  for (let i = 0; i < 4; i++) { const x = -8.8 + i * 4.4; box(g, M.white, x, y, Z1 - .75, 2.6, .5, .6); for (let j = 0; j < 6; j++) put('ico', g, j % 2 ? M.shrub : M.leaf2, x - 1 + j * .4, y + .68, Z1 - .75 + rnd(-.1, .1), .62, .6, .6, rnd(0, 6)); }
  for (const x of [-7, 0]) { cyl(g, M.white, x, y + .7, 5.2, .9, .05, .9); cyl(g, M.steel, x, y, 5.2, .07, .7, .07); chair(g, x - .85, y, 5.2, Math.PI / 2, M.white); chair(g, x + .85, y, 5.2, -Math.PI / 2, M.white); }
  for (const z of [-5.4, -.8]) for (const x of [-6.8, .6]) island(g, x, y, z, 3, M.screen2);
}

// ---------------------------------------------------------------- 옥상
const logoTex = c => { // 와일리 로고 (공식 CI의 SVG 경로)
  const p = new Path2D('M32.874 8.64254L26.5115 21.3093L20.1483 8.64254C20.0661 8.49007 19.9694 8.34572 19.8596 8.21148C19.4532 7.82816 18.9142 7.61445 18.3538 7.61445C17.7935 7.61445 17.2545 7.82816 16.8481 8.21148C16.7416 8.34987 16.6452 8.49556 16.5594 8.64747L10.1962 21.3143L4.02459 9.01386C3.87941 8.72999 3.70519 8.46173 3.50471 8.21332C3.11286 7.8345 2.58589 7.62547 2.03925 7.63202C1.49986 7.63668 0.983894 7.8517 0.602473 8.23075C0.221053 8.60979 0.00469132 9.12256 0 9.65859C0.00874682 10.0704 0.136054 10.4711 0.366836 10.8132L8.29827 26.6002C8.43037 26.8448 8.58735 27.0753 8.76673 27.288C8.94459 27.4875 9.16453 27.6454 9.41088 27.7507C9.65722 27.856 9.92389 27.9059 10.1919 27.897C10.4626 27.9018 10.7313 27.8501 10.9807 27.7452C11.23 27.6403 11.4544 27.4846 11.6394 27.288C11.8295 27.0754 11.9875 26.8364 12.1085 26.5786L18.3495 14.1366L24.6079 26.6008C24.7285 26.8523 24.8866 27.0842 25.077 27.2887C25.2586 27.4834 25.4793 27.6381 25.7247 27.743C25.9702 27.8479 26.235 27.9006 26.5022 27.8977C26.773 27.9026 27.0418 27.8509 27.2913 27.746C27.5407 27.6411 27.7652 27.4853 27.9503 27.2887C28.1464 27.0808 28.3048 26.8408 28.4187 26.5793L34.648 14.1699L40.5346 25.8699L36.9655 32.7981C36.7852 33.164 36.6944 33.5669 36.7003 33.9743C36.6967 34.2398 36.7473 34.5032 36.849 34.7488C36.9507 34.9943 37.1014 35.2168 37.292 35.4029C37.4788 35.5963 37.7038 35.7491 37.9529 35.8518C38.202 35.9545 38.4699 36.0048 38.7395 35.9996C39.01 36.0022 39.2781 35.9495 39.5273 35.845C39.7765 35.7404 40.0014 35.5862 40.1882 35.3918C40.4168 35.1783 40.603 34.9241 40.7372 34.6424L52.8104 10.5466C52.9555 10.2634 53.0335 9.95104 53.0384 9.63334C53.0435 9.36538 52.9928 9.09929 52.8895 8.85174C52.7861 8.60419 52.6324 8.38054 52.438 8.19485C52.2507 8.00563 52.0269 7.85603 51.78 7.75507C51.533 7.65411 51.268 7.60389 51.001 7.6074C50.7315 7.60035 50.4634 7.6489 50.2138 7.75002C49.9641 7.85113 49.7382 8.0026 49.5504 8.19485C49.3508 8.41861 49.1864 8.67106 49.0628 8.94365L42.8186 21.3481L36.6222 9.05143C36.4694 8.714 36.2645 8.40236 36.0149 8.12774C35.6455 7.78503 35.157 7.59768 34.6517 7.60494C34.289 7.60384 33.9327 7.69955 33.62 7.88207C33.3073 8.0646 33.0496 8.32723 32.874 8.64254Z M86.4308 12.2103C85.3066 11.7182 84.0576 11.58 82.8519 11.8143C81.6463 12.0486 80.5417 12.6441 79.6867 13.5208C78.5528 14.6476 77.9152 16.1755 77.9138 17.769C77.9125 19.3626 78.5475 20.8915 79.6795 22.0202C80.8115 23.1489 82.3479 23.7851 83.9514 23.7891C85.5549 23.793 87.0945 23.1645 88.2321 22.0414C88.2452 22.0279 88.2606 22.0149 88.2724 21.9995C88.4609 21.8092 88.6863 21.659 88.9351 21.5581C89.1839 21.4573 89.4507 21.4078 89.7193 21.4127C89.9922 21.409 90.2629 21.4601 90.5155 21.5628C90.768 21.6656 90.9971 21.8179 91.1891 22.0106C91.3862 22.1971 91.5422 22.4221 91.6475 22.6715C91.7527 22.9209 91.8049 23.1892 91.8007 23.4596C91.8043 23.7314 91.7518 24.0011 91.6466 24.2521C91.5415 24.5031 91.3858 24.73 91.1891 24.919C91.1749 24.9319 91.1618 24.9461 91.1488 24.9597C89.9574 26.1182 88.4979 26.9683 86.8986 27.4353C85.2992 27.9023 83.609 27.9719 81.9763 27.638C80.3436 27.304 78.8184 26.5768 77.5346 25.5201C76.2508 24.4635 75.2478 23.1097 74.6135 21.5777C73.9793 20.0457 73.7333 18.3824 73.8971 16.7339C74.061 15.0854 74.6296 13.502 75.5531 12.1229C76.4766 10.7438 77.7268 9.61121 79.1938 8.82451C80.6607 8.03781 82.2996 7.62111 83.9665 7.61101C85.2615 7.58665 86.5469 7.83478 87.7385 8.3391C88.9301 8.84343 90.0009 9.59255 90.8805 10.5373C91.267 10.9589 91.4733 11.5134 91.4558 12.0835C91.4383 12.6536 91.1985 13.1946 90.787 13.5922L85.3167 19.2642C85.1238 19.4548 84.8944 19.6051 84.6421 19.7061C84.3897 19.8071 84.1196 19.8568 83.8475 19.8523C83.5724 19.8599 83.2985 19.8117 83.0427 19.7106C82.787 19.6094 82.5546 19.4575 82.36 19.264C82.1653 19.0706 82.0124 18.8397 81.9106 18.5855C81.8089 18.3313 81.7603 18.0592 81.768 17.7857C81.7636 17.5154 81.8138 17.2469 81.9155 16.9961C82.0173 16.7453 82.1686 16.5174 82.3604 16.3257L86.4308 12.2103Z');
  const cv = document.createElement('canvas'); cv.width = 1104; cv.height = 432; const x = cv.getContext('2d');
  x.scale(12, 12); x.fillStyle = x.strokeStyle = c; x.fill(p); x.lineCap = 'round'; x.lineWidth = 4.16;
  for (const [a, b, d] of [[59.214, 2.08, 25.81], [67.543, 9.69, 25.81], [67.543, 2.08, 2.12]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a, d); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t;
};
const signs = [];
function sign(g, x, y, z, w, ry = 0, c = '#7d23f4', layers = 4) {
  const t = logoTex(c), h = w * 36 / 92;
  for (let i = 0; i < layers; i++) { // 얇은 판을 겹쳐 입체 글자처럼 보이게 한다
    const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0, roughness: .5, color: i === layers - 1 ? '#fff' : '#9a86c4' });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); const d = .03 + i * .05;
    s.position.set(x + Math.sin(ry) * d, y, z + Math.cos(ry) * d); s.rotation.y = ry; g.add(s); if (i === layers - 1) signs.push(m);
  }
}
{
  const g = F.R, y = Y.R;
  box(g, M.slab, 0, y - SL, (Z0 + TZ) / 2, W - .3, SL, TZ - Z0 - .3); box(g, M.slab, (CX + X1) / 2, y - SL, (TZ + Z1) / 2, X1 - CX - .3, SL, Z1 - TZ - .1); ceilingLights('R', TZ);
  box(g, M.turf, (X0 + CX) / 2, y, -5.75, CX - X0 - .3, .05, 4.6); box(g, M.deck, (X0 + CX) / 2, y, -.2, CX - X0 - .3, .09, 6.5);
  const rim = (axis, p, a, b) => { solid(g, axis, p, a, b, y - SL, SL + 1.1, M.stone, .4); solid(g, axis, p, a, b, y + 1.1, .09, M.white, .56); };
  rim('x', TZ, X0 - .2, CX); rim('x', Z0, X0 - .2, X1 + .2); rim('z', X0, Z0, TZ);
  solid(g, 'x', TZ - .24, X0 + .2, CX, y, 1.1, M.white, .06); solid(g, 'x', Z0 + .24, X0 + .2, CX, y, 1.1, M.white, .06); solid(g, 'z', X0 + .24, Z0, TZ, y, 1.1, M.white, .06);
  // 옥탑과 간판
  const ph = 3.5; box(g, M.stone, (CX + X1) / 2, y - SL, 1.2, X1 - CX + .4, ph + SL, 14.4); box(g, M.white, (CX + X1) / 2, y + ph, 1.2, X1 - CX + .6, .16, 14.6);
  box(g, M.steel, CX - .24, y + .09, -1, .05, 2.1, 1); sign(g, (CX + X1) / 2, y + 1.75, 8.4, 3.7);
  sign(g, X1 + .2, y + 1.6, 3.2, 6.6, Math.PI / 2);
  for (const z of [-7.2, -6]) { box(g, M.white, 8.3, y + ph + .16, z + 6, 1.7, 1.2, .9); cyl(g, M.black, 8.3, y + ph + 1.36, z + 6, .7, .05, .7); }
  // 옥상 모임
  for (const [x, z] of [[-7.4, -.6], [-2.6, .5], [2.4, -.8]]) { box(g, M.white, x, y + .78, z, 2.2, .06, .8); for (const a of [-1, 1]) box(g, M.steel, x + a, y + .09, z, .05, .7, .7); for (let i = 0; i < 5; i++) cyl(g, [M.orange, M.white, M.yellow][i % 3], x - .8 + i * .4, y + .84, z + (i % 2 ? .15 : -.15), .2, .06 + (i % 3) * .07, .2); }
  [[-8.2, .6, 3], [-7, .5, 3.3], [-8.5, -1.8, .2], [-6.5, -1.9, -.2], [-5.6, -.5, -1.4], [-3.6, 1.6, 2.9], [-2.1, 1.7, 3.3], [-3.3, -.8, .2], [-1.7, -.9, -.3], [-.6, .4, -1.5], [1.6, .4, 3], [3.1, .3, 3.4], [2, -2.1, 0], [4.4, -.8, -1.6], [.2, -2.4, .7], [5.2, 1.6, -2.4]].forEach(([x, z, r], i) => person(g, x, y + .09, z, r, i % 4 === 3 ? M.white : i % 7 === 5 ? M.black : M.purple));
  for (const x of [-10, -4.7, .6, 5.9]) for (const z of [-3.2, 2.6]) cyl(g, M.black, x, y, z, .06, 3, .06);
  for (const z of [-3.2, 2.6]) for (let i = 0; i <= 26; i++) { const t = (i % 9) / 9; if (i < 27) put('sph', g, M.warm, -10 + i * .611, y + 3 - Math.sin(t * Math.PI) * .45, z, .13, .13, .13); }
  for (let i = 0; i < 3; i++) { box(g, M.white, -9 + i * 3.1, y + .05, -7.2, 2.2, .45, .8); for (let j = 0; j < 5; j++) put('ico', g, j % 2 ? M.leaf : M.shrub, -9.8 + i * 3.1 + j * .42, y + .7, -7.2, .62, .75, .62, rnd(0, 6)); }
}

// 지하철 출입구. no를 주면 간판에 출구 번호를 크게 쓴다
function exit(g, px, pz, no) {
  const o = at(g, px, 0, pz, 0);
  o('box', M.black, 0, .004, 0, 5.4, .012, 2.6); for (let i = 0; i < 6; i++) o('box', M.slab, -1.6 + i * .5, .006, 0, .3, .02, 2.2);
  for (const z of [-1.35, 1.35]) { o('box', M.stone, 0, 0, z, 5.8, .8, .22); o('box', M.clear, 0, .8, z, 5.6, 1.7, .05); for (let i = 0; i < 4; i++) o('box', M.frame, -2.75 + i * 1.83, .8, z, .08, 1.8, .1); }
  o('box', M.stone, -2.8, 0, 0, .22, .8, 2.6); o('box', M.clear, 0, 2.62, 0, 6.6, .08, 3.2); o('box', M.frame, 0, 2.55, 1.6, 6.6, .16, .08); o('box', M.frame, 0, 2.55, -1.6, 6.6, .16, .08);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 768; const x = cv.getContext('2d');
  x.fillStyle = '#17131f'; x.fillRect(0, 0, 512, 768); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#747f00'; x.beginPath(); x.arc(150, 190, 95, 0, 7); x.fill(); x.fillStyle = '#fabe00'; x.beginPath(); x.roundRect ? x.roundRect(270, 130, 200, 120, 60) : x.rect(270, 130, 200, 120); x.fill();
  x.font = `700 120px ${opt.font || 'sans-serif'}`; x.fillStyle = '#fff'; x.fillText('7', 150, 198); x.font = `700 44px ${opt.font || 'sans-serif'}`; x.fillStyle = '#17131f'; x.fillText('수인분당', 370, 194);
  x.fillStyle = '#fff'; x.font = `700 104px ${opt.font || 'sans-serif'}`; x.fillText('강남구청', 256, no ? 560 : 430); x.font = `400 40px ${opt.font || 'sans-serif'}`; x.fillText('Gangnam-gu Office', 256, no ? 660 : 540, 460);
  if (no) { x.fillStyle = '#ffc629'; x.fillRect(166, 290, 180, 180); x.fillStyle = '#17131f'; x.font = `700 150px ${opt.font || 'sans-serif'}`; x.fillText(no, 256, 390); }
  const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 8;
  const pm = new THREE.MeshStandardMaterial({ map: tx, emissive: '#fff', emissiveMap: tx, emissiveIntensity: .25, roughness: .5 }); M.metro = pm;
  const dark = M.black, p = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.55, .26), [dark, dark, dark, dark, pm, pm]); p.position.set(px + 4.3, 3.3, pz + 1.5); if (no) p.rotation.y = Math.PI / 2; /* 보도를 따라 걷는 사람 쪽을 본다 */ p.castShadow = p.userData.cast = true; g.add(p); cyl(g, M.steel, px + 4.3, 0, pz + 1.5, .16, 2.1, .16);
}
// ---------------------------------------------------------------- 역에서 오는 길 (opt.route)
// 위치는 OpenStreetMap에서 잰 값: 와일리 정면을 0으로 두고 역 쪽이 -x. 건물 높이와 생김새는 단순하게 줄였다.
const route = opt.route ? {} : null;
function street(g, plate) {
  Object.assign(M, {
    win: mat('#b3a0e6', { roughness: .4 }), lit: new THREE.MeshStandardMaterial({ color: '#c2b2ee', emissive: '#ffd08a', emissiveIntensity: 0 }),
    shop: new THREE.MeshStandardMaterial({ color: '#f6e7cf', emissive: '#ffcf8c', emissiveIntensity: .1, roughness: .4 }),
    path: new THREE.MeshStandardMaterial({ color: '#ffb800', emissive: '#ffb000', emissiveIntensity: .35 }),
    bike: mat('#2fa866', { roughness: .5 }), go: new THREE.MeshStandardMaterial({ color: '#39d98a', emissive: '#2bff9a', emissiveIntensity: .8 }), stopBlue: mat('#2a55c4'),
  });
  M.mass.color.set('#dfd4f8'); M.massTop.color.set('#efe8ff');
  const A0 = -146.5, A1 = -83, B0 = -68, B1 = -27, S0 = -184, S1 = -160, G0 = -24.5, G1 = -17.5, NZ = 38.2; // 342동, 338동, 선릉로, 학동로50길, 북쪽 보도
  plate(E0, S0, PZa, 18, M.pave); plate(S1, G0, PZa, 18, M.pave); plate(G1, -10.65, -14.5, 18, M.pave);
  plate(-10.65, 10.65, 8.05, 18, M.pave); plate(-10.65, 10.65, -14.5, -8.05, M.pave); plate(10.65, PL, -14.5, 18, M.pave); plate(G1, PL, PZa, -14.5, M.alley, -.06, SL - .06);
  plate(E0, PL, 18, NZ, M.road, -.14, SL - .14); plate(S0, S1, PZa, 18, M.road, -.14, SL - .14); plate(S0, S1, NZ, PZb, M.road, -.14, SL - .14); plate(G0, G1, PZa, 18, M.alley, -.06, SL - .06);
  plate(E0, S0, NZ, PZb, M.pave); plate(S1, PL, NZ, PZb, M.pave);
  for (const [a, b] of [[E0, S0], [S1, G0], [G1, PL]]) box(g, M.white, (a + b) / 2, -.14, 18.08, b - a, .15, .18);
  for (const [a, b] of [[E0, S0], [S1, PL]]) { box(g, M.white, (a + b) / 2, -.14, NZ - .08, b - a, .15, .18); for (const z of [27.95, 28.25]) box(g, M.yline, (a + b) / 2, -.139, z, b - a, .012, .12); }
  for (let x = E0 + 3; x < PL; x += 6.2) if (!(x > S0 - 3 && x < S1 + 3) && Math.abs(x + 141) > 4.5) for (const z of [21.4, 24.6, 31.6, 34.8]) box(g, M.line, x, -.139, z, 3, .012, .13);
  for (let i = 0; i < 19; i++) box(g, M.line, -141, -.138, 18.8 + i * 1.02, 4, .013, .52);
  for (let i = 0; i < 23; i++) box(g, M.line, S0 + 1 + i * 1.02, -.138, 14.6, .52, .013, 3.6);
  for (let i = 0; i < 7; i++) box(g, M.line, G0 + .5 + i, -.055, 12.6, .5, .013, 3.4);
  for (const [z0, z1] of [[PZa, 12], [NZ + 1, PZb]]) box(g, M.yline, (S0 + S1) / 2, -.139, (z0 + z1) / 2, .14, .012, z1 - z0);

  // 건물: 1층 상가 유리와 차양, 위로는 창 격자
  const block = (x0, x1, z0, z1, h, tints) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, n = Math.floor(w / 4), st = w / n, m = Math.floor(d / 4), sd = d / m;
    box(g, M.mass, cx, 0, cz, w, h, d); box(g, M.massTop, cx, h, cz, w - 1, .5, d - 1); box(g, M.massTop, cx, 3.9, cz, w + .5, .5, d + .5); box(g, M.massTop, cx - w * .2, h + .5, cz, 7, 2.4, 6);
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + .5) * st; box(g, M.shop, x, .25, z1 + .02, st - .7, 3.2, .1); box(g, M.frame, x, .25, z1 + .06, .08, 3.2, .1); box(g, M.frame, x, 2.7, z1 + .06, st - .7, .08, .1);
      const t = tints[i % tints.length]; if (t) box(g, t, x, 3.0, z1 + .62, st - .5, .12, 1.3, 0, .3);
      for (let f = 0; 4.9 + f * 3.3 + 2.2 < h; f++) box(g, (i * 7 + f * 5) % 11 < 4 ? M.lit : M.win, x, 5.3 + f * 3.3, z1 + .02, st - 1.5, 1.8, .08);
    }
    for (let i = 0; i < m; i++) for (let f = 0; 4.9 + f * 3.3 + 2.2 < h; f++) for (const x of [x0 - .02, x1 + .02]) box(g, (i * 5 + f * 3) % 9 < 3 ? M.lit : M.win, x, 5.3 + f * 3.3, z0 + (i + .5) * sd, .08, 1.8, sd - 1.5);
  };
  block(A0, A1, -12, 10, 31, [M.violet, null, M.white, null, M.yellow, null]); block(B0, B1, -14, 9, 27.5, [M.white, null, M.violet, null]);
  // 인트로 마지막 장면: 오른쪽 이웃은 제목 아래로 들어오는 낮은 상가
  if (opt.open) { block(18.6, 34, -12, 7.6, 8.4, [M.yellow, null, M.violet, null]); block(38, 58, -12, 8, 7.6, [null, M.white, null, M.violet, null]); block(62, 84, -12, 7.6, 8.8, [M.yellow, null, null, M.violet, null]); for (const x of [36, 46, 56, 67, 78]) tree(g, x, 16.2, .9); }

  // 건물 번호: 걸어오는 사람 쪽을 보는 돌출 간판
  const number = (no, name, x, y, z, c, w = 2.3) => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; const q = cv.getContext('2d'); q.fillStyle = c; q.fillRect(0, 0, 512, 384); q.strokeStyle = '#fff'; q.lineWidth = 10; q.strokeRect(20, 20, 472, 344);
    q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `700 200px ${opt.font || 'sans-serif'}`; q.fillText(no, 256, 160); q.font = `700 64px ${opt.font || 'sans-serif'}`; q.fillText(name, 256, 300, 440);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    const m = M['no' + no] = new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .25, roughness: .5 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(.2, w * .75, w), [m, m, M.frame, M.frame, M.frame, M.frame]); b.position.set(x, y, z + w / 2 + .1); b.castShadow = b.userData.cast = true; g.add(b);
  };
  number('342', 'SK허브블루', -84.4, 5, 10.3, '#2a55c4', 2.4); number('338', '강남파라곤', -46, 5, 9.3, '#2a55c4', 2.8); number('336', '와일리', -11.2, 5, 8.4, '#7d23f4', 2.8);

  exit(g, -104.7, 14.7, '2');
  // 따릉이 대여소
  for (let i = 0; i < 8; i++) { const o = at(g, -86 + i * 1.05, 0, 16.4, 0); for (const z of [-.52, .52]) o('cyl', M.black, -.03, .34, z, .66, .06, .66, 0, 0, Math.PI / 2); o('box', M.bike, 0, .52, 0, .07, .09, .9); o('box', M.bike, 0, .5, -.18, .07, .5, .07); o('box', M.black, 0, 1, -.18, .16, .07, .28); o('box', M.bike, 0, .5, .46, .06, .62, .06); o('box', M.black, 0, 1.12, .44, .56, .05, .05); o('box', M.white, 0, .82, .62, .34, .24, .26); }
  box(g, M.steel, -82.3, 0, 17.3, 8.4, .5, .12); box(g, M.bike, -77.4, 0, 16.6, .9, 2.1, .18); box(g, M.white, -77.4, 1.1, 16.71, .6, .7, .03);
  // 버스정류장
  { const o = at(g, -56, 0, 15.9, 0); o('box', M.frame, 0, 2.5, 0, 6.4, .14, 1.7); o('box', M.clear, 0, .3, -.7, 6, 2.1, .05); for (const x of [-3, 0, 3]) o('box', M.frame, x, 0, -.7, .1, 2.5, .1); o('box', M.walnut, 0, .42, -.35, 3.6, .08, .45); for (const x of [-1.5, 1.5]) o('box', M.frame, x, 0, -.35, .08, .42, .4); o('box', M.screen, 3.05, .5, 0, .1, 1.7, 1.1);
    cyl(g, M.steel, -51.4, 0, 17, .1, 3.2, .1); box(g, M.stopBlue, -51.4, 2.5, 17, .9, .9, .08); box(g, M.white, -51.4, 2.75, 17.05, .5, .3, .02); }
  // 두 건물 사이 쉼터
  for (const x of [-79.5, -75.5, -71.5]) { box(g, M.stone, x, 0, 3, 2.6, .5, 2.6); tree(g, x, 3, .72); }
  // 가로수, 가로등, 신호등
  for (let x = -49.8; x > -157; x -= 8.4) if (Math.abs(x + 103.5) > 12.5 && Math.abs(x + 56) > 11 && Math.abs(x + 82) > 7.5 && Math.abs(x + 141) > 4.5) tree(g, x, 16.3, rnd(.88, 1.02));
  for (let x = -52; x > -157; x -= 11) if (Math.abs(x + 141) > 5) tree(g, x, NZ + 2.2, rnd(.85, 1));
  for (const x of [-190, -194.5]) tree(g, x, 12, .9);
  const post = (x, z, s) => { cyl(g, M.black, x, 0, z, .13, 6.4, .13); box(g, M.black, x, 6.4, z + s * .8, .12, .1, 1.8); box(g, M.lamp, x, 6.3, z + s * 1.4, .3, .09, .8); };
  for (const x of [-26, -64, -120, -134, -154]) post(x, 17.3, 1); for (const x of [-20, -75, -110]) post(x, NZ + .8, -1);
  for (const [x, z] of [[-137.8, 17.4], [-158.8, 11.6], [-137.8, NZ + .6]]) { cyl(g, M.black, x, 0, z, .12, 3.2, .12); box(g, M.black, x, 2.5, z, .34, .8, .26); box(g, M.tail, x - .18, 2.95, z, .03, .2, .16); box(g, M.go, x - .18, 2.6, z, .03, .2, .16); }
  for (const [x, z, a, t] of [[-118, 12.2, 1.6, M.white], [-116.9, 12.5, 1.6, M.denim], [-89, 11.6, -1.5, M.steel], [-66, 14.6, -1.6, M.steel], [-57.2, 15.4, .2, M.violet], [-54.6, 15.3, -.2, M.black], [-37, 11.8, -1.5, M.white], [-143, 16, 0, M.orange], [-149, 12, 1.4, M.black], [-98, NZ + 3, 1.5, M.white]]) person(g, x, 0, z, a, t);

  // 걷는 길: 출구 입구 → 와일리 현관
  const curve = new THREE.CatmullRomCurve3([[-101.4, 14.7], [-98.6, 14.6], [-94, 12.9], [-80, 12.6], [-56, 12.6], [-28, 12.6], [-12, 12.9], [0, 12.9], [3.8, 11.6], [4.4, 9.2]].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); curve.arcLengthDivisions = 600;
  const len = curve.getLength(), n = Math.floor(len / 1.15), trail = new THREE.InstancedMesh(geos.box, M.path, n), wide = new THREE.InstancedMesh(geos.box, M.path, n), q = new THREE.Vector3();
  for (let i = 0; i < n; i++) { const u = (i + .5) / n; curve.getPointAt(u, dummy.position); curve.getTangentAt(u, q); dummy.position.y = dummy.position.x > G0 && dummy.position.x < G1 ? -.03 : .012; dummy.rotation.set(0, Math.atan2(-q.z, q.x), 0); dummy.scale.set(.66, .03, .3); dummy.updateMatrix(); trail.setMatrixAt(i, dummy.matrix); dummy.scale.set(1.18, .05, 1.1); dummy.updateMatrix(); wide.setMatrixAt(i, dummy.matrix); }
  trail.frustumCulled = wide.frustumCulled = wide.visible = false; g.add(trail, wide); // wide: 멀리서 볼 때 쓰는 굵은 선

  // 걸어가는 사람: 다리와 팔을 따로 움직인다
  const W = new THREE.Group(), limb = (x, y) => { const l = new THREE.Group(); l.position.set(x, y, 0); W.add(l); return l; }; W.scale.setScalar(1.12); g.add(W);
  put('sph', W, M.purple, 0, 1.08, 0, .52, .78, .36); box(W, M.yellow, 0, .86, -.27, .38, .5, .22); box(W, M.orange, 0, .9, -.39, .24, .18, .05); put('sph', W, M.skin, 0, 1.6, .02, .25, .29, .26); put('sph', W, M.black, 0, 1.66, -.03, .29, .27, .28);
  const legs = [limb(-.1, .84), limb(.1, .84)], arms = [limb(-.27, 1.34), limb(.27, 1.34)];
  for (const l of legs) { cyl(l, M.denim, 0, -.84, 0, .17, .84, .19); box(l, M.white, 0, -.84, .05, .15, .09, .28); }
  for (const l of arms) cyl(l, M.purple, 0, -.56, 0, .13, .56, .13);
  const p = new THREE.Vector3(), tan = new THREE.Vector3();
  // m: 출구에서 걸어온 거리(m), step: 걸음 박자(라디안). 사람과 길 안내선을 그 자리에 맞춘다
  const walkTo = (m, step = m * 4.4) => { const u = Math.min(1, Math.max(0, m / len)), sw = u > 0 && u < 1 ? Math.sin(step) : 0; curve.getPointAt(u, p); curve.getTangentAt(u, tan);
    W.position.set(p.x, (p.x > G0 && p.x < G1 ? -.06 : 0) + Math.abs(sw) * .03, p.z); W.rotation.y = Math.atan2(tan.x, tan.z); legs[0].rotation.x = sw * .55; legs[1].rotation.x = -sw * .55; arms[0].rotation.x = -sw * .5; arms[1].rotation.x = sw * .5;
    trail.count = Math.min(n, Math.ceil(u * n) + 14); return p; };
  Object.assign(route, { len, walkTo, trail, wide, walker: W, xs: { exit: -104.7, bike: -82, bus: -56, side: -21 } }); walkTo(0);
}
// ---------------------------------------------------------------- 대지와 거리
const PL = opt.open ? 104 : 34, PZa = -21, PZb = opt.route ? 45 : 31, E0 = opt.route ? -200 : -PL; // E0: 역 쪽 끝
{
  const g = F[1], t = SL;
  // 지상판: 건물 자리만 비운다
  const plate = (x0, x1, z0, z1, m, y = 0, h = t) => box(g, m, (x0 + x1) / 2, y - h, (z0 + z1) / 2, x1 - x0 + .04, h, z1 - z0 + .04);
  if (opt.route) street(g, plate);
  else {
  plate(-PL, PL, 8.05, 18, M.pave); plate(-PL, PL, -14.5, -8.05, M.pave); plate(-PL, -10.65, -8.05, 8.05, M.pave); plate(10.65, PL, -8.05, 8.05, M.pave);
  plate(-PL, PL, 18, PZb, M.road, -.14, t - .14); plate(-PL, PL, PZa, -14.5, M.alley, -.06, t - .06);
  box(g, M.white, 0, -.14, 18.08, PL * 2, .15, .18);
  for (let i = 0; i < 11; i++) for (const z of [21.4, 24.6]) box(g, M.line, -31 + i * 6.2, -.139, z, 3, .012, .13);
  for (const z of [27.95, 28.25]) box(g, M.yline, 0, -.139, z, PL * 2, .012, .12);
  for (let i = 0; i < 12; i++) box(g, M.line, -22, -.138, 18.8 + i * 1.02, 4, .013, .52);
  }
  // 진입 마당, 가로수, 화단
  box(g, M.tile, -1.6, 0, 11, 17, .02, 4.6);
  for (const x of opt.open ? [-13.4, 8.2, 17, 27] : opt.route ? [-13.4, -4.8, 8.2, 17, 27] : [-18.6, -11.6, -4.8, 8.2, 17, 27]) tree(g, x, 16.2, x === -4.8 || x === 8.2 ? .8 : rnd(.95, 1.1));
  for (const [x, z, w] of [[-9, 10.6, 3.4], [-2.6, 10.6, 3.4], [9.6, 10.4, 3]]) { box(g, M.stone, x, 0, z, w, .5, 1); for (let j = 0; j < w * 3; j++) put('ico', g, j % 3 ? M.shrub : M.leaf2, x - w / 2 + .3 + j * .31, .62, z + rnd(-.2, .2), .6, .55, .7, rnd(0, 6)); }
  // 간판 기둥
  box(g, M.frame, 12.4, 0, 12.8, 1.7, 3.6, .4); sign(g, 12.4, 2.7, 13, 1.4, 0, '#ffffff', 1);
  // 지하 주차장 입구
  box(g, M.stone, 11.35, 0, -2.6, .3, 2.9, 7); box(g, M.stone, 14.6, 0, -2.6, .3, 2.9, 7); box(g, M.white, 13, 2.9, -2.6, 3.8, .3, 7.4); box(g, M.black, 13, 0, -2.2, 3, 2.9, 6); box(g, M.yellow, 13, 2.62, .93, 3, .24, .06); box(g, M.road, 13, .004, 4.8, 3, .01, 8);
  // 이웃 건물은 단순한 덩어리
  const mass = (x, z, w, d, h) => { box(g, M.mass, x, 0, z, w, h, d); box(g, M.massTop, x, h, z, w - .8, .25, d - .8); for (let i = 1; i < h / 3.4; i++) box(g, M.massTop, x, i * 3.4, z, w + .12, .18, d + .12); };
  if (!opt.route) mass(-24.6, -2, 15, 21, 13.6);
  if (!opt.open) mass(25.6, -2.4, 14.6, 20, 17);
  if (!opt.route) exit(g, -28.6, 13.4);
  // 가로등과 행인
  for (const lx of opt.route ? [1.6, 21] : [-15.2, 1.6, 21]) { cyl(g, M.black, lx, 0, 17.3, .13, 6.4, .13); box(g, M.black, lx, 6.4, 18.1, .12, .1, 1.8); box(g, M.lamp, lx, 6.3, 18.7, .3, .09, .8); }
  person(g, -4.6, 0, 13.6, 1.6); person(g, -5.5, 0, 13.9, 1.6); person(g, opt.open ? 15.2 : 3.4, .02, opt.open ? 11.2 : 11.6, 3.1); if (opt.open) thrower('start', g, -100.9, 0, 14.5, Math.PI / 2, M.purple); if (!opt.route) person(g, -19, 0, 14, -1.4, M.white); person(g, 15.6, 0, 14.4, 1.3, M.yellow); if (!opt.route) person(g, -25.6, 0, 12.4, 2, M.black);
  carAt(g, 5, -.06, -17.8, 0, M.car2); carAt(g, -13, -.06, -17.8, 0, M.car);
}
// 땅속: 지하층 둘레를 채운 블록
{
  const top = -SL, bot = -7.9, h = top - bot, b = (x0, x1, z0, z1, y = bot, hh = h) => box(earth, M.soil, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, hh, z1 - z0);
  b(-PL, -PX - .02, PZa, PZb); b(PX + .02, PL, PZa, PZb); b(-PX - .02, PX + .02, PZa, PZ0 - .02); b(-PX - .02, PX + .02, PZ1 + .02, PZb); b(-PX - .02, PX + .02, PZ0 - .02, PZ1 + .02, bot - .4, .9);
  b(-PL, PL, PZa, PZb, bot - .4, .4);
  if (opt.route) { const far = new THREE.Group(); scene.add(far); box(far, M.soil, (E0 - PL) / 2 - .01, bot - .4, (PZa + PZb) / 2, -PL - E0, h + .4, PZb - PZa); }
  box(block, M.soil, 0, bot - .4, (PZa + PZb) / 2, PL * 2, h + .4, PZb - PZa);
}
flush();

// ---------------------------------------------------------------- 달리는 차
const cars = [[M.bus, 19.75, 5.2, -1, -9], [M.car, 23, 7.4, -1, 7], [M.taxi, 26.2, 8.2, -1, -6], [M.car2, 26.2, 8.2, -1, 23], [M.car2, 29.7, 6.8, 1, 13], [M.taxi, 29.7, 6.8, 1, -17], ...(opt.route ? [[M.bus, 19.75, 5.2, -1, -118], [M.car, 23, 7.4, -1, -62], [M.car2, 23, 7.4, -1, -150], [M.taxi, 26.2, 8.2, -1, -95], [M.car, 26.2, 8.2, -1, -178], [M.car, 29.7, 6.8, 1, -78], [M.taxi, 29.7, 6.8, 1, -140], [M.bus, 36.5, 5.4, 1, -50], [M.car2, 33.2, 7.8, 1, -110], [M.car, 33.2, 7.8, 1, -24], [M.taxi, 36.5, 5.4, 1, -160]] : [])].map(([m, z, v, s, x]) => {
  const g = new THREE.Group(); g.userData.flat = true; g.position.set(x, -.14, z); g.rotation.y = s > 0 ? 0 : Math.PI;
  if (m === M.bus) { box(g, m, 0, .45, 0, 10.6, 2.6, 2.4); box(g, M.black, .1, 1.5, 0, 10.2, 1, 2.44); box(g, M.white, 0, 3.05, 0, 9.6, .14, 2.1); for (const a of [-3.4, 3.4]) for (const b of [-1.05, 1.05]) put('cyl', g, M.black, a, .45, b - .13, .95, .26, .95, 0, Math.PI / 2); for (const b of [-.85, .85]) box(g, M.lamp, 5.3, .8, b, .05, .24, .4); }
  else carAt(g, 0, 0, 0, 0, m);
  box(g, M.black, 0, .008, 0, m === M.bus ? 10.4 : 4.3, .01, m === M.bus ? 2.3 : 1.7);
  scene.add(g); return { g, v: v * s };
});
flush();
for (const c of cars) F[1].add(c.g);

// ---------------------------------------------------------------- 빛
const hemi = new THREE.HemisphereLight('#ffffff', '#b9a4e6', .75); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1dc', 2.6); sun.position.set(-38, 52, 46); sun.target.position.set(0, 4, 2); sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 40, bottom: -34, near: 10, far: 150 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .04; sun.shadow.radius = 3;
scene.add(sun, sun.target);
const glow = [['1', -2, 3.2, 2.5, '#ffb566', 260], ['4', -3, 2.4, 3.5, '#dcc4ff', 330], ['5', -2, 2.4, 3.5, '#dcc4ff', 330], ['7', -2, 2.4, -1, '#ffe3bd', 150], ['6', -2, 2.4, 3, '#ffe3bd', 150], ['2', -2, 2.4, 3, '#ffe3bd', 150], ['3', -2, 2.4, 3, '#ffe3bd', 150], ['R', -2, 3.2, 0, '#ffb14a', 90], ['1', 3, 5.6, 17, '#ffc98a', 120], ...(opt.route ? [['1', -99, 4.6, 13, '#ffd9a0', 130], ['1', -58, 4.6, 14, '#ffd9a0', 130]] : [])].map(([k, x, y, z, c, p]) => { const l = new THREE.PointLight(c, 0, 20, 1.8); l.position.set(x, Y[k] + y, z); F[k].add(l); return [l, p, k]; });
gl.physicallyCorrectLights = true;

const A = new THREE.Color(), B2 = new THREE.Color(), mix = (a, b, t, out) => out.copy(A.set(a)).lerp(B2.set(b), t);
// n: 0 낮, 1 밤. level: 층별 조명 배율(생략하면 1), sign: 로고 밝기 배율
function light(n, level = {}, sign = 1) {
  gl.toneMappingExposure = 1 + n * .12;
  mix('#ffffff', '#a89bf0', n, hemi.color); mix('#b9a4e6', '#4a2f96', n, hemi.groundColor); hemi.intensity = 1.25 - n * .55;
  mix('#fff1dc', '#c3bcff', n, sun.color); sun.intensity = 4.1 - n * 3.2;
  for (const m of Object.values(M)) if (m.isMaterial) { m.userData.env ??= m.envMapIntensity; m.envMapIntensity = m.userData.env * (1 - n * .82); }
  M.lamp.emissiveIntensity = .5 + n * 2.2; M.warm.emissiveIntensity = .4 + n * 4; M.screen.emissiveIntensity = .7 + n * 1.2; M.screen2.emissiveIntensity = .35 + n * .3; M.tail.emissiveIntensity = .3 + n * 2; M.metro.emissiveIntensity = .15 + n * .75;
  if (route) { M.lit.emissiveIntensity = n * .85; M.shop.emissiveIntensity = .08 + n * .9; M.path.emissiveIntensity = .3 + n * .5; for (const k of ['no342', 'no338', 'no336']) M[k].emissiveIntensity = .2 + n * .5; mix('#dfd4f8', '#4b3d80', n, M.mass.color); mix('#efe8ff', '#6656a0', n, M.massTop.color); mix('#b3a0e6', '#21153f', n, M.win.color); }
  mix('#5b1cb8', '#7a1fa8', n, M.soil.color);
  M.purple.emissive.set('#7d23f4'); M.purple.emissiveIntensity = n * .22; M.glass.opacity = .42 - n * .2;
  for (const s of signs) s.emissiveIntensity = n * 1.5 * sign;
  for (const [l, p, k] of glow) l.intensity = p * n * (level[k] ?? 1);
  for (const k in ceil) ceil[k].emissiveIntensity = (.5 + n * 2.2) * (n > .5 ? level[k] ?? 1 : 1);
}

// 해와 그림자 범위를 보고 있는 곳으로 옮긴다. half: 그림자를 계산할 반지름(m)
const aim = (x, half = 46) => { x = Math.round(x * 2) / 2; if (sun.target.position.x === x && sun.shadow.camera.right === half) return false; sun.position.x = x - 38; sun.target.position.x = x; const k = half / 46, e = half - 46; Object.assign(sun.shadow.camera, { left: -half, right: half, top: 40 * k, bottom: -34 * k, near: 10 - e, far: 150 + e }); sun.shadow.camera.updateProjectionMatrix(); sun.target.updateMatrixWorld(); return true; };
const pit = v => { earth.visible = F.B1.visible = F.B2.visible = v; block.visible = !v; };
pit(false);
// up인 층(들어 올린 층)은 그림자를 끈다
const shade = up => { for (const f of ORDER) F[f].traverse(o => { if (o.userData.cast !== undefined) o.castShadow = o.userData.cast && !up(f); }); };

return { scene, F, lift, ORDER, Y, X0, Z1, M, crew, throwers, cars, signs, earth, light, pit, shade, route, aim, span: [E0 + 4, opt.route ? PL - 3 : 36] };
}
if (typeof module === 'object' && module.exports) module.exports = { createWylie };
