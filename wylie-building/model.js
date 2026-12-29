// 와일리 빌딩 3D 모형의 본체. 웹 페이지(building.js)와 릴스(../wylie-reel)가 함께 쓴다.
// 단위는 미터, y가 위, +z가 학동로(북쪽), -x가 강남구청역(동쪽).
// opt.route: 강남구청역 2번 출구부터 이어지는 실제 거리(약 105m)와 걸어가는 사람을 더한다.
// opt.open: 종이비행기가 지나갈 길을 연다. 1층 현관문과 미닫이 유리문. 2번 출구와 4층에 팔을 움직이는 사람(throwers)을 세운다.
// opt.follow: 사람 바로 뒤를 낮게 따라가는 릴스 2편용. 카메라가 지나가는 2번 출구와 흰 쉘터를 단순하게 둔다.
// opt.kit: 영상의 실사 모드. 나무, 차, 사람, 재료를 ../wylie-reel/src/real 것으로 바꿔 끼운다. 웹 페이지는 쓰지 않는다.
// opt.lift: 영상에서 타는 엘리베이터. 1층과 4층의 문 자리를 비워 두고, 문과 칸은 ../wylie-reel/src/real/elevator.ts가 단다.
// opt.crowd: 자리마다 앉은 사람을 더하고, 서 있는 사람을 움직일 수 있게 따로 만든다.
function createWylie(THREE, gl, opt = {}) {
// ---------------------------------------------------------------- 외관 설정
// 와일리 외벽은 카카오맵 로드뷰(2026년 7월)에 맞췄다: 1층 돌벽, 2층 띠 유리, 3~6층 전면 유리벽, 7층 작은 창 띠, 오른쪽 끝 세로 유리.
const LOOK = {
  panel: '#dfdcd5',      // 와일리 외벽 돌판
  curtain: '#2f78ba',    // 와일리 유리벽
  bar: '#4f6b7a',        // 유리벽의 가는 살
  beam: '#5d7470',       // 층 사이의 굵은 가로살
  frontPanes: 24,        // 정면 유리 칸 수 (3칸이 2.2m)
  sidePanes: 22,         // 골목 쪽 유리 칸 수
  stone: '#cdc5b9',      // 거리의 돌
  frame: '#2c2933',      // 창틀
  glass: '#8fa9bd',      // 1층과 뒤쪽 창 유리
  pier: .34,             // 뒤쪽 창 사이 기둥 폭
};
const W = 21.6, D = 16.4;               // 기준층 폭, 깊이 (연면적에서 역산)
const X0 = -W / 2, X1 = W / 2, Z0 = -D / 2, Z1 = D / 2;
const CX = 6.8;                         // 이 선부터 오른쪽이 계단·엘리베이터 코어
const TZ = 3.2;                         // 옥상 모임 자리는 여기까지, 그 앞은 화분과 탁자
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
  m.customProgramCacheKey = () => [len, row, joint, vary, stagger].join(); m.userData.joint = [len, row, joint, vary, stagger];
  return m;
}
const M = {
  stone: joints(mat(LOOK.stone), .9, .22, .022, .16), panel: joints(mat(LOOK.panel), .9, .45, .014, .06, 0), pale: mat('#d7e2dc'), blind: mat('#e3eee6', { emissive: '#ffe9c4', emissiveIntensity: 0 }),
  brick: joints(mat('#cfccc6'), .6, .11, .016, .2),
  slab: mat('#dcd8d2'), plaster: mat('#efece8'), concrete: mat('#a9a29a'),
  frame: mat(LOOK.frame, { roughness: .45, metalness: .5, envMapIntensity: .8 }),
  steel: mat('#c3c1c9', { roughness: .3, metalness: .85, envMapIntensity: 1 }),
  glass: new THREE.MeshStandardMaterial({ color: LOOK.glass, roughness: .06, metalness: .55, transparent: true, opacity: .42, depthWrite: false, envMapIntensity: 1.25 }),
  curtain: new THREE.MeshStandardMaterial({ color: LOOK.curtain, roughness: .07, metalness: .6, transparent: true, opacity: .74, depthWrite: false, envMapIntensity: 1.3 }),
  bar: mat(LOOK.bar, { roughness: .45, metalness: .4, envMapIntensity: .7 }), beam: mat(LOOK.beam, { roughness: .5, metalness: .3, envMapIntensity: .6 }), fin: mat('#cdbf9e'),
  clear: new THREE.MeshStandardMaterial({ color: '#dfe9f2', roughness: .05, metalness: .2, transparent: true, opacity: .24, depthWrite: false }),
  carpet: mat('#8d8a96'), tile: joints(mat('#d6c6b0'), 1.2, 1.2, .012, .06, 0),
  wood: joints(mat('#c08a52'), 2.2, .14, .008, .22), walnut: mat('#5d3a26'),
  deck: joints(mat('#8b4a34'), 2.4, .15, .014, .24), turf: mat('#2f9a5c'),
  white: mat('#f8f6fa'), black: mat('#24212b'), purple: mat('#7d23f4', { roughness: .7 }), violet: mat('#b79cff'), awn: mat('#f6f4ee'), balcony: mat('#4a4742'), hedge: mat('#4c8a48', { flatShading: true }),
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
const kit = opt.kit; kit?.M(M);
const jobs = new Map(), dummy = new THREE.Object3D();
function put(geo, g, m, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) {
  if (kit?.soft(geo, g, m, x, y, z, sx, sy, sz, ry)) return;
  const k = [geo, g.id, m.id].join();
  if (!jobs.has(k)) jobs.set(k, { geo, g, m, l: [] });
  dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
  jobs.get(k).l.push(dummy.matrix.clone());
}
const box = (...a) => put('box', ...a), cyl = (...a) => put('cyl', ...a);
function flush() {
  for (const { geo, g, m, l } of jobs.values()) {
    const [G2, m2] = kit?.swap(geo, m) || [geos[geo], m], im = new THREE.InstancedMesh(G2, m2, l.length);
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

// 와일리 유리벽. y0~y1을 유리로 채우고 가는 살을 댄다. rows: 가로살 높이
function glassWall(g, axis, p, a, b, y0, y1, n, rows, { vents = [] } = {}) {
  const s = (b - a) / n, o = Math.sign(p), X = i => a + i * s, bar = (c, d, l, h, t = .15) => solid(g, axis, p, c, d, l, h - l, M.bar, t);
  solid(g, axis, p, a, b, y0, y1 - y0, M.curtain, .04);
  for (let i = 0; i <= n; i++) bar(X(i) - .025, X(i) + .025, y0, y1);
  for (const r of [y0, ...rows, y1 - .05]) bar(a, b, r, r + .05);
  for (const i of vents) { // 살짝 열어 둔 환기창
    const c = X(i + .5), top = rows[1], h = rows[1] - rows[0], t = -.5, w = s - .08;
    for (const [m, q, d] of [[M.frame, w, .02], [kit ? M.glass : M.awn, w - .1, .03]]) axis === 'x' ? put('box', g, m, c, top - h * Math.cos(t), p + o * (.1 - h * Math.sin(t)), q, h, d, 0, t) : put('box', g, m, p + o * (.1 - h * Math.sin(t)), top - h * Math.cos(t), c, d, h, q, 0, 0, -t * o);
  }
}
// 3~6층 유리벽 한 층. 정면과 골목 쪽이 모서리에서 이어진다
const PF = Z1 + .1, PS = X0 - .1; // 유리벽이 서는 자리
function curtain(k) {
  const g = F[k], y = Y[k], first = k === '3', last = k === '6', y0 = first ? y + .3 : y - .1, y1 = last ? y + 2.8 : y + H[k] - SL, rows = [y + .72, y + 1.17, ...(last ? [y + 1.98] : [y + 2.21])], end = CX - .2;
  const vents = { 3: [[6], [4, 5, 15]], 4: [[17], [12]], 5: [[15], [9]], 6: [[15], []] }[k];
  glassWall(g, 'x', PF, X0, end, y0, y1, LOOK.frontPanes, rows, { vents: vents[0] });
  glassWall(g, 'z', PS, Z0, Z1, y0, y1, LOOK.sidePanes, rows, { vents: vents[1] });
  box(g, M.beam, PS, y0, PF, .16, y1 - y0, .16);
  if (first) { solid(g, 'x', Z1, X0 - .2, end, y - SL, SL + .3, M.panel); solid(g, 'z', X0 - .3, Z0, Z1 + .2, y - SL, SL + .3, M.panel, 1); }
  else { solid(g, 'x', PF + .05, X0 - .25, end, y - SL, .25, M.beam, .3); solid(g, 'z', PS - .05, Z0, Z1 + .3, y - SL, .25, M.beam, .3); solid(g, 'x', Z1 - .06, X0, end, y - SL, SL, M.frame, .2); solid(g, 'z', X0 + .06, Z0, Z1, y - SL, SL, M.frame, .2); }
  if (last) { solid(g, 'x', Z1, X0 - .2, end, y1, y + H[k] - SL - y1, M.panel); solid(g, 'z', X0, Z0, Z1 + .2, y1, y + H[k] - SL - y1, M.panel); }
}
// 7층의 작은 창 띠: 두 짝씩 묶이고 사이에 검은 틀, 안쪽은 흰 블라인드
function ribbon(g, axis, p, a, b, y0, h, n) {
  const s = (b - a) / n, i0 = p - Math.sign(p) * .16; solid(g, axis, p, a, b, y0, h, M.glass, .05); solid(g, axis, i0 - Math.sign(p) * .1, a, b, y0, h, M.frame, .04);
  for (let i = 0; i <= n; i++) { const c = a + i * s; solid(g, axis, p, c - .1, c + .1, y0, h, M.black, .2); if (i < n) { solid(g, axis, p, c + s / 2 - .03, c + s / 2 + .03, y0, h, M.frame, .16); for (const [j, q] of [[.1, .94], [s / 2 + .03, (i * 7) % 5 ? .94 : .55]]) solid(g, axis, i0, c + j, c + j + s / 2 - .13, y0 + h * (1 - q), h * q, M.pale, .02); } }
  for (const r of [y0, y0 + h - .07]) solid(g, axis, p, a, b, r, .07, M.black, .2);
}

// ---------------------------------------------------------------- 가구와 사람
function chair(g, x, y, z, r, m = M.black) { if (kit) return kit.chair(g, x, y, z, r, m === M.ash); const o = at(g, x, y, z, r); o('box', m, 0, .42, 0, .46, .07, .46); o('box', m, 0, .5, -.21, .44, .45, .06); o('cyl', M.steel, 0, 0, 0, .07, .42, .07); o('cyl', M.black, 0, 0, 0, .42, .05, .42); }
function desk(g, x, y, z, r, scr, cushion = M.black) { const o = at(g, x, y, z, r); o('box', M.white, 0, .7, 0, 1.35, .05, .68); o('box', M.steel, -.6, 0, 0, .05, .7, .6); o('box', M.steel, .6, 0, 0, .05, .7, .6); o('box', M.black, 0, .95, -.16, .72, .42, .04); o('box', scr, 0, .975, -.135, .67, .37, .012); o('box', M.black, 0, .75, -.18, .06, .22, .04); kit?.desk(g, x, y + .75, z, r); chair(g, x + Math.sin(r) * .72, y, z + Math.cos(r) * .72, r + Math.PI + rnd(-.3, .3), cushion); seated(g, x + Math.sin(r) * .7, y, z + Math.cos(r) * .7, r + Math.PI, scr === M.screen); }
const crew = []; // 영상에서 살짝 움직이는 사람들 { g, x, y, z, r }
function person(g0, x0, y0, z0, r0, top = M.purple) {
  if (kit) return kit.person(g0, x0, y0, z0, r0, top, crew);
  let g = g0, x = x0, y = y0, z = z0, r = r0;
  if (opt.crowd) { g = new THREE.Group(); g0.add(g); g.position.set(x, y, z); g.rotation.y = r; crew.push({ g, x, y, z, r }); x = y = z = r = 0; }
  const o = at(g, x, y, z, r), s = rnd(.94, 1.05); o('cyl', M.denim, -.1, 0, 0, .17, .82 * s, .19); o('cyl', M.denim, .1, 0, 0, .17, .82 * s, .19); o('box', M.white, -.1, 0, .05, .15, .08, .28); o('box', M.white, .1, 0, .05, .15, .08, .28); o('sph', top, 0, 1.1 * s, 0, .5, .74, .34); o('cyl', top, -.27, .78 * s, .03, .13, .56, .13, 0, 0, -.1); o('cyl', top, .27, .78 * s, .03, .13, .56, .13, 0, 0, .1); o('sph', M.skin, 0, 1.6 * s, .02, .25, .29, .26); o('sph', M.black, 0, 1.66 * s, -.03, .29, .27, .28);
}
// 팔을 움직이는 사람. pose(왼팔, 오른팔): 0 내림, π/2 앞으로, π 위로. hand(a, 각도): 손의 위치(사람 기준, a는 -1 오른손, 1 왼손)
const throwers = {};
function thrower(name, g0, x, y, z, r, top) {
  if (kit) { throwers[name] = kit.thrower(g0, x, y, z, r, name); return; }
  const g = new THREE.Group(); g0.add(g); g.position.set(x, y, z); g.rotation.y = r;
  const o = at(g, 0, 0, 0, 0); for (const a of [-.1, .1]) { o('cyl', M.denim, a, 0, 0, .17, .82, .19); o('box', M.white, a, 0, .05, .15, .08, .28); }
  o('sph', top, 0, 1.1, 0, .5, .74, .34); o('sph', M.skin, 0, 1.62, .03, .25, .29, .26); o('sph', M.black, 0, 1.68, -.03, .29, .27, .28);
  const IN = .2, L = .56, arms = [1, -1].map(a => { const p = new THREE.Group(); p.position.set(a * .26, 1.31, .02); g.add(p); const q = at(p, 0, 0, 0, 0); q('cyl', top, 0, -.5, 0, .13, .5, .13); q('sph', top, 0, 0, 0, .17, .17, .17); q('sph', M.skin, 0, -L, 0, .13, .16, .13); return p; });
  const pose = (l, rt) => [l, rt].forEach((t, i) => arms[i].rotation.set(-t, 0, i ? IN : -IN));
  const hand = (a, t) => new THREE.Vector3(a * .26 - a * L * Math.sin(IN), 1.31 - L * Math.cos(IN) * Math.cos(t), .02 + L * Math.cos(IN) * Math.sin(t));
  pose(0, 0); throwers[name] = { g, pose, hand };
}
function sit(g, x, y, z, r, top = M.purple) { if (kit) return kit.sit(g, x, y, z, r, top); const o = at(g, x, y, z, r), s = .97; o('box', M.denim, -.1, .44, .2, .16, .16, .5); o('box', M.denim, .1, .44, .2, .16, .16, .5); o('cyl', M.denim, -.1, 0, .42, .15, .48, .15); o('cyl', M.denim, .1, 0, .42, .15, .48, .15); o('sph', top, 0, .86 * s, 0, .5, .74, .34); o('cyl', top, -.25, .66, .14, .13, .46, .13, 0, .7, 0); o('cyl', top, .25, .66, .14, .13, .46, .13, 0, .7, 0); o('sph', M.skin, 0, 1.36 * s, .03, .25, .29, .26); o('sph', M.black, 0, 1.42 * s, -.02, .29, .27, .28); }
// 자리마다 정해진 순서로 사람을 앉힌다 (rnd를 쓰지 않아 다른 배치는 그대로)
let seat = 0; const seated = (g, x, y, z, r, wy) => { const i = seat++; if (opt.crowd && [0, 2, 3, 5, 7, 8].includes(i % 10)) sit(g, x, y, z, r, wy ? [M.purple, M.purple, M.white, M.purple, M.yellow][i % 5] : [M.white, M.steel, M.denim, M.violet][i % 4]); };
function island(g, x, y, z, n, scr) { for (let i = 0; i < n; i++) { const dx = (i - (n - 1) / 2) * 1.4; desk(g, x + dx, y, z + .36, 0, scr); desk(g, x + dx, y, z - .36, Math.PI, scr); } box(g, scr === M.screen ? M.violet : M.steel, x, y + .7, z, n * 1.4, .42, .04); }
function plant(g, x, y, z, s = 1) { if (kit) return kit.plant(g, x, y, z, s); cyl(g, M.white, x, y, z, .5 * s, .5 * s, .5 * s); for (let i = 0; i < 5; i++) put('ico', g, M.shrub, x + rnd(-.2, .2) * s, y + (.75 + i * .16) * s, z + rnd(-.2, .2) * s, .55 * s, .6 * s, .55 * s, rnd(0, 6)); }
function wing(g, x, y, z, r, m = M.yellow) { if (kit) return kit.wing(g, x, y, z, r, m); const o = at(g, x, y, z, r); o('box', m, 0, .22, 0, .74, .24, .7); o('box', m, 0, .4, -.3, .74, .85, .14, 0, -.12); o('box', m, -.36, .4, -.06, .12, .4, .6); o('box', m, .36, .4, -.06, .12, .4, .6); for (const a of [-.28, .28]) for (const b of [-.26, .26]) o('cyl', M.walnut, a, 0, b, .05, .22, .05); }
function meeting(g, x0, x1, z0, z1, y, h) { // 검은 프레임의 유리 회의실
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  box(g, M.clear, cx, y, z1, w, h, .05); box(g, M.clear, x1, y, cz, .05, h, d);
  for (const x of [x0, cx, x1]) box(g, M.frame, x, y, z1, .07, h, .09);
  box(g, M.frame, cx, y + h - .08, z1, w, .08, .09); box(g, M.frame, x1, y + h - .08, cz, .09, .08, d); box(g, M.frame, cx, y, z1, w, .05, .09);
  box(g, M.walnut, cx, y + .7, cz, w * .56, .07, 1.1); box(g, M.black, cx, y, cz, .5, .7, .5);
  for (let i = -1; i <= 1; i++) { chair(g, cx + i * w * .17, y, cz + .95, Math.PI, M.black); chair(g, cx + i * w * .17, y, cz - .95, 0, M.black); }
  box(g, M.screen, x0 + .3, y + 1.1, cz, .05, .95, 1.7);
}
function tree(g, x, z, s = 1) { if (kit) { box(g, M.soilBed || M.alley, x, .005, z, 1.3, .02, 1.3); return kit.tree(g, x, z, s); } put('cone', g, M.trunk, x, 0, z, .5 * s, 4.6 * s, .5 * s); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = (i ? rnd(.7, 1.6) : 0) * s; put('ico', g, i % 3 ? M.leaf : M.leaf2, x + Math.cos(a) * r, (4.2 + rnd(0, 2.2)) * s, z + Math.sin(a) * r, rnd(1.7, 2.5) * s, rnd(1.5, 2.1) * s, rnd(1.7, 2.5) * s, rnd(0, 6), rnd(0, 6)); } box(g, M.alley, x, .005, z, 1.5, .02, 1.5); }
function carAt(g, x, y, z, r, m) { if (kit) return kit.car(g, x, y, z, r, m === M.taxi ? 'taxi' : null); const o = at(g, x, y, z, r); o('box', m, 0, .32, 0, 4.4, .58, 1.78); o('box', M.black, -.15, .88, 0, 2.5, .5, 1.6); o('box', m, -.15, 1.36, 0, 2.2, .06, 1.52); for (const a of [-1.35, 1.35]) for (const b of [-.8, .8]) o('cyl', M.black, a, .33, b - .1, .66, .2, .66, 0, Math.PI / 2); for (const b of [-.62, .62]) { o('box', M.lamp, 2.2, .58, b, .04, .14, .34); o('box', M.tail, -2.2, .6, b, .04, .14, .34); } }

// ---------------------------------------------------------------- 코어: 엘리베이터와 계단
function core(k) {
  const g = F[k], y = Y[k], h = H[k], c = h - SL, under = k[0] === 'B';
  const m = under ? M.concrete : M.panel;
  if (under) { solid(g, 'z', X1, Z0, Z1, y - SL, h, m); solid(g, 'x', Z1, CX, X1, y - SL, h, m); }
  else {
    // 오른쪽 끝에서 모서리를 감싸는 세로 유리. 1층은 허리 높이부터, 7층은 가로 날개 밑까지
    const S0 = 9.8, S1 = X1 + .2, ZS = Z1 - .7, l = k === '1' ? y + 1.2 : y - SL, u = k === '7' ? y + 2.4 : y + h - SL;
    solid(g, 'z', X1, Z0, ZS, y - SL, h, m);
    solid(g, 'x', Z1 + .12, S0, S1, l, u - l, M.curtain, .05); solid(g, 'z', X1 + .16, ZS, Z1 + .12, l, u - l, M.curtain, .05); box(g, M.bar, X1 + .17, l, Z1 + .13, .09, u - l, .09); solid(g, 'x', Z1 + .12, S0, S0 + .06, l, u - l, M.bar, .12);
    for (let r = l; r < u; r += 1.2) { solid(g, 'x', Z1 + .12, S0, S1, r, .05, M.bar, .1); solid(g, 'z', X1 + .16, ZS, Z1 + .12, r, .05, M.bar, .1); }
    if (k === '1') { solid(g, 'x', Z1, S0, S1, y - SL, SL + 1.2, m); solid(g, 'z', X1, ZS, Z1, y - SL, SL + 1.2, m); } if (k === '7') { solid(g, 'x', Z1, S0, S1, u, y + h - SL - u, m); solid(g, 'z', X1, ZS, Z1, u, y + h - SL - u, m); }
    // 유리벽 옆의 돌벽. 2~6층에는 실외기를 둔 작은 발코니가 파여 있다
    if (k === '1' || k === '7') solid(g, 'x', Z1, CX - .2, S0, y - SL, h, m);
    else {
      const B0 = 6.95, B1 = 8.6, b0 = y + (k === '2' ? .35 : .95), b1 = y + 2.85;
      solid(g, 'x', Z1, CX - .2, B0, y - SL, h, m); solid(g, 'x', Z1, B1, S0, y - SL, h, m); solid(g, 'x', Z1, B0, B1, y - SL, b0 - y + SL, m); solid(g, 'x', Z1, B0, B1, b1, y + h - SL - b1, m);
      box(g, M.balcony, (B0 + B1) / 2, b0, 7.42, B1 - B0, b1 - b0, .08); box(g, M.balcony, (B0 + B1) / 2, b0 - .05, 7.75, B1 - B0, .06, .7);
      box(g, M.awn, B0 + .5, b0, 7.78, .85, .68, .34); put('cyl', g, M.steel, B0 + .4, b0 + .34, 7.96, .5, .02, .5, 0, Math.PI / 2); if (k !== '4') box(g, M.awn, B0 + .5, b0 + .72, 7.78, .85, .6, .34);
      for (const r of [.2, .42]) solid(g, 'x', Z1 + .1, B0, B1, b0 + r, .04, M.steel, .04);
      if (k === '2') { box(g, m, 7.8, y - .3, Z1 + .5, 2.4, .62, .75); for (const r of [.5, .78]) box(g, M.awn, 7.8, y + r, Z1 + .8, 2.3, .06, .06); }
    }
  }
  const hole = opt.lift && (k === '1' || k === '4');
  if (hole) { solid(g, 'z', CX, Z0, -3.42, y, c, M.plaster, .2); solid(g, 'z', CX, -1.78, 2.6, y, c, M.plaster, .2); solid(g, 'z', CX, -3.42, -1.78, y + 2.47, c - 2.47, M.plaster, .2); } else solid(g, 'z', CX, Z0, 2.6, y, c, M.plaster, .2);
  solid(g, 'z', CX, 4.2, Z1, y, c, M.plaster, .2); solid(g, 'z', CX, 2.6, 4.2, y + 2.3, c - 2.3, M.plaster, .2);
  solid(g, 'x', 1.9, CX, X1, y, c, M.plaster, .16); solid(g, 'x', -4.2, CX, X1, y, c, M.plaster, .16);
  for (const z of opt.lift ? [.2] : [-2.6, .2]) { box(g, M.steel, CX - .12, y, z, .06, 2.25, 1.3); box(g, M.frame, CX - .15, y, z, .03, 2.25, .03); box(g, M.lamp, CX - .13, y + 2.42, z, .04, .14, .42); box(g, M.black, 8.7, y, z, 2.6, 2.4, 2); }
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
  solid(g, 'x', Z0, X0 - .2, X1, -SL, H[1], M.panel); solid(g, 'z', X0, Z0, Z1 + .2, -SL, H[1], M.panel); // 골목 쪽은 실제처럼 막힌 돌벽
  // 정면은 1.2m 물러난 통유리
  const zf = Z1 - 1.2; for (const [a, b] of opt.open ? [[X0, -6.4], [-4.2, 3.4], [5.4, CX]] : [[X0, CX]]) solid(g, 'x', zf, a, b, 0, c - .3, M.glass, .06); solid(g, 'x', zf, X0, CX, c - .3, .3, M.frame, .2); solid(g, 'x', zf, X0, CX, 0, .08, M.frame, .14);
  for (let i = 0; i <= 8; i++) if (!opt.open || i !== 7) box(g, M.frame, X0 + i * 2.2, 0, zf, .08, c, .16);
  if (opt.open) { // 안쪽으로 활짝 열린 유리문, 왼쪽은 옆으로 밀어 둔 유리문
    box(g, M.clear, -7.5, .06, zf - .16, 2.1, c - .4, .04); for (const x of [-8.52, -6.48]) box(g, M.frame, x, .06, zf - .16, .07, c - .38, .07);
    for (const x of [3.36, 5.44]) { box(g, M.frame, x, 0, zf, .1, 2.7, .16); box(g, M.clear, x, .05, zf - .52, .05, 2.5, .95); box(g, M.frame, x, 0, zf - 1, .07, 2.6, .07); }
    box(g, M.frame, 4.4, 2.62, zf, 2.1, .1, .16); solid(g, 'x', zf, 3.4, 5.4, 2.72, c - 3.02, M.glass, .06);
  } else { box(g, M.black, 4.4, 0, zf, 2, 2.6, .1); box(g, M.glass, 4.4, .06, zf + .06, 1.8, 2.45, .05); for (const x of [4.25, 4.55]) box(g, M.steel, x, .8, zf + .14, .04, .9, .04); }
  solid(g, 'x', Z0 + .35, X0 + .2, CX - .1, 0, c, M.brick, .2); // 안쪽 벽돌 벽
  if (kit?.lounge) { const r = new THREE.Group(); r.name = 'room'; g.add(r); kit.lounge(r, { box, cyl, put, M, c }); } else {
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
}
// 1층 천장 배관과 레일 조명은 2층 바닥 아래에 매단다
if (!kit?.lounge) for (let i = 0; i < 5; i++) { box(F[2], M.black, -9 + i * 3.6, Y[2] - SL - .5, 0, .06, .05, 13); for (let j = 0; j < 4; j++) cyl(F[2], M.warm, -9 + i * 3.6, Y[2] - SL - .72, -5 + j * 3.4, .14, .22, .14); }
if (!kit?.lounge) for (const x of [-6, 1.5]) put('cyl', F[2], M.steel, x, Y[2] - SL - .35, -6.5, .35, 13, .35, 0, Math.PI / 2);

// ---------------------------------------------------------------- 2~6층
for (const k of ['2', '3', '4', '5', '6']) {
  const g = F[k], y = Y[k], h = H[k], c = h - SL, wy = k === '4' || k === '5';
  slab(k, Z1, wy ? M.tile : M.carpet); core(k);
  if (k === '2') { // 돌벽 사이의 띠 유리. 골목 쪽은 모서리만 유리이고 안쪽에 깊은 발코니가 있다
    const zc = Z1 - 3.7, y0 = y + .85, y1 = y + 2.8, end = CX - .2, wall = (axis, p, a, b, l, u) => solid(g, axis, p, a, b, l, u - l, M.panel);
    glassWall(g, 'x', PF, X0, end, y0, y1, LOOK.frontPanes * .75, [y + 1.3], {}); glassWall(g, 'z', PS, zc, Z1, y0, y1, 4, [y + 1.3], {}); box(g, M.beam, PS, y0, PF, .14, y1 - y0, .14);
    for (const [l, u] of [[y - SL, y0], [y1, y + h - SL]]) { wall('x', Z1, X0 - .2, end, l, u); wall('z', X0, zc, Z1 + .2, l, u); }
    wall('z', X0, Z0, -2.6, y - SL, y + h - SL); wall('z', X0, 2.6, zc, y - SL, y + h - SL); wall('z', X0, -2.6, 2.6, y - SL, y + .5); wall('z', X0, -2.6, 2.6, y + 2.8, y + h - SL); solid(g, 'z', X0 + .8, -2.6, 2.6, y, c, M.balcony, .06); for (const z of [-2.65, 2.65]) solid(g, 'x', z, X0 + .1, X0 + .84, y, c, M.panel, .1); glassWall(g, 'z', X0 + .72, -2.6, 2.6, y + .5, y + 2.8, 6, [y + .95, y + 2.2], {}); for (const r of [.85, 1.15]) solid(g, 'z', X0 - .05, -2.6, 2.6, y + r, .05, M.awn, .05);
  } else curtain(k);
  windows(g, 'x', Z0, X0, X1, y, h, { n: 6, sill: 1, head: .6, pier: 1.3, m: M.panel });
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

// ---------------------------------------------------------------- 7층
{
  const g = F[7], y = Y[7], h = H[7], c = h - SL;
  slab('7'); core('7'); ceilingLights('7');
  for (const [axis, p, a, b, n] of [['x', Z1, X0 - .2, CX - .2, 13], ['z', X0, Z0, Z1 + .2, 12]]) { solid(g, axis, p, a, b, y - SL, SL + 1.1, M.panel); solid(g, axis, p, a, b, y + 2.7, c - 2.7, M.panel); ribbon(g, axis, p, a + (axis === 'x' ? .1 : 0), b - (axis === 'z' ? .1 : 0), y + 1.1, 1.6, n); }
  windows(g, 'x', Z0, X0, X1, y, h, { n: 6, sill: 1, head: .6, pier: 1.3, m: M.panel });
  for (let i = 0; i < 4; i++) { const y2 = y + 2.45 + i * .42; box(g, M.fin, 10.25, y2, Z1 + .18, 2.1, .24, .75); box(g, M.fin, X1 + .28, y2, Z1 - .35, .5, .24, 1.8); } // 세로 유리 위의 가로 날개
  // 옥상 앞쪽의 화분과 탁자
  { const g = F.R, y = Y.R;
  for (let i = 0; i < 4; i++) { const x = -8.8 + i * 4.4; box(g, M.white, x, y + .05, Z1 - .75, 2.6, .5, .6); for (let j = 0; j < 6; j++) put('ico', g, j % 2 ? M.shrub : M.leaf2, x - 1 + j * .4, y + .73, Z1 - .75 + rnd(-.1, .1), .62, .6, .6, rnd(0, 6)); }
  for (const x of [-7, 0]) { cyl(g, M.white, x, y + .75, 5.2, .9, .05, .9); cyl(g, M.steel, x, y + .05, 5.2, .07, .7, .07); chair(g, x - .85, y + .05, 5.2, Math.PI / 2, M.white); chair(g, x + .85, y + .05, 5.2, -Math.PI / 2, M.white); } }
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
function sign(g, x, y, z, w, ry = 0, c = '#7d23f4', layers = 4, gap = .05) {
  const t = logoTex(c), h = w * 36 / 92;
  for (let i = 0; i < layers; i++) { // 얇은 판을 겹쳐 입체 글자처럼 보이게 한다
    const m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .5, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0, roughness: .5, color: i === layers - 1 ? '#fff' : '#9a86c4' });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); const d = .03 + i * gap;
    s.position.set(x + Math.sin(ry) * d, y, z + Math.cos(ry) * d); s.rotation.y = ry; g.add(s); if (i === layers - 1) signs.push(m);
  }
}
{
  const g = F.R, y = Y.R;
  box(g, M.slab, 0, y - SL, 0, W - .3, SL, D - .3); ceilingLights('R');
  box(g, M.turf, (X0 + CX) / 2, y, -5.75, CX - X0 - .3, .05, 4.6); box(g, M.deck, (X0 + CX) / 2, y, 2.25, CX - X0 - .3, .09, 11.4);
  const rim = (axis, p, a, b) => { solid(g, axis, p, a, b, y - SL, SL + 1.1, M.panel, .4); solid(g, axis, p, a, b, y + 1.1, .07, M.panel, .46); };
  rim('x', Z1, X0 - .2, CX); rim('x', Z0, X0 - .2, X1 + .2); rim('z', X0, Z0, Z1);
  solid(g, 'x', Z1 - .24, X0 + .2, CX, y, 1.1, M.white, .06); solid(g, 'x', Z0 + .24, X0 + .2, CX, y, 1.1, M.white, .06); solid(g, 'z', X0 + .24, Z0, Z1, y, 1.1, M.white, .06);
  // 옥탑과 간판
  const ph = 3.5; box(g, M.panel, (CX + X1) / 2, y - SL, 1.2, X1 - CX + .4, ph + SL, 14.4); box(g, M.panel, (CX + X1) / 2, y + ph, 1.2, X1 - CX + .46, .08, 14.46);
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
// ---------------------------------------------------------------- 실제 거리의 1층
// 카카오 로드뷰(2026년 7월 촬영)를 보고 가게 순서와 폭, 간판 색, 외벽 재료를 옮겨 그렸다. 건물 폭은 OpenStreetMap에서 잰 값.
// 사진이나 로고 파일은 쓰지 않고 모두 코드로 그린다. 가게가 바뀌면 SHOPS의 글자와 색만 고치면 된다.
const FONT = opt.font || 'sans-serif', boards = []; // boards: 밤에 켜지는 그림판 [재료, 낮 밝기, 밤 밝기]
let ink = 11; const dot = (a = 0, b = 1) => { ink = (ink * 16807) % 2147483647; return a + (b - a) * ink / 2147483647; }; // 진열품용 난수 (나무와 사람 배치에 영향을 주지 않게 따로 둔다)
// w×h(m) 판에 그림을 그려 세운다. draw 안에서는 1이 1cm
function paint(g, x, y, z, w, h, draw, { ry = 0, rx = 0, px = 150, day = .1, night = .85, clear = false } = {}) {
  const cv = document.createElement('canvas'); cv.width = Math.round(w * px); cv.height = Math.round(h * px);
  const q = cv.getContext('2d'); q.scale(px / 100, px / 100); q.textBaseline = 'middle'; draw(q, w * 100, h * 100);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: day, roughness: .6, envMapIntensity: .3, transparent: clear, depthWrite: !(clear && kit), dithering: true });
  const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); b.position.set(x, y + h / 2, z); b.rotation.set(rx, ry, 0); b.receiveShadow = true; if (clear) b.renderOrder = 1; g.add(b); boards.push([m, day, night]); return b;
}
const R = (q, c, x, y, w, h) => { q.fillStyle = c; q.fillRect(x, y, w, h); };
const T = (q, s, x, y, size, c, { w = 700, max, a = 'center', sp = 0 } = {}) => { q.font = `${w} ${size}px ${FONT}`; q.fillStyle = c; q.textAlign = a; q.letterSpacing = sp + 'px'; q.fillText(s, x, y, max); q.letterSpacing = '0px'; };
// 유리 너머로 보이는 가게 안: 벽, 조명, 진열장, 메뉴판, 계산대, 유리에 붙은 포스터, 창틀과 문
function shop(q, W, H, { wall = '#fff0d6', floor = '#c8b090', goods, rows = 3, from = .3, menu, counter, posters = [], frame = '#4b4e57', m = [.5], door, kick = 16, base = '#2b2d33', lamps = 5 }) {
  const a = q.createLinearGradient(0, 0, 0, H); a.addColorStop(0, wall); a.addColorStop(.78, wall); a.addColorStop(1, floor); q.fillStyle = a; q.fillRect(0, 0, W, H);
  R(q, '#0000001c', 0, 0, W, H * .13); for (let i = 0; i < lamps; i++) { q.fillStyle = '#ffffff'; q.beginPath(); q.ellipse(W * (i + .5) / lamps, H * .1, 9, 3.2, 0, 0, 7); q.fill(); }
  if (goods) for (let r = 0; r < rows; r++) { const y = H * (from + r * .15); R(q, '#00000014', W * .05, y, W * .9, H * .135); for (let x = W * .06; x < W * .92;) { const w = dot(5, 12), h = H * .125 * dot(.5, .92); R(q, goods[Math.floor(dot(0, goods.length))], x, y + H * .13 - h, w, h); x += w + dot(.6, 3); } R(q, '#ffffffd8', W * .05, y + H * .13, W * .9, 2.6); }
  if (menu) for (let i = 0; i < menu.n; i++) { const w = W * .86 / menu.n, x = W * .07 + i * w; R(q, menu.bg, x, H * .17, w - 4, H * .17); for (let k = 0; k < 4; k++) R(q, menu.fg, x + 6, H * .195 + k * H * .034, (w - 20) * dot(.45, .95), 2.4); }
  if (counter) { R(q, counter, W * .04, H * .66, W * .92, H * .26); R(q, '#ffffffa0', W * .04, H * .66, W * .92, 3); }
  for (const [x, y, w, h, bg, fg, s] of posters) { R(q, bg, x * W, y * H, w * W, h * H); if (s) T(q, s, (x + w / 2) * W, (y + h * .36) * H, h * H * .28, fg, { w: 900, max: w * W * .86 }); for (let k = 0; k < 3; k++) R(q, fg + 'aa', (x + w * .16) * W, (y + h * (.64 + k * .11)) * H, w * W * dot(.35, .68), 2); }
  q.fillStyle = '#ffffff1f'; q.beginPath(); q.moveTo(W * .1, 0); q.lineTo(W * .34, 0); q.lineTo(W * .06, H); q.lineTo(-W * .18, H); q.fill(); q.beginPath(); q.moveTo(W * .7, 0); q.lineTo(W * .78, 0); q.lineTo(W * .5, H); q.lineTo(W * .42, H); q.fill();
  R(q, base, 0, H - kick, W, kick); for (const x of m) R(q, frame, x * W - 2.6, 0, 5.2, H); R(q, frame, 0, 0, W, 5); R(q, frame, 0, 0, 5, H); R(q, frame, W - 5, 0, 5, H);
  if (door) { const [a, b] = door.map(v => v * W); q.strokeStyle = frame; q.lineWidth = 7; q.strokeRect(a, H * .2, b - a, H * .8 - 3); R(q, '#e8e8ec', a + 9, H * .52, 3.4, H * .2); }
}
const text = (s, bg, fg, o = {}) => (q, W, H) => { R(q, bg, 0, 0, W, H); T(q, s, W / 2, H / 2 + 1, o.size || H * .62, fg, { w: 900, max: W * .9, ...o }); };
const letters = (s, fg, o = {}) => (q, W, H) => T(q, s, W / 2, H / 2 + 1, o.size || H * .8, fg, { w: 900, max: W * .98, ...o });

