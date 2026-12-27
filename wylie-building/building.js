// 와일리 빌딩 3D 페이지: 카메라, 버튼, 이름표. 건물 모양은 model.js에 있다.
{
const $ = id => document.getElementById(id);
const stage = $('stage'), view = $('view'), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const INFO = {
  all: ['메이트리 빌딩', '드래그해서 돌리고, 버튼으로 층을 열어 보세요.'],
  R: ['옥상', '적갈색 데크와 초록 바닥, 흰 난간벽. 홈페이지의 옥상 행사 사진을 참고했습니다.'],
  7: ['7층', '작은 창이 띠처럼 둘러 있는 맨 위층입니다. 내부 자료는 없습니다.'],
  6: ['6층', '내부 자료는 없습니다.'],
  5: ['5층 와일리', '업무 공간과 회의실, 노란 윙체어. 자리 배치는 추정입니다.'],
  4: ['4층 와일리', '일하는 공간입니다. 자리와 회의실 배치는 추정입니다.'],
  3: ['3층', '다른 입주사 층입니다. 내부 자료는 없습니다.'],
  2: ['2층', '다른 입주사 층입니다. 내부 자료는 없습니다.'],
  1: ['1층 라운지', '모여서 이야기하는 소통공간입니다. 가구는 홈페이지 사진을 참고했습니다.'],
  B1: ['지하 1층', '주차장으로 추정했습니다.'],
  B2: ['지하 2층', '주차장으로 추정했습니다.'],
};

THREE.ColorManagement.legacyMode = false;
let gl;
try { gl = new THREE.WebGLRenderer({ canvas: view, antialias: true, alpha: true }); }
catch (e) { $('wait').textContent = '이 브라우저에서는 3D 화면(WebGL)을 열 수 없습니다.'; throw e; }
const { scene, F, lift, ORDER, Y, X0, Z1, cars, earth, light, pit, shade, route, aim, span } = createWylie(THREE, gl, { route: true });
const cam = new THREE.PerspectiveCamera(30, 1, 1, 900);

// ---------------------------------------------------------------- 카메라
const HOME = { az: -.5, el: .3, d: 106, x: 0, y: 9.8, z: 4, fov: 30 };
const now = { ...HOME }, to = { ...HOME };
let night = 0, nightTo = 0, sel = 'all', zoom = 1, spin = !calm, dir = 1, fit = 1;
function select(k) {
  if (mode) leave();
  sel = k; const i = ORDER.indexOf(k), under = k[0] === 'B';
  const up = f => k !== 'all' && ORDER.indexOf(f) > i;
  for (const f of ORDER) lift[f].to = up(f) ? (under ? 190 : 24) : 0;
  shade(up);
  if (under) pit(true);
  stage.classList.toggle('under', under);
  zoom = 1;
  if (k === 'all') Object.assign(to, HOME);
  else Object.assign(to, { az: k === 'R' ? -.5 : -.38, el: k === 'R' ? .55 : under ? .98 : .86, d: k === 'R' ? 58 : under ? 62 : 50, x: 0, y: Y[k] + .5, z: k === 'R' ? -1 : 0 });
  stage.classList.toggle('open', k !== 'all');
  for (const b of $('lift').children) b.setAttribute('aria-pressed', b.dataset.k === k);
  const [a, b] = INFO[k]; $('cap').children[0].textContent = a; $('cap').children[1].textContent = b;
  gl.shadowMap.needsUpdate = true;
}
$('lift').innerHTML = [['R', '옥상'], ['7', '7'], ['6', '6'], ['5', '5', 'home'], ['4', '4', 'home'], ['3', '3'], ['2', '2'], ['1', '1', 'home'], ['B1', 'B1'], ['B2', 'B2'], ['all', '전체', 'wide']]
  .map(([k, t, c]) => `<button type="button" data-k="${k}" class="${c || ''}" aria-label="${k === 'all' ? '건물 전체' : INFO[k][0]}">${t}</button>`).join('');
$('lift').addEventListener('click', e => { const b = e.target.closest('button'); if (b) select(b.dataset.k); });

// ---------------------------------------------------------------- 역에서 걸어오기
// mode: '' 건물 보기, 'walk' 걸어가기, 'map' 길 전체 보기. m: 출구에서 걸어온 거리(m)
let mode = '', tick = false, m = 0, going = false, daz = 0, del = 0;
const STEPS = [
  [0, '강남구청역 2번 출구', '사거리를 등지고 학동로를 따라 걷습니다.'],
  [13, '학동로 342, SK허브블루', '왼쪽에 건물을 두고 곧장 갑니다. 따릉이 대여소를 지납니다.'],
  [37, '버스정류장', '‘강남구청역2번출구’ 정류장입니다. 버스로 오면 여기서 내립니다.'],
  [56, '학동로 338, 강남파라곤', '건물 번호가 342, 338, 336으로 줄어듭니다.'],
  [75, '학동로50길', '작은 길 하나만 건너면 됩니다.'],
  [90, '학동로 336, 메이트리 빌딩', '1층 라운지와 4·5층이 와일리입니다.'],
];
const ease = t => t * t * (3 - 2 * t), clamp01 = t => Math.min(1, Math.max(0, t));
function say(a, b) { const c = $('cap').children; if (c[0].textContent !== a) c[0].textContent = a; if (c[1].textContent !== b) c[1].textContent = b; }
function guide() {
  const p = route.walkTo(m), left = Math.round(route.len - m);
  $('way').value = m; $('way').setAttribute('aria-valuetext', `${Math.round(m)}m 걸음, ${left}m 남음`);
  $('left').textContent = left > 0 ? `${left}m 남음` : '도착';
  route.wide.visible = mode === 'map';
  if (mode === 'map') { say('2번 출구에서 와일리까지', '학동로를 따라 곧장 약 110m, 걸어서 2분쯤 걸립니다.'); return; }
  const s = STEPS.filter(x => m >= x[0]).pop(); say(s[1], s[2]);
  // 뒤에서 따라가다가, 길을 건널 즈음 뒤로 물러나 건물 전체를 보여 준다
  const e = ease(clamp01((m - 66) / (route.len - 68))), i = ease(clamp01(m / 9)), mix = (a, b) => a + (b - a) * e;
  Object.assign(to, { x: mix(p.x + 5.5 * i, -1), y: mix(2.9, 10.6), z: mix(p.z + .3, 5), az: mix(-1.52 + .5 * (1 - i), -.62) + daz, el: Math.min(1.3, Math.max(.04, mix(.17, .16) + del)), d: mix(15.5, 66), fov: mix(46, 38) });
}
const setGoing = v => { going = v; $('go').textContent = v ? '멈춤' : m >= route.len ? '다시 걷기' : '걷기'; };
function enter(k) {
  if (!mode) { select('all'); setSpin(false); }
  mode = k; stage.classList.add('walking'); $('map').textContent = k === 'map' ? '가까이 보기' : '길 전체'; zoom = 1; daz = del = 0;
  if (k === 'map') { setGoing(false); const tall = cam.aspect < 1; Object.assign(to, { x: tall ? -56 : -49, y: 0, z: tall ? 14 : 20, az: tall ? -1.3 : -.14, el: tall ? .66 : .6, d: tall ? 128 : 186, fov: 30 }); }
  guide();
}
function leave() { mode = ''; route.wide.visible = false; going = false; stage.classList.remove('walking'); m = 0; route.walkTo(0); route.trail.count = 0; }
$('start').onclick = () => { m = 0; enter('walk'); Object.assign(now, to); setGoing(!calm); $('go').focus({ preventScroll: true }); };
$('go').onclick = () => { if (mode === 'map') enter('walk'); if (m >= route.len) m = 0; setGoing(!going); guide(); };
$('map').onclick = () => { const back = mode === 'map'; enter(back ? 'walk' : 'map'); };
$('home').onclick = () => { select('all'); $('start').focus({ preventScroll: true }); };
$('way').max = route.len; $('way').oninput = () => { m = +$('way').value; if (mode === 'map') enter('walk'); setGoing(false); guide(); };

const setSpin = v => { spin = v; $('spin').textContent = v ? '회전 멈춤' : '자동 회전'; $('spin').setAttribute('aria-pressed', v); };
$('spin').onclick = () => setSpin(!spin);
const setNight = v => { nightTo = v ? 1 : 0; root.classList.toggle('night', v); $('time').textContent = v ? '낮으로' : '밤으로'; if (calm) night = nightTo; };
$('time').onclick = () => setNight(!nightTo);
const zoomBy = f => { zoom = Math.min(1.5, Math.max(.35, zoom * f)); };
$('zin').onclick = () => zoomBy(.82); $('zout').onclick = () => zoomBy(1.22);

const ptr = new Map(); let gap = 0;
const turn = (dx, dy) => { if (mode === 'walk') { daz = Math.max(-1.1, Math.min(1.4, daz - dx)); del = Math.max(-.12, Math.min(.9, del + dy)); guide(); return; } to.az -= dx; to.el = Math.min(1.45, Math.max(.06, to.el + dy)); };
view.addEventListener('pointerdown', e => { ptr.set(e.pointerId, e); try { view.setPointerCapture(e.pointerId); } catch {} setSpin(false); gap = 0; });
view.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId); if (!p) return;
  if (ptr.size === 1) turn((e.clientX - p.clientX) * .006, (e.clientY - p.clientY) * .005);
  ptr.set(e.pointerId, e);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], g = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap) zoomBy(gap / g); gap = g; }
});
for (const n of ['pointerup', 'pointercancel']) view.addEventListener(n, e => { ptr.delete(e.pointerId); gap = 0; });
view.addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); zoomBy(Math.exp(e.deltaY * .01)); } }, { passive: false });
view.addEventListener('keydown', e => { const k = { ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08] }[e.key]; if (k) { e.preventDefault(); setSpin(false); turn(...k); } });

