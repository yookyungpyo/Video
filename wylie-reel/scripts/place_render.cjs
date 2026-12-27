// 실제 동네 영상(RealPlace)을 그린다.
// 정지 화면: node scripts/place_render.cjs '{"place":"seongsu","time":"낮"}' --still 0,0.5,1 [--half] [--out 폴더]
// 영상:     node scripts/place_render.cjs 설정.json --out output/place/이름.mp4 [--half] [--workers 4]
//   멈췄다가 같은 명령을 다시 돌리면 남은 장면부터 이어서 그린다. (그린 장면은 <출력>.frames 에 모인다)
// 설정에 쓸 수 있는 값은 src/place/RealPlace.tsx 의 PlaceProps 에 있다. --half: 확인용 반 크기, --bundle 폴더: 이미 묶어 둔 것을 다시 쓴다
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { spawn, spawnSync } = require('child_process'), root = path.dirname(__dirname), need = (m) => require(path.join(root, 'node_modules', m)), { bundle } = need('@remotion/bundler'), { openBrowser, renderFrames, renderStill, selectComposition } = need('@remotion/renderer');
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, has = (k) => a.includes('--' + k), t0 = Date.now(), sec = () => Math.round((Date.now() - t0) / 1000) + '초', CHUNK = 15;
if (!a[0]) { console.error('사용법: node scripts/place_render.cjs <설정.json 또는 {"place":"이름"}> [--still 0,0.5,1] [--half] [--out 경로]'); process.exit(1); }
const given = JSON.parse(a[0].trim().startsWith('{') ? a[0] : fs.readFileSync(a[0], 'utf8')), props = has('half') ? { ...given, width: (given.width || 1920) / 2, height: (given.height || 1080) / 2 } : given;
const chrome = process.env.REMOTION_BROWSER_EXECUTABLE || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : null), dir = path.resolve(opt('bundle', path.join(root, 'output/place/bundle')));
const c = { chromiumOptions: { gl: process.env.PLACE_GL || (process.platform === 'linux' ? 'swangle' : 'angle') }, browserExecutable: chrome, logLevel: 'error', timeoutInMilliseconds: 240000 }, log = (x) => x.type === 'error' && console.log(x.text.slice(0, 400)), name = (d, f) => path.join(d, `f${String(f).padStart(5, '0')}.png`);
const open = async () => { const br = await openBrowser('chrome', c), o = { serveUrl: dir, inputProps: props, puppeteerInstance: br, ...c }; return { br, o, comp: await selectComposition({ id: 'RealPlace', ...o }) }; };
const pack = async () => { if (has('bundle')) return; await bundle({ entryPoint: path.join(root, 'src/index.ts'), outDir: dir, publicDir: path.join(root, 'public'), onProgress: () => {} }); console.log('준비', sec()); };
/** 일꾼 하나: 아무도 맡지 않은 묶음을 차례로 맡는다 */
const work = async (d) => {
  const { br, o, comp } = await open(), N = comp.durationInFrames; let count = 0;
  for (let p = 0; p * CHUNK < N; p++) {
    try { fs.mkdirSync(path.join(d, `lock${p}`)); } catch { continue; }
    const left = Array.from({ length: Math.min(CHUNK, N - p * CHUNK) }, (_, i) => p * CHUNK + i).filter((f) => !fs.existsSync(name(d, f))); if (!left.length) continue;
    const from = left[0], to = left[left.length - 1], tmp = path.join(d, `t${p}`), t = Date.now(); fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp);
    await renderFrames({ composition: comp, frameRange: [from, to], concurrency: 1, imageFormat: 'png', scale: 1, outputDir: tmp, onStart() {}, onFrameUpdate() {}, onBrowserLog: log, ...o });
    fs.readdirSync(tmp).filter((x) => x.endsWith('.png')).sort((x, y) => x.localeCompare(y, 'en', { numeric: true })).forEach((x, i) => fs.renameSync(path.join(tmp, x), name(d, from + i))); fs.rmSync(tmp, { recursive: true }); count += to - from + 1; console.log(`${from}~${to} (${((Date.now() - t) / 1000 / (to - from + 1)).toFixed(1)}초/장)`);
  }
  await br.close({ silent: true });
};
const film = async () => {
  const out = path.resolve(opt('out', path.join(root, `output/place/${props.place}.mp4`))), d = out + '.frames', look = (f) => (fs.statSync(f).isDirectory() ? fs.readdirSync(f).map((x) => look(path.join(f, x))).join('') : fs.readFileSync(f, 'utf8')), data = path.join(root, 'src/place/data');
  const stamp = crypto.createHash('md5').update(JSON.stringify(props)).update(fs.readdirSync(path.join(root, 'src/place')).filter((x) => x !== 'data').map((x) => look(path.join(root, 'src/place', x))).join('')).update(look(path.join(root, 'src/real'))).update([`${props.place}.json`, `${props.place}.look.json`].map((x) => (fs.existsSync(path.join(data, x)) ? look(path.join(data, x)) : '')).join('')).digest('hex');
  if (fs.existsSync(d) && (!fs.existsSync(`${d}/stamp`) || fs.readFileSync(`${d}/stamp`, 'utf8') !== stamp)) { console.log('설정이나 동네가 바뀌어 처음부터 그립니다'); fs.rmSync(d, { recursive: true }); }
  fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(`${d}/stamp`, stamp); for (const x of fs.readdirSync(d)) if (/^(lock|t)\d/.test(x)) fs.rmSync(path.join(d, x), { recursive: true });
  const { br, comp } = await open(); await br.close({ silent: true }); const N = comp.durationInFrames;
  const codes = await Promise.all(Array.from({ length: +opt('workers', 4) }, () => new Promise((ok) => spawn(process.execPath, [__filename, a[0], ...(has('half') ? ['--half'] : []), '--bundle', dir, '--worker', d], { stdio: 'inherit' }).on('exit', ok))));
  const miss = Array.from({ length: N }, (_, f) => f).filter((f) => !fs.existsSync(name(d, f))); if (miss.length || codes.some(Boolean)) throw new Error(`${miss.length}장이 빠졌습니다. 같은 명령을 다시 돌리면 이어서 그립니다.`);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(comp.fps), '-i', path.join(d, 'f%05d.png'), '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-crf', '15', '-preset', 'slow', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', out], { stdio: 'inherit' }); if (r.status) throw new Error('영상으로 묶지 못했습니다'); console.log(out, `${N}장`, sec());
};
(async () => {
  if (has('worker')) await work(opt('worker'));
  else if (has('still')) { await pack(); const { br, o, comp } = await open(), out = opt('out', path.join(root, 'output/place')); fs.mkdirSync(out, { recursive: true }); for (const u of opt('still').split(',')) { const f = Math.round(+u * (comp.durationInFrames - 1)), file = path.join(out, `${comp.props.place}-${comp.props.time}-${comp.props.view}-${String(f).padStart(4, '0')}.png`); await renderStill({ composition: comp, output: file, frame: f, onBrowserLog: log, ...o }); console.log(file, sec()); } await br.close({ silent: true }); }
  else { await pack(); await film(); }
  process.exit(0);
})().catch((e) => { console.error(String(e.message || e).slice(0, 900)); process.exit(1); });