// 342 SK허브블루 1층, 역(동쪽)에서 와일리 쪽으로. [왼쪽 x, 오른쪽 x, 간판 바탕, 간판 그림, 가게 앞면]
const SHOPS_342 = [
  [-127, -123.4, '#4d2d91', (q, W, H) => { R(q, '#4d2d91', 0, 0, W, H); R(q, '#a7d129', 0, H - 9, W, 9); T(q, 'nice to', W * .2, H * .45, 24, '#fff', { max: W * .3 }); T(q, 'CU', W * .62, H * .47, 62, '#fff', { w: 900 }); }, { wall: '#f3f7ef', goods: ['#e4572e', '#f3a712', '#2f9e44', '#1c7ed6', '#ffffff', '#c92a2a', '#7048e8'], rows: 4, from: .2, m: [.62], door: [.64, .97], posters: [[.06, .52, .26, .3, '#ffffff', '#4d2d91', '1+1']] }],
  [-123.4, -119.7, '#eceee0', text('OLENS', '#eceee0', '#3f4a3c', { sp: 4, size: 46 }), { wall: '#fffdf2', floor: '#e6dfc9', goods: ['#f7c8d4', '#ffffff', '#cfe6e2', '#e7d3f0', '#f4e3b8'], frame: '#c9ccc0', m: [.4, .7], door: [.4, .7], posters: [[.05, .3, .28, .5, '#f0a9bf', '#ffffff', '1+1'], [.75, .4, .2, .36, '#ffffff', '#6b7a63', '']] }],
  [-118.9, -115.4, '#3a3532', text('MEGA MGC COFFEE', '#3a3532', '#ffc917', { size: 36 }), { wall: '#ffd84a', floor: '#e5a500', menu: { n: 3, bg: '#2c2723', fg: '#ffd84a' }, counter: '#ffc917', frame: '#2c2723', m: [.66], door: [.68, .97], posters: [[.07, .4, .22, .24, '#ffffff', '#c92a2a', ''], [.34, .4, .22, .24, '#ffffff', '#7a4a12', '']], lamps: 9 }],
  [-115.4, -112, '#3f6f78', (q, W, H) => { R(q, '#3f6f78', 0, 0, W, H); T(q, '싸다', W * .34, H * .52, 50, '#fff', { w: 900 }); T(q, '김밥', W * .7, H * .52, 50, '#ffe14a', { w: 900 }); }, { wall: '#ffe9ad', floor: '#a98a55', menu: { n: 3, bg: '#23474e', fg: '#ffe9ad' }, counter: '#2f6570', frame: '#2f4a50', m: [.62], door: [.64, .97], posters: [[.08, .42, .2, .2, '#ffe14a', '#c92a2a', ''], [.32, .42, .2, .2, '#ffffff', '#3f6f78', '']], lamps: 9 }],
  [-111.2, -107.6, '#d8232a', (q, W, H) => { R(q, '#d8232a', 0, 0, W, H); R(q, '#ffb000', 0, H * .74, W, H * .26); T(q, '김밥천국', W / 2, H * .38, 54, '#fff7d6', { w: 900 }); T(q, '신선한 재료로 바로 만듭니다', W / 2, H * .87, 13, '#7a1010'); }, { wall: '#fff2cf', floor: '#d98a3a', menu: { n: 4, bg: '#d8232a', fg: '#fff2cf' }, counter: '#f26a1b', frame: '#c8232a', m: [.55], door: [.57, .95], posters: [[.08, .42, .18, .2, '#ffb000', '#7a1010', ''], [.3, .42, .18, .2, '#ffffff', '#d8232a', '']] }],
  [-107.6, -104.1, '#b81c2c', (q, W, H) => { R(q, '#b81c2c', 0, 0, W, H); for (let x = 4; x < W; x += 9) R(q, '#8f1220', x, 0, 3, H); T(q, 'Gong cha', W / 2, H * .5, 46, '#fff', { w: 700 }); }, { wall: '#fff6ea', floor: '#b98f63', menu: { n: 3, bg: '#3a1c1c', fg: '#ffe6c9' }, counter: '#7a2a2a', frame: '#b81c2c', m: [.36], door: [.4, .8], posters: [[.05, .34, .25, .44, '#f7d9c4', '#b81c2c', '']] }],
  [-103.4, -100, '#f6c3bd', (q, W, H) => { R(q, '#f6c3bd', 0, 0, W, H); T(q, 'baskin', W * .26, H * .5, 30, '#6b3b2a'); T(q, 'B', W * .46, H * .5, 48, '#e5007e', { w: 900 }); T(q, 'R', W * .55, H * .5, 48, '#0f5fb4', { w: 900 }); T(q, 'robbins', W * .77, H * .5, 30, '#6b3b2a'); }, null],
  [-100, -96.4, '#17181c', (q, W, H) => { R(q, '#17181c', 0, 0, W, H); q.fillStyle = '#f08a1c'; q.beginPath(); q.arc(W * .1, H * .5, 21, 0, 7); q.fill(); T(q, '라쿵푸마라탕', W * .57, H * .5, 48, '#fff', { w: 900, max: W * .76 }); }, { wall: '#dfeaf5', floor: '#8aa0b8', menu: { n: 3, bg: '#17181c', fg: '#f3c98a' }, frame: '#24262c', m: [.62], door: [.64, .97], posters: [[.05, .5, .26, .36, '#1f56b0', '#ffffff', ''], [.33, .5, .26, .36, '#c92a2a', '#fff3d0', '']] }],
];
// 배스킨라빈스: 분홍 벽에 아치 창
const arch = (q, W, H) => { R(q, '#f4bcb5', 0, 0, W, H); q.save(); q.beginPath(); q.moveTo(W * .2, H); q.lineTo(W * .2, H * .42); q.quadraticCurveTo(W * .2, H * .1, W * .5, H * .1); q.quadraticCurveTo(W * .8, H * .1, W * .8, H * .42); q.lineTo(W * .8, H); q.closePath(); q.lineWidth = 22; q.strokeStyle = '#ef7f98'; q.stroke(); q.clip(); shop(q, W, H, { wall: '#fff4ec', floor: '#e9b7a5', counter: '#ffffff', goods: ['#ff8fb1', '#7ecbff', '#ffe08a', '#b98cf0', '#8ee0b5'], rows: 2, from: .36, frame: '#e9e2dc', m: [.5], posters: [[.26, .5, .2, .26, '#e5007e', '#ffffff', '50%']] }); q.restore(); };