const size = () => {
  const w = stage.clientWidth, h = stage.clientHeight; gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); gl.setSize(w, h, false);
  cam.aspect = w / h; fit = Math.max(1, Math.pow(1.5 / cam.aspect, .82));
  // 버튼 영역을 뺀 화면의 가운데에 건물이 오게 한다
  const tall = w <= 600; cam.setViewOffset(w, h, tall ? 0 : w * .045, tall ? h * .11 : 0, w, h);
};
const sizer = new ResizeObserver(size); sizer.observe(stage);

// ---------------------------------------------------------------- 이름표
const tags = [['와일리 4·5층', F[5], X0 - .4, Y[5], Z1, 'left'], ['강남구청역 2번 출구', F[1], route.xs.exit, 4, 14.7], ['따릉이', F[1], route.xs.bike, 2.4, 16.4], ['버스정류장', F[1], route.xs.bus, 3.4, 15.9], ['SK허브블루 342', F[1], -118, 32.4, 10], ['강남파라곤 338', F[1], -47, 29, 9], ['학동로50길', F[1], route.xs.side, 1.6, 2], ['와일리 336', F[1], 0, 28.4, 6]]
  .map(([t, g, x, y, z, side]) => { const el = document.createElement('div'); el.className = 'tag'; el.textContent = t; stage.append(el); return { el, g, side, p: new THREE.Vector3(x, y, z) }; }), v3 = new THREE.Vector3();
