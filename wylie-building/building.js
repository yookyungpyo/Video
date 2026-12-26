// 와일리 빌딩 3D 페이지: 카메라, 버튼, 이름표. 건물 모양은 model.js에 있다.
{
const $ = id => document.getElementById(id);
const stage = $('stage'), view = $('view'), root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const INFO = {
  all: ['메이트리 빌딩', '드래그해서 돌리고, 버튼으로 층을 열어 보세요.'],
  R: ['옥상', '적갈색 데크와 초록 바닥, 흰 난간벽. 홈페이지의 옥상 행사 사진을 참고했습니다.'],
  6: ['6층', '테라스가 있는 층으로 추정했습니다. 내부 자료는 없습니다.'],
  5: ['5층 와일리', '업무 공간과 회의실, 노란 윙체어. 자리 배치는 추정입니다.'],
  4: ['4층 와일리', '업무 공간과 회의실. 자리 배치는 추정입니다.'],
  3: ['3층', '다른 입주사 층입니다. 내부 자료는 없습니다.'],
  2: ['2층', '다른 입주사 층입니다. 내부 자료는 없습니다.'],
  1: ['1층 라운지', '계단식 우드 좌석과 긴 테이블, 주황 소파. 홈페이지 사진을 참고했습니다.'],
  B1: ['지하 1층', '주차장으로 추정했습니다.'],
  B2: ['지하 2층', '주차장으로 추정했습니다.'],
};

THREE.ColorManagement.legacyMode = false;
let gl;
try { gl = new THREE.WebGLRenderer({ canvas: view, antialias: true, alpha: true }); }
catch (e) { $('wait').textContent = '이 브라우저에서는 3D 화면(WebGL)을 열 수 없습니다.'; throw e; }
const { scene, F, lift, ORDER, Y, X0, Z1, cars, earth, light, pit, shade } = createWylie(THREE, gl);
const cam = new THREE.PerspectiveCamera(30, 1, 1, 400);

// ---------------------------------------------------------------- 카메라
const HOME = { az: -.5, el: .3, d: 96, x: 0, y: 8.2, z: 4 };
const now = { ...HOME }, to = { ...HOME };
let night = 0, nightTo = 0, sel = 'all', zoom = 1, spin = !calm, dir = 1, fit = 1;
function select(k) {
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
$('lift').innerHTML = [['R', '옥상', 'wide'], ['6', '6'], ['5', '5', 'home'], ['4', '4', 'home'], ['3', '3'], ['2', '2'], ['1', '1'], ['B1', 'B1'], ['B2', 'B2'], ['all', '전체', 'wide']]
  .map(([k, t, c]) => `<button type="button" data-k="${k}" class="${c || ''}" aria-label="${k === 'all' ? '건물 전체' : INFO[k][0]}">${t}</button>`).join('');
$('lift').addEventListener('click', e => { const b = e.target.closest('button'); if (b) select(b.dataset.k); });

const setSpin = v => { spin = v; $('spin').textContent = v ? '회전 멈춤' : '자동 회전'; $('spin').setAttribute('aria-pressed', v); };
$('spin').onclick = () => setSpin(!spin);
const setNight = v => { nightTo = v ? 1 : 0; root.classList.toggle('night', v); $('time').textContent = v ? '낮으로' : '밤으로'; if (calm) night = nightTo; };
$('time').onclick = () => setNight(!nightTo);
const zoomBy = f => { zoom = Math.min(1.5, Math.max(.35, zoom * f)); };
$('zin').onclick = () => zoomBy(.82); $('zout').onclick = () => zoomBy(1.22);

const ptr = new Map(); let gap = 0;
const turn = (dx, dy) => { to.az -= dx; to.el = Math.min(1.45, Math.max(.06, to.el + dy)); };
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
const tags = [[$('t0'), F[5], new THREE.Vector3(X0 - .4, Y[5], Z1)], [$('t1'), F[1], new THREE.Vector3(-28.6, 4, 13.4)]], v3 = new THREE.Vector3();
function label() {
  const w = stage.clientWidth, h = stage.clientHeight;
  for (const [el, g, p] of tags) {
    v3.copy(p); v3.y += g.position.y; v3.project(cam);
    const x = (v3.x + 1) / 2 * w, y = (1 - v3.y) / 2 * h, front = Math.cos(now.az) > .1, left = el.id === 't0';
    const px = left ? x - el.offsetWidth - 10 : x - el.offsetWidth / 2, py = y - el.offsetHeight;
    el.style.transform = `translate(${Math.max(8, Math.min(w - el.offsetWidth - 8, px))}px,${py}px)`;
    el.style.opacity = sel === 'all' && front && py > 110 && py < h - (w <= 600 ? 330 : 40) && x > -10 && x < w ? 1 : 0;
  }
}

// ---------------------------------------------------------------- 재생
let last = 0, seen = true;
const watch = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); watch.observe(stage);
function step(dt) {
  const k = calm ? 1 : 1 - Math.exp(-dt * 4.2);
  if (spin && !ptr.size) { const c = sel === 'all' ? HOME.az : to.az; if (sel === 'all') { if (to.az > c + 1.15) dir = -1; if (to.az < c - .35) dir = 1; } to.az += dir * dt * .07; }
  for (const a in now) now[a] += ((a === 'd' ? to.d * zoom : to[a]) - now[a]) * k;
  let moving = false;
  for (const f of ORDER) { const l = lift[f], d = l.to - l.now; if (Math.abs(d) > .005) { l.now += d * k; moving = true; } else l.now = l.to; F[f].position.y = l.now; }
  if (moving) gl.shadowMap.needsUpdate = true;
  if (earth.visible && sel[0] !== 'B' && lift[1].now < .01) { pit(false); gl.shadowMap.needsUpdate = true; }
  if (Math.abs(nightTo - night) > .002) night += (nightTo - night) * k; else night = nightTo;
  light(night, { [sel]: .3 });
  if (!calm) for (const c of cars) { let x = c.g.position.x + c.v * dt; if (x > 36) x = -36; if (x < -36) x = 36; c.g.position.x = x; const e = Math.min(1, Math.max(.001, (33 - Math.abs(x)) / 4)); c.g.scale.setScalar(e); }
  const d = now.d * fit, r = d * Math.cos(now.el);
  cam.position.set(now.x + r * Math.sin(now.az), now.y + d * Math.sin(now.el), now.z + r * Math.cos(now.az)); cam.lookAt(now.x, now.y, now.z);
}
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000); last = t; if (!seen) return;
  step(dt); gl.render(scene, cam); label();
}
const theme = root.dataset.theme;
setNight(theme ? theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches); night = nightTo;
size(); setSpin(spin); select('all'); light(night, { [sel]: .3 }); $('wait').remove();
// 정지 화면 확인용: 원하는 상태를 바로 적용해 한 장 그린다
window.shot = o => { spin = false; seen = false; if (o.k) select(o.k); if (o.night !== undefined) { setNight(o.night); night = nightTo; } Object.assign(to, o.cam || {}); zoom = o.zoom || 1; for (const f of ORDER) lift[f].now = lift[f].to; Object.assign(now, to); now.d = to.d * zoom; step(0); gl.shadowMap.needsUpdate = true; gl.render(scene, cam); label(); };
requestAnimationFrame(frame);
}
