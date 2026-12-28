// 실제 거리를 눈으로 확인한다. 카카오맵 로드뷰를 길을 따라 열어 화면을 찍는다.
// node scripts/roadview.cjs <이름> [장수=6] [방향: 앞 | 옆 | 0~359]
// 보기만 하고 베끼지 않는다: 사진과 로고 파일은 영상에 넣지 않고, 벽 색, 층수, 가게 모양만 참고해 src/place/data/<이름>.look.json 에 적는다.
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(path.join(execSync('npm root -g').toString().trim(), 'playwright'))); }
const [, , name, count = '6', turn = '앞'] = process.argv, root = path.dirname(__dirname);
if (!name) { console.error('사용법: node scripts/roadview.cjs <이름> [장수] [앞|옆|각도]'); process.exit(1); }
const D = JSON.parse(fs.readFileSync(`${root}/src/place/data/${name}.json`, 'utf8')), { lat, lon, ue, un } = D.origin, KY = 110950, KX = 111320 * Math.cos((lat * Math.PI) / 180);
const world = ([x, z]) => { const e = x * ue + z * un, n = x * un - z * ue; return [lat + n / KY, lon + e / KX]; };
const seg = D.route.slice(1).map((p, i) => [D.route[i], p, Math.hypot(p[0] - D.route[i][0], p[1] - D.route[i][1])]), len = seg.reduce((s, x) => s + x[2], 0);
const at = (s) => { for (const [a, b, l] of seg) { if (s <= l) { const t = s / l, dx = b[0] - a[0], dz = b[1] - a[1]; return { p: [a[0] + dx * t, a[1] + dz * t], head: (Math.atan2(dx * ue + dz * un, dx * un - dz * ue) * 180) / Math.PI }; } s -= l; } const [a, b] = seg[seg.length - 1]; return { p: b, head: (Math.atan2((b[0] - a[0]) * ue + (b[1] - a[1]) * un, (b[0] - a[0]) * un - (b[1] - a[1]) * ue) * 180) / Math.PI }; };
const out = `${root}/output/place/${name}-view`; fs.mkdirSync(out, { recursive: true });
(async () => {
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), shots = [];
  for (let i = 0; i < +count; i++) { const { p, head } = at(((i + 0.5) * len) / +count); for (const d of turn === '앞' ? [head] : turn === '옆' ? [head - 90, head + 90] : [+turn]) shots.push({ i, p, d: Math.round((d + 720) % 360) }); }
  const one = async ({ i, p, d }) => {
    const [la, lo] = world(p), pg = await br.newPage({ viewport: { width: 1500, height: 844 } }), file = `${out}/${String(i + 1).padStart(2, '0')}-${d}.jpg`;
    try {
      await pg.goto(`https://map.kakao.com/link/roadview/${la.toFixed(6)},${lo.toFixed(6)}`, { waitUntil: 'domcontentloaded', timeout: 30000 }); const q = new URL(pg.url()).searchParams, id = q.get('panoid');
      if (!id) throw new Error('이 자리에는 로드뷰가 없습니다');
      await pg.goto(`https://map.kakao.com/?panoid=${id}&pan=${d}&tilt=0&zoom=0&map_type=TYPE_MAP&map_attribute=ROADVIEW&urlX=${q.get('urlX')}&urlY=${q.get('urlY')}`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      await pg.waitForTimeout(7500); await pg.screenshot({ path: file, type: 'jpeg', quality: 85 }); console.log(file, `${la.toFixed(5)},${lo.toFixed(5)} ${d}°`);
    } catch (e) { console.log(`${i + 1}번 자리(${la.toFixed(5)},${lo.toFixed(5)}): ${e.message.split('\n')[0]}`); } finally { await pg.close(); }
  };
  for (let i = 0; i < shots.length; i += 3) await Promise.all(shots.slice(i, i + 3).map(one)); await br.close();
})();