function label() {
  const w = stage.clientWidth, h = stage.clientHeight, small = w <= 600;
  for (const { el, g, side, p } of tags) {
    v3.copy(p); v3.y += g.position.y; const near = v3.distanceTo(cam.position); v3.project(cam);
    const x = (v3.x + 1) / 2 * w, y = (1 - v3.y) / 2 * h, tw = el.offsetWidth;
    const px = side ? x - tw - 10 : x - tw / 2, py = y - el.offsetHeight;
    const show = side ? !mode && sel === 'all' && Math.cos(now.az) > .1 && x > -10 && x < w : mode && v3.z < 1 && px > 4 && px + tw < w - 4 && (mode === 'map' || (near < 60 && near > 9));
    el.style.transform = `translate(${side ? Math.max(8, Math.min(w - tw - 8, px)) : px}px,${py}px)`;
    el.style.opacity = show && py > (mode ? 90 : 110) && py < h - (small ? (mode ? 250 : 380) : 40) ? 1 : 0;
  }
}

// ---------------------------------------------------------------- 재생
let last = 0, seen = true;
const watch = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); watch.observe(stage);
function step(dt) {
  const k = calm ? 1 : 1 - Math.exp(-dt * 4.2);
  if (going) { m = Math.min(route.len, m + dt * 5.6); if (m >= route.len) setGoing(false); guide(); }
  if (spin && !ptr.size) { const c = sel === 'all' ? HOME.az : to.az; if (sel === 'all') { if (to.az > c + 1.15) dir = -1; if (to.az < c - .35) dir = 1; } to.az += dir * dt * .07; }
  for (const a in now) now[a] += ((a === 'd' ? to.d * zoom : to[a]) - now[a]) * k;
  let moving = false;
  for (const f of ORDER) { const l = lift[f], d = l.to - l.now; if (Math.abs(d) > .005) { l.now += d * k; moving = true; } else l.now = l.to; F[f].position.y = l.now; }
  if (moving) gl.shadowMap.needsUpdate = true;
  if (earth.visible && sel[0] !== 'B' && lift[1].now < .01) { pit(false); gl.shadowMap.needsUpdate = true; }
  if (Math.abs(nightTo - night) > .002) night += (nightTo - night) * k; else night = nightTo;
  light(night, { [sel]: .3 });
  if (!calm) for (const c of cars) { let x = c.g.position.x + c.v * dt; if (x > span[1]) x = span[0]; if (x < span[0]) x = span[1]; c.g.position.x = x; const e = Math.min(1, Math.max(.001, Math.min(x - span[0], span[1] - x) / 5)); c.g.scale.setScalar(e); }
  const d = now.d * (mode === 'map' ? Math.max(1, 1.5 / cam.aspect * (cam.aspect < 1 ? .62 : 1)) : mode ? 1 + (fit - 1) * .55 * clamp01((now.d - 15.5) / 50) : fit), r = d * Math.cos(now.el);
  cam.position.set(now.x + r * Math.sin(now.az), now.y + d * Math.sin(now.el), now.z + r * Math.cos(now.az)); cam.lookAt(now.x, now.y, now.z);
  if (Math.abs(cam.fov - now.fov) > .01) { cam.fov = now.fov; cam.updateProjectionMatrix(); }
  if (mode === 'map' ? aim(-60, 120) : aim(mode ? Math.round(now.x / 6) * 6 : 0)) gl.shadowMap.needsUpdate = true;
  if (mode === 'walk' && (tick = !tick)) gl.shadowMap.needsUpdate = true; // 걷는 사람의 그림자는 두 프레임에 한 번
}
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; if (!seen) return;
  step(dt); gl.render(scene, cam); label();
}
const theme = root.dataset.theme;
setNight(theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches); night = nightTo;
route.trail.count = 0; size(); setSpin(spin); select('all'); light(night, { [sel]: .3 }); $('wait').remove();
// 정지 화면 확인용: 원하는 상태를 바로 적용해 한 장 그린다
window.shot = o => { spin = false; seen = false; if (o.k) select(o.k); if (o.m !== undefined) { m = o.m; enter(o.mode || 'walk'); } if (o.night !== undefined) { setNight(o.night); night = nightTo; } Object.assign(to, o.cam || {}); zoom = o.zoom || 1; for (const f of ORDER) lift[f].now = lift[f].to; Object.assign(now, to); now.d = to.d * zoom; step(0); gl.shadowMap.needsUpdate = true; gl.render(scene, cam); label(); };
requestAnimationFrame(frame);
}