// 강남구청역 2번 출구: 역 쪽으로 갈수록 낮아지는 초록 유리벽과 와일리 쪽으로 열린 흰 문틀, 옆에 선 안내 기둥
function exit2(g) {
  const x0 = -113, x1 = -102.3, z0 = 13.2, z1 = 16.2, lo = 1.5, hi = 3.35, at2 = x => lo + (hi - lo) * (x - x0) / (x1 - x0), zc = (z0 + z1) / 2, tilt = Math.atan2(hi - lo, x1 - x0), L = Math.hypot(hi - lo, x1 - x0);
  for (const z of [z0, z1]) {
    box(g, M.granite, (x0 + x1) / 2, 0, z, x1 - x0, .85, .24); put('box', g, M.frame, (x0 + x1) / 2, (lo + hi) / 2 - .05, z, L, .14, .14, 0, 0, tilt); box(g, M.frame, (x0 + x1) / 2, .85, z, x1 - x0, .08, .12);
    for (let i = 0; i <= 5; i++) { const x = x0 + (x1 - x0) * i / 5; box(g, M.frame, x, .85, z, .1, at2(x) - .88, .1); }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute([x0, .9, z, x1, .9, z, x1, hi, z, x0, lo, z], 3)); s.setIndex([0, 1, 2, 0, 2, 3]); s.computeVertexNormals(); const w = new THREE.Mesh(s, M.exitGlass); w.renderOrder = 2; g.add(w);
  }
  box(g, M.granite, x0, 0, zc, .24, .85, z1 - z0); box(g, M.exitGlass, x0, .85, zc, .04, lo - .85, z1 - z0); put('box', g, M.exitGlass, (x0 + x1) / 2, (lo + hi) / 2, zc, L, .05, z1 - z0 + .3, 0, 0, tilt);
  // 내려가는 계단: 안쪽으로 갈수록 어둡게 칠해 깊이를 낸다
  if (kit) kit.stairs(g, { box, M }); else {
  const st = paint(g, (x0 + x1) / 2, .012 - (z1 - z0 - .24) / 2, zc, x1 - x0 - .1, z1 - z0 - .24, (q, W, H) => { const n = 26; for (let i = 0; i < n; i++) { const k = Math.pow(i / (n - 1), .8), v = c => Math.round(c * (.05 + .95 * k)); R(q, `rgb(${v(214)},${v(208)},${v(200)})`, W * i / n, 0, W / n + 1, H); R(q, `rgb(${v(255)},${v(205)},${v(60)})`, W * (i + 1) / n - 3.5, H * .06, 3.5, H * .88); R(q, `rgba(0,0,0,${.55 - k * .2})`, W * i / n, 0, 7, H); } }, { rx: -Math.PI / 2, px: 80, day: .02, night: .22 }); st.position.y = .02;
  for (const z of [z0 + .3, z1 - .3]) put('cyl', g, M.steel, x1 - 3.1, .5, z, .06, 3.2, .06, 0, 0, -Math.PI / 2 + .28);
  }
  // 문틀
  for (const z of [z0 - .05, z1 + .05]) box(g, M.awning, x1 + .1, 0, z, .62, 3.7, .36); box(g, M.awning, x1 + .1, 3.12, zc, .62, .62, z1 - z0 + .46);
  box(g, M.black, x1 + .12, 2.62, zc, .5, .5, z1 - z0 - .3); paint(g, x1 + .4, 2.64, zc, z1 - z0 - .36, .46, (q, W, H) => { R(q, '#17131f', 0, 0, W, H); q.fillStyle = '#747f00'; q.beginPath(); q.arc(W * .11, H / 2, 16, 0, 7); q.fill(); T(q, '7', W * .11, H * .53, 21, '#fff'); R(q, '#fabe00', W * .19, H * .2, W * .17, H * .6); T(q, '수인분당', W * .275, H * .53, 10, '#17131f', { max: W * .15 }); T(q, '강남구청', W * .6, H * .53, 28, '#fff', { w: 900 }); R(q, '#ffc629', W * .84, H * .12, W * .13, H * .76); T(q, '2', W * .905, H * .54, 32, '#17131f', { w: 900 }); }, { ry: Math.PI / 2, day: .3, night: 1 });
  paint(g, -105.6, 1.05, z1 + .09, 1.9, 1.6, (q, W, H) => { T(q, '강남구청역', W / 2, 18, 20, '#fff'); T(q, 'Gangnam-gu Office', W / 2, 36, 10, '#fff', { w: 400 }); T(q, '2', W / 2, 82, 76, '#fff'); T(q, '출입구', W / 2, 134, 24, '#fff'); T(q, 'Entrance', W / 2, 152, 11, '#fff', { w: 400 }); }, { clear: true, day: .4, night: .8 });
  // 안내 기둥
  const px = -99.4, pz = 16.95, ph = 4.5; box(g, M.signBox, px, 0, pz, .4, ph, .62);
  const pole = (q, W, H) => { R(q, '#3a3c45', 0, 0, W, H); R(q, '#ffc629', 4, 6, W - 8, 52); T(q, '2', W / 2, 34, 46, '#17131f', { w: 900 }); [...'강남구청'].forEach((c, i) => T(q, c, W / 2, 96 + i * 46, 42, '#fff', { w: 900 })); q.fillStyle = '#747f00'; q.beginPath(); q.arc(W / 2, 300, 17, 0, 7); q.fill(); T(q, '7', W / 2, 301, 23, '#fff'); q.fillStyle = '#fabe00'; q.beginPath(); q.arc(W / 2, 342, 17, 0, 7); q.fill(); T(q, '분당', W / 2, 343, 13, '#17131f'); };
  for (const [dx, ry] of [[.215, Math.PI / 2], [-.215, -Math.PI / 2]]) M.metro = paint(g, px + dx, 0, pz, .6, ph, pole, { ry, px: 200, day: .2, night: .85 }).material;
}
// ---------------------------------------------------------------- 역에서 오는 길 (opt.route)
// 위치는 OpenStreetMap에서 잰 값: 와일리 정면을 0으로 두고 역 쪽이 -x. 건물 높이는 줄였다.
const route = opt.route ? {} : null, caps = []; // caps: 낮은 건물의 지붕 [왼쪽 x, 오른쪽 x, 앞 z, 높이]
function street(g, plate) {
  const glassy = (day, o) => mat(day, { roughness: .12, metalness: .25, envMapIntensity: .8, ...o }), lit = c => mat(c, { roughness: .3, emissive: '#ffd08a', emissiveIntensity: 0 });
  Object.assign(M, {
    path: new THREE.MeshStandardMaterial({ color: '#ffb800', emissive: '#ffb000', emissiveIntensity: .35 }),
    bike: mat('#2fa866', { roughness: .5 }), go: new THREE.MeshStandardMaterial({ color: '#39d98a', emissive: '#2bff9a', emissiveIntensity: .8 }), stopBlue: mat('#2a55c4'),
    granite: joints(mat('#4a4c55', { roughness: .4, envMapIntensity: .6 }), 1.2, .8, .014, .1, 0), spandrel: mat('#2b2d34', { roughness: .4 }), alum: mat('#a9adb6', { roughness: .4, metalness: .5, envMapIntensity: .8 }),
    mint: glassy('#a5c8c4'), mintLit: lit('#d5e6e1'), blue: glassy('#5f9ad4'), blueLit: lit('#a9c9ea'),
    brown: joints(mat('#b9826a'), 1.1, .55, .014, .1, 0), brown2: joints(mat('#dcb9a3'), 1.1, .55, .014, .08, 0), court: joints(mat('#e4dccd'), .6, .6, .012, .1, 0),
    tileW: joints(mat('#d8d3c6'), .4, .14, .012, .16), greyWall: joints(mat('#85878d'), 1.4, .8, .014, .08, 0), redBrick: joints(mat('#96503c'), .3, .1, .012, .2), darkBrick: joints(mat('#5a4038'), .3, .1, .012, .2), beige: joints(mat('#d9bfa3'), 1, .5, .014, .08, 0),
    signBox: mat('#33353c', { roughness: .5 }), red: mat('#c4252e'), awning: mat('#f6f4ee'), cypress: mat('#2f6b3c', { flatShading: true }), pot: mat('#3c3e45'), green: mat('#1f4a3d'),
    exitGlass: new THREE.MeshStandardMaterial({ color: '#4f8f80', roughness: .08, metalness: .3, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1 }),
  });
  if (kit) Object.assign(M, { curb: mat('#a19d95'), gutter: mat('#85827b'), tower: mat('#b9a392'), blueWall: mat('#2b3138'), sideWall: mat('#303236') }); // 영상에서만 쓰는 재료
  route.panes = [[M.mint, '#a5c8c4', '#1c2850'], [M.blue, '#5f9ad4', '#182349']]; route.lits = [M.mintLit, M.blueLit];
  const A0 = -146.7, A1 = -82.4, B0 = -68.5, B1 = -27.1, S0 = -184, S1 = -160, G0 = -24.5, G1 = -17.5, Q0 = 44.4, Q1 = 52.4, NZ = 38.2; // 342동, 338동, 선릉로, 학동로50길, 학동로48길, 북쪽 보도
  plate(E0, S0, PZa, 18, M.pave); plate(S1, G0, PZa, 18, M.pave); plate(G1, -10.65, -14.5, 18, M.pave);
  plate(-10.65, 10.65, 8.05, 18, M.pave); plate(-10.65, 10.65, -14.5, -8.05, M.pave); plate(G1, opt.open ? Q0 : PL, PZa, -14.5, M.alley, -.06, SL - .06);
  if (opt.open) { plate(10.65, Q0, -14.5, 18, M.pave); plate(Q0, Q1, PZa, 18, M.alley, -.06, SL - .06); plate(Q1, PL, PZa, 18, M.pave); } else plate(10.65, PL, -14.5, 18, M.pave);
  plate(E0, PL, 18, NZ, M.road, -.14, SL - .14); plate(S0, S1, PZa, 18, M.road, -.14, SL - .14); plate(S0, S1, NZ, PZb, M.road, -.14, SL - .14); plate(G0, G1, PZa, 18, M.alley, -.06, SL - .06);
  plate(E0, S0, NZ, PZb, M.pave); plate(S1, PL, NZ, PZb, M.pave);
  for (const [a, b] of [[E0, S0], [S1, G0], ...(opt.open ? [[G1, Q0], [Q1, PL]] : [[G1, PL]])]) { if (kit) { box(g, M.curb, (a + b) / 2, -.14, 18.13, b - a, .152, .3); box(g, M.gutter, (a + b) / 2, -.139, 18.53, b - a, .009, .5); box(g, M.yline, (a + b) / 2, -.139, 19.02, b - a, .012, .13); } else box(g, M.white, (a + b) / 2, -.14, 18.08, b - a, .15, .18); }
  for (const [a, b] of [[E0, S0], [S1, PL]]) { if (kit) { box(g, M.curb, (a + b) / 2, -.14, NZ - .13, b - a, .152, .3); box(g, M.gutter, (a + b) / 2, -.139, NZ - .53, b - a, .009, .5); box(g, M.yline, (a + b) / 2, -.139, NZ - 1.02, b - a, .012, .13); } else box(g, M.white, (a + b) / 2, -.14, NZ - .08, b - a, .15, .18); for (const z of [27.95, 28.25]) box(g, M.yline, (a + b) / 2, -.139, z, b - a, .012, .12); }
  for (let x = E0 + 3; x < PL; x += 6.2) if (!(x > S0 - 3 && x < S1 + 3) && Math.abs(x + 141) > 4.5) for (const z of [21.4, 24.6, 31.6, 34.8]) box(g, M.line, x, -.139, z, 3, .012, .13);
  for (let i = 0; i < 19; i++) box(g, M.line, -141, -.138, 18.8 + i * 1.02, 4, .013, .52);
  for (let i = 0; i < 23; i++) box(g, M.line, S0 + 1 + i * 1.02, -.138, 14.6, .52, .013, 3.6);
  for (let i = 0; i < 7; i++) box(g, M.line, G0 + .5 + i, -.055, 12.6, .5, .013, 3.4);
  for (const [z0, z1] of [[PZa, 12], [NZ + 1, PZb]]) box(g, M.yline, (S0 + S1) / 2, -.139, (z0 + z1) / 2, .14, .012, z1 - z0);

  const span = (m, x0, x1, y, h, z0, z1) => box(g, m, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, h, z1 - z0);
  const board = (x0, x1, y, h, z, draw, { d = .24, side = M.signBox, ...o } = {}) => { span(side, x0, x1, y, h, z, z + d); paint(g, (x0 + x1) / 2, y, z + d + .02, x1 - x0, h, draw, o); };
  const face = (x0, x1, y, h, z, o, opts) => { const b = paint(g, (x0 + x1) / 2, y, z, x1 - x0, h, typeof o === 'function' ? o : (q, W, H) => shop(q, W, H, o), kit ? { day: .26, ...opts } : opts); kit?.shopfront(g, b, x0, x1, y, h, z); return b; };
  const wordsOn = (x0, x1, y, h, z, s, c, o) => paint(g, (x0 + x1) / 2, y, z, x1 - x0, h, typeof s === 'function' ? s : letters(s, c, o), { clear: true });
  const pane = (m, m2, x0, x1, y, h, z, nx, ny, frame, bright) => { span(bright ? m2 : m, x0, x1, y, h, z, z + .06); for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx; span(frame, x - .035, x + .035, y, h, z, z + .12); } for (let i = 0; i <= ny; i++) span(frame, x0, x1, y + (h - .07) * i / ny, .07, z, z + .12); };
  const cypress = (x, z) => { cyl(g, M.pot, x, 0, z, .56, .5, .56); put('cone', g, M.cypress, x, .45, z, .74, 1.25, .74); };

  // ---- 342 SK허브블루: 짙은 회색 석재 기둥, 연한 초록 유리, 유리 차양
  {
    const zf = 7.9, h = kit ? 19.2 : 31, P = [A0 + .4, -136.6, -127.4, -119.3, -111.6, -103.75, -96.05, -88.2, A1 - .4], E = [[-136.2, -127.8], [-95.65, -88.6]];
    span(M.granite, A0, A1, 0, h, -14.7, zf - .6); span(M.spandrel, A0 + .5, A1 - .5, h, .5, -14, zf - 1); if (!kit) span(M.granite, -122, -108, h, 3, -9, 0);
    if (kit) { span(M.blueWall, A0 + .8, A1 - 1, h + .3, 34, -13.4, zf - 1.7); span(M.granite, A0 + 1.4, A1 - 1.6, h + 34.3, .9, -12.8, zf - 2.3); span(M.granite, -122, -108, h + 34, 4.4, -9, 0); for (const x of [-146, -128.6, -111, -96, -83.6]) span(M.granite, x - .5, x + .5, h + .3, 34, zf - 2, zf - 1.5); }
    for (const x of P) span(M.granite, x - .4, x + .4, 0, h, zf - .6, zf);
    for (let f = 0; 4.6 + f * 3.4 + 3.2 < h; f++) { const y = 4.6 + f * 3.4; span(M.spandrel, A0, A1, y, .9, zf - .6, zf - .25);
      for (let i = 0; i < P.length - 1; i++) { const a = P[i] + .4, b = P[i + 1] - .4, lit2 = (i * 7 + f * 5) % 11 < 4; if (!kit) { pane(M.mint, M.mintLit, a, b, y + .9, 2.5, zf - .6, 5, 2, M.alum, lit2); continue; }
        // 양 끝의 여닫이창, 가운데 넓은 유리 세 장, 아래의 어두운 유리
        const w = Math.min(1.02, (b - a) * .14), z = zf - .56, yb = y + 1.34, ht = 2.06; span(lit2 ? M.mintLit : M.mint, a, b, yb, ht, z - .04, z); span(M.spandrel, a, b, y + .9, .44, z - .04, z - .01); span(M.alum, a, b, yb - .04, .07, z - .02, z + .07); span(M.alum, a, b, y + 3.33, .07, z - .02, z + .07);
        for (const x of [a, a + w, a + w + (b - a - 2 * w) / 3, b - w - (b - a - 2 * w) / 3, b - w, b]) span(M.alum, x - .035, x + .035, y + .9, 2.5, z - .02, z + .07);
        for (const [c, d] of [[a, a + w], [b - w, b]]) { span(M.alum, c, d, yb + 1.02, .07, z - .02, z + .07); span(M.frame, c + .06, d - .06, yb + .04, .05, z, z + .05); span(M.frame, c + .06, d - .06, yb + .95, .05, z, z + .05); for (const x of [c + .06, d - .11]) span(M.frame, x, x + .05, yb + .04, .96, z, z + .05); } }
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = s < 0 ? A0 : A1; box(g, (i * 5 + f * 3) % 9 < 3 ? M.mintLit : M.mint, x, y + .9, -11.8 + i * 4, .08, 2.3, 2.6); } }
    // 1층 바닥은 두세 계단 높다
    span(M.court, A0, A1, 0, .5, zf - .6, 9.2); span(M.court, A0, A1, 0, .02, 9.2, 13);
    for (const [a, b] of [...E, [-119.7, -118.9], [-112, -111.2], [-104.1, -103.4]]) for (let i = 0; i < 2; i++) span(M.court, a, b, 0, .34 - i * .17, 9.2 + i * .34, 9.54 + i * .34);
    for (const [a, b] of [[-126.8, -119.8], [-118.8, -112.1], [-111.1, -104.2], [-103.3, -96.2], [-88.4, A1]]) span(M.granite, a, b, 0, .56, 9.2, 9.62);
    for (let j = 0; j < 16; j++) put('ico', g, j % 3 ? M.shrub : M.leaf2, -88 + j * .36, .85, 9.0 + dot(-.15, .15), .7, .75, .7, dot(0, 6));
    for (const [a, b, side, sign, o] of SHOPS_342) { face(a + .06, b - .06, .5, 2.85, zf - .5, o || arch); board(a + .03, b - .03, 3.35, .86, zf - .5, sign, { d: .42 }); }
    for (const x of [-118.7, -115.2]) for (let i = 0; i < 11; i++) put('sph', g, M.warm, x + .15 + i * .29, 3.28, zf + .02, .09, .09, .09); // 메가커피와 싸다김밥의 전구 줄
    // 유리 차양
    for (const [a, b] of [[P[2] + .4, P[6] - .4], [P[7] + .4, A1]]) { span(M.clear, a, b, 4.5, .05, zf, 9.7); span(M.alum, a, b, 4.42, .14, 9.66, 9.76); for (let x = a; x <= b + .1; x += (b - a) / Math.round((b - a) / 3.9)) { span(M.alum, x - .04, x + .04, 4.42, .1, zf, 9.7); put('box', g, M.alum, x, 4.5, 9.6, .06, 2.05, .06, 0, -1); } }
    // 상가 입구와 오피스텔 입구
    for (const [[a, b], name] of [[E[0], 'SK HUB PLAZA'], [E[1], 'SK HUB']]) {
      face(a, b, .5, 3.1, zf - .52, (q, W, H) => { shop(q, W, H, { wall: '#51545c', floor: '#2f3138', frame: '#c6c9d0', base: '#4a4d55', m: [.16, .33, .5, .67, .84], lamps: 8, kick: 8 }); R(q, '#c6c9d0', 0, H * .24, W, 5); for (const x of [.42, .58]) R(q, '#e8eaee', x * W - 2, H * .5, 4, H * .22); if (name !== 'SK HUB') { R(q, '#ffffff', W * .52, H * .02, W * .4, H * .2); T(q, '강남 허브약국', W * .72, H * .125, 34, '#1f6b3a', { w: 900, max: W * .36 }); R(q, '#f3efe4', W * .68, H * .28, W * .14, H * .66); } });
      span(M.awning, a - .1, b + .1, 3.75, .5, zf - .5, 9.5); face(a - .1, b + .1, 3.75, .5, 9.53, text(name, '#f0f0f2', '#6f737d', { size: 38, sp: 6 }));
    }
    wordsOn(-95.4, -88.8, 4.66, .84, zf - .2, (q, W, H) => { T(q, 'SK', W * .2, H / 2, 72, '#ff4b4b', { w: 900 }); T(q, '부동산', W * .56, H / 2, 66, '#ffffff', { w: 900 }); });
    wordsOn(-132.6, -128, 4.66, .84, zf - .2, '청담까스', '#ffffff', { size: 68 }); wordsOn(-136.1, -133, 4.7, .7, zf - .2, '강남제일감리교회', '#cfe0ff', { size: 40 });
    // 서쪽 유리면과 동쪽 모퉁이의 안내 간판
    face(-87.8, A1 - .8, .5, 3.9, zf - .52, (q, W, H) => { shop(q, W, H, { wall: '#7fa39d', floor: '#3d514f', frame: '#a9adb6', m: [.25, .5, .75], lamps: 0, base: '#3a3c43' }); for (const y of [.33, .66]) R(q, '#a9adb6', 0, H * y, W, 5); T(q, '한진관광', W * .32, H * .24, 34, '#ffffff', { w: 900 }); });
    face(P[0] + .4, P[1] - .4, .5, 3.9, zf - .52, (q, W, H) => { shop(q, W, H, { wall: '#93a8a6', floor: '#4d5a5a', frame: '#a9adb6', m: [.25, .5, .75], lamps: 0, base: '#3a3c43' }); [['치과', '#ffffff', '#1c5fb0'], ['피부과', '#ffe14a', '#7a1010'], ['한의원', '#ffffff', '#1f6b3a'], ['증명·여권', '#f26a1b', '#ffffff'], ['필라테스', '#ffffff', '#b81c5a'], ['약국', '#e03131', '#ffffff'], ['안경', '#ffe14a', '#17181c'], ['네일', '#f7c8d4', '#7a1040']].forEach(([s, bg, fg], i) => { const x = W * (.29 + (i % 4) * .115), y = H * (.08 + Math.floor(i / 4) * .42); R(q, bg, x, y, W * .105, H * .37); [...s].forEach((c, k) => T(q, c, x + W * .0525, y + H * (.05 + k * .07), 22, fg, { w: 900 })); }); });
    // 3층 간판 띠
    for (const [a, b, s, c] of kit ? [] : [[-122.6, -118, '오쥬드한의원', '#e9ecf2'], [-117, -112.4, '서울바른치과의원', '#ffe9a8'], [-110.4, -106.6, '요가미학', '#ffffff'], [-105, -99.2, '증명·여권', '#ff9a3c'], [-95, -89.4, '전자담배', '#ffe14a'], [-87.6, -83, '으뜸50안경', '#ffffff']]) wordsOn(a, b, 8.03, .82, zf - .2, s, c, { size: 64 });
    // 실제 간판: 층 사이의 띠마다 병원과 가게 이름이 이어진다. [왼쪽, 오른쪽, [글자, 색, 크기]...]
    const row = (y, l) => { span(M.spandrel, A0, A1, y - .06, .98, zf - .2, zf + .04); for (const [a, b, ...w] of l) { const px = 110; paint(g, (a + b) / 2, y, zf + .07, b - a, .86, (q, W, H) => { let n = 0; const ws = w.map(([t, c, k = 1]) => { q.font = `900 ${H * .84 * k}px ${FONT}`; const m = q.measureText(t).width + 8; n += m; return [t, c, k, m]; }), z = Math.min(1, W / n); let x = (W - n * z) / 2; for (const [t, c, k, m] of ws) { q.save(); q.translate(x + m * z / 2, H * (.5 + (1 - k) * .1)); q.scale(z, 1); q.font = `900 ${H * .84 * k}px ${FONT}`; q.textAlign = 'center'; q.fillStyle = '#0007'; q.fillText(t, 2.5, 3); q.fillStyle = c; q.fillText(t, 0, 0); q.restore(); x += m * z; } }, { clear: true, px, day: .16, night: 1.1 }); } };
    if (kit) {
      const Wh = '#eef0f2', Ye = '#ffc928', Gr = '#5fd08a', Re = '#e8604c', Or = '#ff8f3a';
      row(14.86, [[-126, -119.4, ['에스제이', Re], ['의원 산부인과', Wh, .62]], [-118.6, -110.2, ['●', '#7e9bd0'], ['루시아치과', Ye], ['의원 4F', Ye, .56]], [-109.3, -102.2, ['신 내 과', Gr], ['의원', Ye, .56]], [-101.5, -95.2, ['마음수련', '#c9ccd2']], [-94, -88.6, ['●', Wh], ['순백의원', Wh]], [-87.6, -83, ['✚', Re], ['웰팜약국', Or]]]);
      row(11.46, [[-126, -119, ['오혜연', '#7fc6b0'], ['산부인과', Re]], [-117.8, -108.8, ['류', Wh], ['소아 청소년', Wh, .56], ['정신과', Wh]], [-107.6, -101.8, ['연세', Ye], ['✿', '#f2a0b4'], ['피부과', Ye]], [-101.3, -95.2, ['비타민', '#7fd3bd'], ['의원', Wh, .8], ['내과·이비인후과', Or, .5]], [-94, -89.4, ['수기 연구소', Wh]], [-87.6, -82.9, ['두피', Wh], ['탈모', Re], ['비듬', Wh]]]);
      row(8.06, [[-124.4, -118.6, ['●', '#9aa0a8'], ['오쥬드한의원', '#c3c7cd']], [-113.4, -105, ['서울바른치과의원', '#ffe08a'], ['치과교정과', Ye, .6]], [-104.2, -100.8, ['요가미학', Wh]], [-100.1, -95.6, ['증명 · 여권', Or]], [-94.4, -89, ['전자담배', Ye], ['B1', Re, .8]], [-87.6, -82.9, ['으뜸50안경', Wh]]]);
      // 창에 붙인 글자
      for (const [a, b, y, t, c] of [[-124.6, -120.6, 9.6, '치  과', '#f2f6f5'], [-117.2, -113, 9.35, '자동차보험 · 산재보험', '#eaf3ef'], [-109.6, -105.6, 9.35, '추나 · 약침', '#eaf3ef'], [-101.8, -98.4, 9.5, '이비인후과', '#eaf3ef']]) paint(g, (a + b) / 2, y, zf - .5, b - a, .9, (q, W, H) => { if (t.length > 6) { R(q, '#e9efec', 0, 0, W, H); T(q, t, W / 2, H * .5, H * .36, '#4f7f74', { w: 700, max: W * .9 }); } else T(q, t, W / 2, H / 2, H * .85, c, { w: 900 }); }, { clear: true, px: 90, day: .02, night: .3 });
      wordsOn(-88, -83, 6, .7, zf - .46, '세무사', '#e6e8ea', { size: 46 });
      // 서쪽 모서리에 튀어나온 세로 간판, 실외기, 배수관
      const flag = [['#c4252e', '#fff', '피부과'], ['#e9ebee', '#1c4f9e', '치과'], ['#c4252e', '#ffe14a', '산부인과'], ['#f2c21a', '#17181c', '내과'], ['#d8402c', '#fff', '정신과'], ['#efeff0', '#c4252e', '약국'], ['#f2c21a', '#17181c', '안경'], ['#1f5e3f', '#fff', '한의원']];
      span(M.alum, -82.44, -82.34, 4.4, 14.2, zf - .3, zf - .2); flag.forEach(([bg, fg, t], i) => { const y = 16.9 - i * 1.62; for (const s of [-1, 1]) paint(g, -82.3 + s * .13, y, zf + .5, 1.3, 1.5, (q, W, H) => { R(q, bg, 0, 0, W, H); T(q, t, W / 2, H / 2, t.length > 3 ? 30 : 42, fg, { w: 900, max: W * .9 }); }, { ry: s * Math.PI / 2, px: 90 }); span(M.signBox, -82.42, -82.18, y, 1.5, zf - .15, zf + 1.15); });
      for (const [x, y] of [[-94.6, 5.5], [-120.4, 5.5], [-104.6, 5.5]]) { span(M.white, x - .45, x + .45, y, .7, zf - .3, zf + .06); paint(g, x - .12, y + .04, zf + .07, .6, .6, (q, W, H) => { q.fillStyle = '#3a3d42'; q.beginPath(); q.arc(W / 2, H / 2, W * .48, 0, 7); q.fill(); q.strokeStyle = '#8b8f95'; q.lineWidth = 1.4; for (let r = 6; r < W * .48; r += 4) { q.beginPath(); q.arc(W / 2, H / 2, r, 0, 7); q.stroke(); } }, { clear: true, px: 120, day: 0, night: 0 }); }
      put('cyl', g, M.steel, A1 - .15, 4, zf + .05, .13, 15, .13);
    }
    for (const x of [-126, -121.6, -117.2, -113.2, -109.2, -105.2, -100.8, -97, -87, -83.4]) cypress(x, 10.5);
  }

  // ---- 338 강남파라곤: 붉은 갈색 석재와 파란 유리, 검은 돌기둥 정문
  {
    const zf = 7.8, h = 27.5, zb = zf - .4;
    if (kit) { // 실제 모습: 갈색 화강석 5개 층 위로 베이지색 탑이 솟아 있다. 서쪽 끝 칸은 4층부터 베이지색
      const BX = -37.1, up = 20.4, top = 58; span(M.brown, B0, BX, 0, up, -15, zb); span(M.brown, BX, B1, 0, 13, -15, zb); span(M.brown2, BX, B1, 13, up - 13, -15, zb - .02);
      span(M.brown2, B0 - .1, B1 + .1, 12.9, .34, -15, zb + .22); span(M.brown2, B0 - .15, B1 + .15, up, .6, -15.1, zb + .3); span(M.brown2, B0, BX, 16.6, .22, -15, zb + .14);
      span(M.tower, B0 + .9, B1 - .9, up + .6, top - up, -14, zb - .8); for (const x of [-64.6, -55.4, -40.4, -31.2]) span(M.tower, x - 2.6, x + 2.6, up + .6, top - up - 2, zb - .8, zb - .2); span(M.brown2, B0 + .6, B1 - .6, top + .6, .7, -14.3, zb - .5); span(M.brown2, -56, -40, top + 1.2, 5, -10, 1);
      for (let f = 0; f < 2; f++) for (const [a, b] of [[-66.9, -64], [-63.4, -60.5], [-59.6, -56.8], [-55.6, -53], [-51, -48.4], [-47.6, -45], [-43.4, -41], [-40.3, -37.9], [-36.4, -33.5], [-32.7, -29.8]]) { const y = 13.75 + f * 3.4, z = zb - .02; span(M.awning, a - .1, b + .1, y - .1, 2.2, z, z + .05); span((a * 3 + f * 5 | 0) % 3 ? M.blue : M.blueLit, a, b, y, 2, z, z + .07); for (const u of [0, .5, 1]) span(M.awning, a + (b - a) * u - .045, a + (b - a) * u + .045, y, 2, z, z + .13); for (const v of [0, .66, 1.94]) span(M.awning, a, b, y + v, .07, z, z + .13); span(M.brown2, a - .2, b + .2, y - .24, .16, z, z + .2); }
      for (const [a, b, y, t, c, k] of [[-43.4, -38.4, 12.0, '포낙보청기', '#59b98a', 62], [-36.3, -30, 12.0, '청담지온유의원', '#eceae4', 58], [-43.2, -38, 8.42, '전당포', '#efe6d6', 60], [-36.4, -29.9, 8.42, '강남연정신건강의학과의원', '#eceae4', 50]]) wordsOn(a, b, y, .74, zb + .16, (q, W, H) => { T(q, t, W / 2 + 2, H / 2 + 3, k, '#0006', { w: 900, max: W * .96 }); T(q, t, W / 2, H / 2, k, c, { w: 900, max: W * .96 }); });
      for (const [a, b, y, w] of [[-43.36, -41.04, 7.0, ['전당포']], [-55.5, -53.1, 9.2, ['보청기']], [-40.2, -37.9, 9.2, ['보청기']]]) paint(g, (a + b) / 2, y, zb + .1, b - a, 1.2, (q, W, H) => { R(q, '#e8ebea', 0, 0, W, H); w.forEach((t, i) => T(q, t, W / 2, H * (i + .5) / w.length, Math.min(64, H / w.length * .56), '#33383d', { w: 900, max: W * .86 })); for (const u of [.333, .666]) R(q, '#2b2d32', W * u - 3, 0, 6, H); }, { px: 90, day: .02, night: .4 });
      put('cyl', g, M.frame, -37.25, 0, zb + .12, .11, 20, .11); put('cyl', g, M.frame, B1 - .2, 0, zb + .1, .11, 20, .11);
      span(M.signBox, B1 - .1, B1 + .06, 3, 9.6, zb + .3, zb + 1.3); [['헬스', '#17181c', '#ffe14a'], ['PT', '#17181c', '#ffffff'], ['보청기', '#e9ebee', '#1f6b3a'], ['정신과', '#e9ebee', '#33383d'], ['의원', '#e9ebee', '#1c4f9e'], ['전당포', '#c4252e', '#ffffff']].forEach(([t, bg, fg], i) => { for (const s of [-1, 1]) paint(g, B1 - .02 + s * .1, 3.1 + i * 1.58, zb + .8, .96, 1.5, (q, W, H) => { R(q, bg, 0, 0, W, H); T(q, t, W / 2, H / 2, 32, fg, { w: 900, max: W * .88 }); }, { ry: s * Math.PI / 2, px: 90 }); });
    } else {
    span(M.brown, B0, B1, 0, 13, -15, zb); span(M.brown2, B0 + .3, B1 - .3, 13, h - 13, -14.6, zb - .3); span(M.brown2, B0, B1, 13, .4, -15, zf); span(M.brown2, B0 + 1.2, B1 - 1.2, h, .5, -13.6, zb - 1.4); span(M.brown2, -52, -44, h + .5, 2.4, -8, 0);
    }
    const bays = [[-66.9, -64], [-63.4, -60.5], [-59.6, -56.8], [-55.6, -53], [-43.4, -41], [-40.3, -37.6], [-36.4, -33.5], [-32.7, -29.8]];
    bays.forEach(([a, b], i) => { for (let f = 0; f < 2; f++) pane(M.blue, M.blueLit, a, b, 5.2 + f * 3.9, 3.1, zb, 3, 2, kit ? M.alum : M.frame, (i * 5 + f * 3) % 7 < 2); });
    for (const x of [-68, -60.05, -56.2, -40.65, -37.1, -29.3, -27.6]) span(M.brown, x - .38, x + .38, 0, 13, zb, zf);
    if (!kit) for (let f = 0; 14.2 + f * 3.2 + 2 < h; f++) for (let i = 0; i < 13; i++) { const x = B0 + 2.4 + i * 3.05; box(g, M.white, x, 14.1 + f * 3.2, zb - .3, 2, 1.9, .14); box(g, (i * 7 + f * 5) % 11 < 4 ? M.blueLit : M.blue, x, 14.2 + f * 3.2, zb - .28, 1.8, 1.7, .16); }
    for (const x of [B0, B1]) for (let i = 0; i < 6; i++) for (let f = 0; f < 6; f++) box(g, (i * 5 + f * 3) % 9 < 3 ? M.blueLit : M.blue, x, 5.4 + f * 3.6, -12.6 + i * 3.5, .1, 2, 2);
    span(M.court, B0, B1, 0, .16, zb, 9.4); span(M.court, B0, B1, 0, .02, 9.4, 13);
    // 정문
    span(M.granite, -52.3, -44, 0, 10.2, zb, zb + .1); for (const x of [-51.7, -44.6]) { span(M.granite, x - .55, x + .55, 0, 9.4, zb, zf + .7); for (const d of [-.3, 0, .3]) span(M.spandrel, x + d - .06, x + d + .06, .6, 8.4, zf + .7, zf + .76); }
    span(M.granite, -52.6, -43.7, 9.2, .5, zb, zf + .9); span(M.granite, -52.9, -43.4, 9.7, .5, zb, zf + 1.15); pane(M.blue, M.blueLit, -51.1, -45.2, 4.8, 4.2, zb + .12, 4, 3, M.frame, false);
    face(-51.1, -45.2, .16, 3.1, zb + .16, { wall: '#46494f', floor: '#2a2c31', frame: '#8f939c', base: '#33353c', m: [.2, .4, .6, .8], lamps: 6, kick: 8, posters: [[.24, .5, .06, .1, '#ffffff', '#333333', ''], [.44, .5, .06, .1, '#ffffff', '#333333', ''], [.64, .5, .06, .1, '#ffffff', '#333333', '']] });
    board(-51.1, -45.2, 3.3, 1.2, zb + .1, (q, W, H) => { R(q, '#24262c', 0, 0, W, H); T(q, '강남 Paragon', W / 2, H * .42, 62, '#c9cdd6', { w: 700, max: W * .9 }); T(q, '정문', W / 2, H * .82, 22, '#9b9faa', { sp: 14 }); });
    // 가게들
    face(-67, -60.6, .16, 3.2, zb + .05, { wall: '#fffaf2', floor: '#d9cbb6', frame: '#ffffff', base: '#ffffff', m: [.12, .3, .5, .7, .88], door: [.51, .69], goods: ['#e7d7c4', '#ffffff', '#cdb79c', '#a98f78'], rows: 2, from: .42, posters: [[.15, .42, .12, .3, '#ffffff', '#555555', ''], [.72, .42, .13, .3, '#f3e4dc', '#8a5a48', '']] });
    board(-67, -60.6, 3.45, .9, zb, (q, W, H) => { R(q, '#fbfaf7', 0, 0, W, H); T(q, 'JOOYOUNG BEAUTY HOUSE', W / 2, H * .44, 34, '#22242a', { sp: 2, max: W * .9 }); T(q, '주영미용실', W / 2, H * .78, 13, '#55585f'); }, { side: M.awning });
    for (let i = 0; i < 24; i++) span(M.white, -66.6 + i * .26, -66.5 + i * .26, .16, .72, 9.5, 9.56); span(M.white, -66.7, -60.5, .74, .08, 9.48, 9.58);
    face(-59.4, -56.7, .5, 2.7, zb + .05, { wall: '#5d6a78', floor: '#333b45', frame: '#2b2d33', m: [.5], lamps: 3, posters: [[.08, .3, .34, .3, '#ffffff', '#1c5fb0', '매매'], [.58, .3, .34, .3, '#ffffff', '#c4252e', '임대']] }); wordsOn(kit ? -59.5 : -59.6, kit ? -56.4 : -56.5, 3.5, .62, kit ? zf : zb + .06, '강남파라곤 부동산', '#fff1d8', { size: 44 });
    face(-55.9, -52.7, .16, 2.9, zb + .05, { wall: '#ffd893', floor: '#8a5a34', menu: { n: 3, bg: '#22304f', fg: '#ffffff' }, counter: '#b0774a', frame: '#f2efe8', base: '#d8cdbd', m: [.58], door: [.6, .95], lamps: 7 });
    board(-55.9, -52.7, 3.4, 1.05, zb, (q, W, H) => { R(q, '#f6f4ee', 0, 0, W, H); R(q, '#1d3767', W * .16, H * .16, W * .68, H * .62); T(q, 'Slow Cali', W / 2, H * .47, 42, '#ffffff', { w: 700 }); }, { side: M.awning }); box(g, M.awning, -54.3, 2.95, zf + .45, 3.2, .06, 1.5, 0, .42);
    face(-43.4, -41, .16, 3.1, zb + .05, { wall: '#e9f0f4', floor: '#a9b2b8', frame: '#3b3e46', m: [.55], door: [.57, .95], lamps: 3, posters: [[.08, .24, .18, .2, '#ffffff', '#1c5fb0', '전세'], [.3, .24, .18, .2, '#ffffff', '#c4252e', '매매'], [.08, .5, .18, .2, '#ffffff', '#c4252e', '임대'], [.3, .5, .18, .2, '#ffffff', '#1c5fb0', '월세']] }); wordsOn(-43.7, -40.9, 3.55, .8, zb + .06, (q, W, H) => { T(q, '금성', W * .24, H / 2, 66, '#ff6a2a', { w: 900 }); T(q, '부동산', W * .72, H / 2, 40, '#fff1c4', { w: 900 }); });
    face(-40.3, -37.5, .16, 2.9, zb + .05, { wall: '#fff3df', floor: '#c99a5a', goods: ['#b3121d', '#d8a23a', '#7a0d14', '#f3e1b8'], rows: 3, frame: '#5a1b1f', base: '#7a0d14', m: [.6], door: [.62, .95] });
    board(-40.4, -37.4, 3.3, .72, zb, text('정관장', '#a3121c', '#fff0cf', { size: 44, sp: 3 }), { d: .34, side: M.red }); span(M.awning, -40.4, -37.4, 4.02, .52, zb, zb + .3); box(g, M.red, -38.9, 2.98, zf + .35, 3, .06, 1.2, 0, .42);
    face(-36.6, -29.7, .16, 3.0, zb + .05, (q, W, H) => { shop(q, W, H, { wall: '#3b3430', floor: '#1d1b1c', frame: '#1d1b1c', base: '#1d1b1c', m: [.56], lamps: 8, kick: 6 }); for (let i = 0; i < 4; i++) { R(q, '#7fc4dc', W * (.03 + i * .125), H * .44, W * .115, H * .22); R(q, '#d9f2fa', W * (.03 + i * .125), H * .44, W * .115, 4); R(q, '#9a9da6', W * (.03 + i * .125), H * .68, W * .115, H * .28); } R(q, '#fff3d6', W * .62, H * .2, W * .32, H * .78); R(q, '#ffffff', W * .6, H * .04, W * .36, H * .16); T(q, '헬스 · PT · 필라테스', W * .78, H * .125, 26, '#17181c', { w: 900, max: W * .33 }); R(q, '#2e9c57', W * .95, H * .1, W * .035, H * .85); });
    board(-36.7, -29.6, 4.05, .84, zb, (q, W, H) => { R(q, '#fbfbf9', 0, 0, W, H); T(q, 'The', W * .06, H * .56, 20, '#33353c'); T(q, 'Membership Gym', W * .46, H * .5, 56, '#2f3b2f', { w: 700, max: W * .7 }); T(q, 'CAFE · PT', W * .9, H * .5, 17, '#33353c'); }, { side: M.awning });
    board(-36.7, -29.6, 3.18, .84, zb, (q, W, H) => { R(q, '#17181c', 0, 0, W, H); q.fillStyle = '#e03131'; q.beginPath(); q.arc(W * .4, H / 2, 30, 0, 7); q.fill(); T(q, '365', W * .25, H * .52, 58, '#fff', { w: 900 }); T(q, '활', W * .4, H * .52, 40, '#fff', { w: 900 }); T(q, '새우 · 장우수산', W * .7, H * .52, 48, '#fff', { w: 900, max: W * .5 }); });
    for (const [x, z] of [[-65, 10.2], [-61.4, 10.2], [-28.6, 10.4], [-26.4, 10.4], [-37.2, 10.2]]) cypress(x, z);
  }

  // ---- 두 건물 사이: 돌담, 소나무, 계단
  span(M.tileW, -79.4, -74.6, 0, 1.9, 1, 4.6); span(M.court, -74.4, -69.2, 0, .02, -10, 12); for (let i = 0; i < 4; i++) span(M.court, -74.4, -69.2, 0, .68 - i * .17, 3.6 + i * .36, 3.96 + i * .36);
  for (const x of [-81.2, -77]) for (let i = 0; i < 3; i++) put('cone', g, M.cypress, x, 1.6 + i * 1.3, 2.6, 3.4 - i * .8, 2.2, 3.4 - i * .8, i); span(M.granite, -82.3, -74.6, 0, .6, 4.6, 6.4); for (let j = 0; j < 18; j++) put('ico', g, j % 3 ? M.shrub : M.leaf2, -82 + j * .42, .85, 5.5 + dot(-.3, .3), .8, .8, .8, dot(0, 6));

  // ---- 와일리 서쪽: 인트로 마지막 장면의 오른쪽. 제목을 가리지 않게 2층까지만 세운다. 걷기 화면에는 바로 옆 334만 세운다
  {
    const cap = (x0, x1, z1, h, m) => { caps.push([x0, x1, z1, h]); span(m, x0, x1, 0, h, -11, z1); span(M.white, x0 - .1, x1 + .1, h, .22, -11.1, z1 + .1); };
    // 334: 흰 타일 건물, 어두운 개구부와 셔터
    cap(19.6, 33.2, 7.4, 8.4, M.tileW); for (let i = 0; i < 4; i++) { const a = 20.2 + i * 3.25, b = a + 2.7; pane(M.blue, M.blueLit, a, b, 5, 1.9, 7.4, 2, 1, M.frame, i === 2); face(a, b, .1, 3.3, 7.46, i < 2 ? (q, W, H) => { R(q, '#8d9096', 0, 0, W, H); for (let y = 0; y < H; y += 9) R(q, '#777a80', 0, y, W, 3); if (!i) { R(q, '#3a3027', W * .55, H * .26, W * .4, H * .74); R(q, '#c9ccd2', W * .6, H * .6, 4, 22); } } : { wall: '#4b4238', floor: '#2b2622', frame: '#2b2622', m: [.33, .66], lamps: 3 }); } span(M.tileW, 19.6, 33.2, 3.9, .5, 7.4, 7.8);
    if (opt.open) {
    // 332: 짙은 회색 석재, 큰 쇼윈도 세 칸
    cap(33.4, 43.8, 7.7, 8, M.greyWall); [[34.1, 37, { wall: '#efe6da', floor: '#cdbda8', frame: '#33353c', m: [], lamps: 3, posters: [[.14, .16, .72, .74, '#d9b8a6', '#ffffff', '']] }], [37.4, 40.3, { wall: '#fff1d8', floor: '#b59a78', frame: '#33353c', m: [.5], goods: ['#8a9a7a', '#d9c7a8', '#ffffff', '#6b5a48'], rows: 2, from: .4 }], [40.7, 43.3, { wall: '#ffeccb', floor: '#a88a66', frame: '#33353c', m: [.5], door: [.52, .94], counter: '#5a4a3c' }]].forEach(([a, b, o]) => { face(a, b, .2, 3.1, 7.76, o); pane(M.blue, M.blueLit, a, b, 4.9, 2.1, 7.7, 2, 1, M.frame, false); });
    // 330: 흰 틀의 피자집, 검은 간판의 닭발집
    cap(53.1, 57.4, 6.4, 7.6, M.darkBrick); span(M.white, 53.1, 57.4, 0, 4.2, 6.4, 6.7); face(53.9, 56.9, .3, 2.5, 6.74, { wall: '#ffe2a8', floor: '#b9793c', menu: { n: 3, bg: '#7a1c12', fg: '#ffe2a8' }, counter: '#c9552b', frame: '#d9dade', m: [.33, .66] }); wordsOn(53.5, 57.2, 3.05, .9, 6.76, '서오릉피자', '#2c2723', { size: 60 }); for (let i = 0; i < 3; i++) box(g, M.blueLit, 54.2 + i * 1.2, 5.2, 6.42, .6, 1.1, .1);
    cap(57.6, 60.8, 6, 7, M.darkBrick); face(57.8, 60.6, .1, 2.9, 6.06, { wall: '#ffc46b', floor: '#5a3a24', frame: '#2b211c', m: [.5], door: [.52, .94], posters: [[.08, .3, .3, .4, '#ffe14a', '#a3121c', '닭발']] }); board(57.7, 60.7, 3.1, .95, 6, text('팔당닭발', '#1d1713', '#ffd84a', { size: 58 }));
    // 328 일대: 붉은 벽돌 피자집, 초록 유리 빌딩, 흰 돌과 세로 날개벽 건물, 베이지 석재 건물
    cap(62.8, 70.9, 5.6, 8.4, M.redBrick); face(63.2, 70.5, .1, 2.8, 5.66, { wall: '#ffe9c2', floor: '#8a5a34', frame: '#1f4a3d', base: '#1f4a3d', m: [.36, .68], door: [.42, .62], posters: [[.04, .14, .28, .74, '#2a6b3f', '#ffffff', 'PIZZA'], [.72, .2, .24, .5, '#c4252e', '#ffffff', '']] }); board(63, 70.7, 3, 1, 5.6, (q, W, H) => { R(q, '#1f4a3d', 0, 0, W, H); R(q, '#c4252e', W * .3, H * .2, W * .26, H * .6); T(q, 'PAPA JOHNS', W * .43, H * .52, 30, '#fff', { w: 900, max: W * .23 }); T(q, '파파존스 피자', W * .76, H * .52, 42, '#fff', { w: 900, max: W * .36 }); }, { side: M.green }); board(63, 70.7, 4.3, .8, 5.6, text('셀프 스튜디오 · 증명 · 여권', '#2b3a4a', '#ffffff', { size: 38 }));
    pane(M.mint, M.mintLit, 63.6, 70.2, 5.6, 1.9, 5.6, 5, 1, M.frame, true);
    cap(72, 83.6, 5.4, 8.8, M.alum); for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) pane(M.mint, M.mintLit, 72.2 + i * 2.26, 72.2 + (i + 1) * 2.26, 4.1 + f * 2.35, 2.2, 5.4, 2, 1, M.white, (i + f * 2) % 4 === 0); face(72.3, 83.3, .1, 3.5, 5.46, { wall: '#d9ebe6', floor: '#8fa8a2', frame: '#e6ebea', base: '#6f7f7c', m: [.14, .28, .42, .6, .74, .88], door: [.44, .58], lamps: 9 }); span(M.awning, 76.4, 80.2, 3.1, .16, 5.4, 7.4);
    cap(84.4, 92.2, 5.4, 8.2, M.white); for (let i = 0; i < 12; i++) span(M.alum, 88.2 + i * .33, 88.3 + i * .33, 3.6, 4.2, 5.4, 5.7); pane(M.blue, M.blueLit, 84.9, 87.9, 4.4, 2.8, 5.4, 2, 1, M.frame, true); face(84.8, 91.8, .1, 3, 5.46, { wall: '#3b4046', floor: '#1f2226', frame: '#c6c9d0', m: [.2, .4, .6, .8], lamps: 9, posters: [[.42, .28, .16, .3, '#d7f22e', '#17181c', '']] }); span(M.yellow, 88.4, 91.4, 3.2, .3, 5.4, 5.56);
    cap(92.8, PL, 6.4, 7.4, M.beige); for (let i = 0; i < 3; i++) { const a = 93.6 + i * 3.4; face(a, a + 2.5, .4, 2.7, 6.46, { wall: '#e9d9b8', floor: '#8a7458', frame: '#5a4a3c', m: [.5], lamps: 3 }); pane(M.blue, M.blueLit, a, a + 2.5, 4.4, 1.7, 6.4, 2, 1, M.frame, i === 1); }
    if (!kit) for (const x of [35.5, 56, 64.5, 73, 82, 91]) tree(g, x, 16.2, .9);
    }
  }

  // 건물 번호: 걷기 안내용 돌출 간판. 실제 거리에는 없어서 인트로에서는 달지 않는다
  const number = (no, name, x, y, z, c, w = 2.3) => {
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; const q = cv.getContext('2d'); q.fillStyle = c; q.fillRect(0, 0, 512, 384); q.strokeStyle = '#fff'; q.lineWidth = 10; q.strokeRect(20, 20, 472, 344);
    q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = `700 200px ${FONT}`; q.fillText(no, 256, 160); q.font = `700 64px ${FONT}`; q.fillText(name, 256, 300, 440);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    const m = M['no' + no] = new THREE.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .25, roughness: .5 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(.2, w * .75, w), [m, m, M.frame, M.frame, M.frame, M.frame]); b.position.set(x, y, z + w / 2 + .1); b.castShadow = b.userData.cast = true; g.add(b);
  };
  if (!opt.open) { number('342', 'SK허브블루', -84.4, 5.6, 8, '#2a55c4', 2.4); number('338', '강남파라곤', -43.4, 5.6, 8.6, '#2a55c4', 2.6); number('336', '와일리', -11.2, 5, 8.4, '#7d23f4', 2.8); }

  if (opt.follow) exit(g, -104.7, 14.7, '2'); else exit2(g);
  // 따릉이 대여소
  for (let i = 0; i < 8; i++) { if (kit) { kit.bike(g, -86 + i * 1.05, 16.4); continue; } const o = at(g, -86 + i * 1.05, 0, 16.4, 0); for (const z of [-.52, .52]) o('cyl', M.black, -.03, .34, z, .66, .06, .66, 0, 0, Math.PI / 2); o('box', M.bike, 0, .52, 0, .07, .09, .9); o('box', M.bike, 0, .5, -.18, .07, .5, .07); o('box', M.black, 0, 1, -.18, .16, .07, .28); o('box', M.bike, 0, .5, .46, .06, .62, .06); o('box', M.black, 0, 1.12, .44, .56, .05, .05); o('box', M.white, 0, .82, .62, .34, .24, .26); }
  box(g, M.steel, -82.3, 0, 17.3, 8.4, .5, .12); box(g, M.bike, -77.4, 0, 16.6, .9, 2.1, .18); box(g, M.white, -77.4, 1.1, 16.71, .6, .7, .03);
  // 버스정류장: 검은 틀 쉘터와 흰 둥근 틀의 쉘터
  { const o = at(g, -45, 0, 15.9, 0); o('box', M.frame, 0, 2.5, 0, 6.2, .14, 1.7); o('box', M.clear, 0, .3, -.7, 5.8, 2.1, .05); for (const x of [-3, 0, 3]) o('box', M.frame, x, 0, -.7, .1, 2.5, .1); o('box', M.red, -.4, .42, -.35, 3.2, .08, .45); for (const x of [-1.7, .9]) o('box', M.red, x, 0, -.35, .1, .42, .4); o('box', M.frame, 2.5, .2, -.5, 1.2, 2.2, .2); o('box', M.screen2, 2.5, .35, -.38, 1, 1.9, .04);
    const p = at(g, -36.4, 0, 15.9, 0); if (!opt.follow) { p('box', M.awning, 0, 2.5, 0, 8.4, .2, 1.9); p('box', M.awning, 4.15, 0, 0, .16, 2.6, 1.9); p('box', M.awning, 0, 0, -.1, 8.4, .1, 1.7); p('box', M.clear, 0, .1, -.85, 8.2, 2.4, .05); p('box', M.clear, 2, .1, .8, 4.2, 2.4, .05); p('box', M.awning, 1.6, .42, -.45, 3.6, .1, .45); for (const x of [-3.9, -1.4]) p('box', M.awning, x, 0, .6, .1, 2.5, .1); paint(g, -37.9, .3, 16.82, 1.7, 2.1, (q, W, H) => { const a = q.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#f4ecff'); a.addColorStop(.7, '#d9ecff'); a.addColorStop(1, '#7ed39a'); q.fillStyle = a; q.fillRect(0, 0, W, H); T(q, '강남구', W / 2, H * .2, 30, '#7d23f4', { w: 900 }); for (let i = 0; i < 5; i++) R(q, '#5a4a8a', W * .2, H * (.36 + i * .07), W * dot(.35, .6), 4); for (let i = 0; i < 5; i++) { q.fillStyle = i % 2 ? '#2f9e5c' : '#58c27d'; q.beginPath(); q.arc(W * i / 4, H, W * .2, 0, 7); q.fill(); } }, { day: .35, night: 1 }); }
    cyl(g, M.steel, -49.6, 0, 17, .1, 3.2, .1); box(g, M.stopBlue, -49.6, 2.5, 17, .9, .9, .08); box(g, M.white, -49.6, 2.75, 17.05, .5, .3, .02); }
  // 가로수, 가로등, 신호등
  if (!kit) for (let x = -49.8; x > -157; x -= 8.4) if (Math.abs(x + 103.5) > 12.5 && x < -51 && Math.abs(x + 56) > 11 && Math.abs(x + 82) > 7.5 && Math.abs(x + 141) > 4.5) tree(g, x, 16.3, rnd(.88, 1.02));
  if (!kit) for (let x = -52; x > -157; x -= 11) if (Math.abs(x + 141) > 5) tree(g, x, NZ + 2.2, rnd(.85, 1));
  if (!kit) for (const x of [-190, -194.5]) tree(g, x, 12, .9);
  const post = (x, z, s) => { cyl(g, M.black, x, 0, z, .13, 6.4, .13); box(g, M.black, x, 6.4, z + s * .8, .12, .1, 1.8); box(g, M.lamp, x, 6.3, z + s * 1.4, .3, .09, .8); };
  for (const x of [-26, -64, -120, -134, -154]) post(x, 17.3, 1); for (const x of [-20, -75, -110]) post(x, NZ + .8, -1);
  for (const [x, z] of [[-137.8, 17.4], [-158.8, 11.6], [-137.8, NZ + .6]]) { cyl(g, M.black, x, 0, z, .12, 3.2, .12); box(g, M.black, x, 2.5, z, .34, .8, .26); box(g, M.tail, x - .18, 2.95, z, .03, .2, .16); box(g, M.go, x - .18, 2.6, z, .03, .2, .16); }
  for (const [x, z, a, t] of [[-118, 12.2, 1.6, M.white], [-116.9, 12.5, 1.6, M.denim], [-89, 11.6, -1.5, M.steel], [-66, 14.6, -1.6, M.steel], [-46.8, 15.5, .2, M.violet], [-44.4, 15.4, -.2, M.black], [-37, 11.8, -1.5, M.white], [-143, 16, 0, M.orange], [-149, 12, 1.4, M.black], [-98, NZ + 3, 1.5, M.white]]) person(g, x, 0, z, a, t);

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
  Object.assign(route, { len, walkTo, trail, wide, walker: W, xs: { exit: -104.7, bike: -82, bus: -41, side: -21 } }); walkTo(0);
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
  // 와일리 1층 앞면 (로드뷰 기준): 돌 처마에 간판, 커튼과 블라인드를 단 통유리, 가운데 검은 문, 오른쪽 현관
  {
    const zf = Z1 - 1.2, F0 = 3.1, wall = (x0, x1, z0 = zf - .1, z1 = Z1 + .2) => box(g, M.panel, (x0 + x1) / 2, 0, (z0 + z1) / 2, x1 - x0, F0 + .01, z1 - z0);
    box(g, M.panel, (X0 - .2 + CX) / 2, F0, Z1 - .45, CX - X0 + .2, H[1] - SL - F0, 1.3);
    wall(X0 - .2, -9.2); wall(-3.1, -1.35, zf - .1, zf + .55); wall(2.86, 3.36); wall(5.46, CX);
    box(g, M.steel, -9.98, 0, Z1 + .2, .95, 2.3, .05); box(g, M.frame, -9.62, 1.05, Z1 + .24, .05, .2, .05);
    box(g, M.black, -2.22, 0, zf + .55, 1.25, 2.4, .05); box(g, M.glass, -2.22, .08, zf + .59, 1.05, 2.2, .03); box(g, M.steel, -1.78, .85, zf + .64, .04, .7, .04);
    for (let i = 0; i < 7; i++) cyl(g, M.awn, -9.08 + i * .13, .05, zf - .24, .13, 3.8, .16);
    box(g, M.blind, -3.66, .1, zf - .14, 1, 3.72, .02); for (let i = 0; i < 3; i++) box(g, M.blind, -.64 + i * 1.37, kit ? 3.3 : 2.05, zf - .14, 1.31, kit ? .53 : 1.78, .02);
    box(g, M.panel, 4.9, F0 - .1, Z1 + .5, 4.1, .16, 1.2); sign(g, -6.2, 3.63, Z1 + .2, 2.2, 0, '#5b21c9', 7, .011); // 가까이서 비스듬히 보여 촘촘히 겹친다
    for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) box(g, M.steel, X0 - .22, 2.1 + j * .1, -4.4 + i * 4.1, .06, .05, 1.5); // 골목 쪽 환기창
  }
  // 진입 마당, 가로수, 화단
  box(g, M.tile, -1.6, 0, 11, 17, .02, 4.6);
  if (!kit) for (const x of opt.open ? [-13.4, 8.2, 17, 27] : opt.route ? [-13.4, -4.8, 8.2, 17, 27] : [-18.6, -11.6, -4.8, 8.2, 17, 27]) tree(g, x, 16.2, x === -4.8 || x === 8.2 ? .8 : rnd(.95, 1.1));
  // 보도 끝의 낮은 울타리 나무
  for (const [x0, x1] of [[-3.6, 6.8]]) { box(g, M.stone, (x0 + x1) / 2, 0, 15.3, x1 - x0 + .3, .16, 1.7); box(g, M.hedge, (x0 + x1) / 2, .1, 15.3, x1 - x0, .62, 1.35); if (kit) kit.hedge(g, x0, x1, 15.3, .12, .8, 1.4); else for (let x = x0 + .2, j = 0; x < x1; x += .36, j++) for (const z of [14.85, 15.3, 15.75]) put('ico', g, (j + z * 20) % 3 < 1 ? M.shrub : M.hedge, x, .72, z + dot(-.08, .08), .56, .34, .56, dot(0, 6)); }
  // 지하 주차장 입구
  box(g, M.stone, 11.35, 0, -2.6, .3, 2.9, 7); box(g, M.stone, 14.6, 0, -2.6, .3, 2.9, 7); box(g, M.white, 13, 2.9, -2.6, 3.8, .3, 7.4); box(g, M.black, 13, 0, -2.2, 3, 2.9, 6); box(g, M.yellow, 13, 2.62, .93, 3, .24, .06); box(g, M.road, 13, .004, 4.8, 3, .01, 8);
  // 이웃 건물은 단순한 덩어리
  const mass = (x, z, w, d, h) => { box(g, M.mass, x, 0, z, w, h, d); box(g, M.massTop, x, h, z, w - .8, .25, d - .8); for (let i = 1; i < h / 3.4; i++) box(g, M.massTop, x, i * 3.4, z, w + .12, .18, d + .12); };
  if (!opt.route) mass(-24.6, -2, 15, 21, 13.6);
  if (!opt.route) mass(25.6, -2.4, 14.6, 20, 17);
  if (!opt.route) exit(g, -28.6, 13.4);
  // 가로등과 행인
  for (const lx of opt.route ? [1.6, 21] : [-15.2, 1.6, 21]) { cyl(g, M.black, lx, 0, 17.3, .13, 6.4, .13); box(g, M.black, lx, 6.4, 18.1, .12, .1, 1.8); box(g, M.lamp, lx, 6.3, 18.7, .3, .09, .8); }
  person(g, -4.6, 0, 13.6, 1.6); person(g, -5.5, 0, 13.9, 1.6); person(g, opt.open ? 15.2 : 3.4, .02, opt.open ? 11.2 : 11.6, 3.1); if (opt.open) thrower('start', g, -100.9, 0, 14.5, Math.PI / 2, M.purple); if (!opt.route) person(g, -19, 0, 14, -1.4, M.white); person(g, 15.6, 0, 14.4, 1.3, M.yellow); if (!opt.route) person(g, -25.6, 0, 12.4, 2, M.black);
  carAt(g, 5, -.06, -17.8, 0, M.car2); carAt(g, -13, -.06, -17.8, 0, M.car);
}
kit?.street(F[1], { box, cyl, put, paint, R, T, M, tree, carAt, person, PL, E0, caps });
// 땅속: 지하층 둘레를 채운 블록
{
  const top = -SL, bot = -7.9, h = top - bot, b = (x0, x1, z0, z1, y = bot, hh = h) => box(earth, M.soil, (x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, hh, z1 - z0);
  b(-PL, -PX - .02, PZa, PZb); b(PX + .02, PL, PZa, PZb); b(-PX - .02, PX + .02, PZa, PZ0 - .02); b(-PX - .02, PX + .02, PZ1 + .02, PZb); b(-PX - .02, PX + .02, PZ0 - .02, PZ1 + .02, bot - .4, .9);
  b(-PL, PL, PZa, PZb, bot - .4, .4);
  if (opt.route) { const far = new THREE.Group(); scene.add(far); box(far, M.soil, (E0 - PL) / 2 - .01, bot - .4, (PZa + PZb) / 2, -PL - E0, h + .4, PZb - PZa); }
  box(block, M.soil, 0, bot - .4, (PZa + PZb) / 2, PL * 2, h + .4, PZb - PZa);
}
if (kit) { kit.paintAll(M); kit.done(); }
flush();

// ---------------------------------------------------------------- 달리는 차
const cars = (kit ? kit.traffic() : [[M.bus, 19.75, 5.2, -1, -9], [M.car, 23, 7.4, -1, 7], [M.taxi, 26.2, 8.2, -1, -6], [M.car2, 26.2, 8.2, -1, 23], [M.car2, 29.7, 6.8, 1, 13], [M.taxi, 29.7, 6.8, 1, -17], ...(opt.route ? [[M.bus, 19.75, 5.2, -1, -118], [M.car, 23, 7.4, -1, -62], [M.car2, 23, 7.4, -1, -150], [M.taxi, 26.2, 8.2, -1, -95], [M.car, 26.2, 8.2, -1, -178], [M.car, 29.7, 6.8, 1, -78], [M.taxi, 29.7, 6.8, 1, -140], [M.bus, 36.5, 5.4, 1, -50], [M.car2, 33.2, 7.8, 1, -110], [M.car, 33.2, 7.8, 1, -24], [M.taxi, 36.5, 5.4, 1, -160]] : [])]).map(([m, z, v, s, x, color]) => {
  const g = new THREE.Group(); g.userData.flat = true; g.position.set(x, -.14, z); g.rotation.y = s > 0 ? 0 : Math.PI;
  if (kit) g.add(kit.vehicle(m, color)); else if (m === M.bus) { box(g, m, 0, .45, 0, 10.6, 2.6, 2.4); box(g, M.black, .1, 1.5, 0, 10.2, 1, 2.44); box(g, M.white, 0, 3.05, 0, 9.6, .14, 2.1); for (const a of [-3.4, 3.4]) for (const b of [-1.05, 1.05]) put('cyl', g, M.black, a, .45, b - .13, .95, .26, .95, 0, Math.PI / 2); for (const b of [-.85, .85]) box(g, M.lamp, 5.3, .8, b, .05, .24, .4); }
  else carAt(g, 0, 0, 0, 0, m);
  if (!kit) box(g, M.black, 0, .008, 0, m === M.bus ? 10.4 : 4.3, .01, m === M.bus ? 2.3 : 1.7);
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
  if (route) { M.path.emissiveIntensity = .3 + n * .5; for (const k of ['no342', 'no338', 'no336']) if (M[k]) M[k].emissiveIntensity = .2 + n * .5; for (const m of route.lits) m.emissiveIntensity = n * .85; for (const [m, a, b] of route.panes) mix(a, b, n, m.color); }
  for (const [m, day, night] of boards) m.emissiveIntensity = day + (night - day) * n;
  mix('#5b1cb8', '#7a1fa8', n, M.soil.color);
  M.purple.emissive.set('#7d23f4'); M.purple.emissiveIntensity = n * .22; M.glass.opacity = .42 - n * .2; M.curtain.opacity = .74 - n * .27;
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

return { scene, F, lift, hemi, sun, glow, boards, ORDER, Y, X0, Z1, M, crew, throwers, cars, signs, earth, light, pit, shade, route, aim, span: [E0 + 4, opt.route ? PL - 3 : 36] };
}
if (typeof module === 'object' && module.exports) module.exports = { createWylie };
