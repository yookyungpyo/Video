/** Offline render: Playwright drives the page one frame at a time; nothing is recorded in real time.
 *    tsx scripts/render.ts                   the film: 960 frames at 1080 × 1920 → output/leadership.mp4 (+ the text-less twin)
 *    tsx scripts/render.ts --preview         every 12th frame at a quarter of the resolution → work/preview.png
 *    tsx scripts/render.ts --parts 2,5       render only those 96-frame parts again, keep the rest, and rebuild the file
 *    tsx scripts/render.ts --probe 40,300    print where the heads and the caption are in those frames
 *    tsx scripts/render.ts --frames 0,45,90  those frames → work/frames.png (a contact sheet)   [--q 0.5] [--full to keep full-size PNGs in work/stills]
 *  The picture is rendered in parts, each in a fresh browser (software WebGL holds on to memory), by two workers. */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";

const arg = (k: string) => { const i = process.argv.indexOf(k); return i < 0 ? undefined : process.argv[i + 1] ?? ""; }, has = (k: string) => process.argv.includes(k);
const PORT = 5188, URL = `http://127.0.0.1:${PORT}/`, TOTAL = 960, FPS = 30, PART = 96, WORKERS = Number(arg("--workers") ?? 2);
const GL = ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--disable-gpu-vsync", "--disable-frame-rate-limit"];
let vite: ChildProcess | undefined;
const serve = async () => { vite = spawn("npx", ["vite", "--port", String(PORT), "--strictPort"], { stdio: "ignore" }); for (let i = 0; i < 60; i++) { try { if ((await fetch(URL)).ok) return; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 250)); } throw new Error("vite did not start"); };
const open = async (query: string): Promise<[Browser, Page]> => { const b = await chromium.launch({ args: GL }), p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 }); p.on("pageerror", (e: unknown) => console.error("[page error]", String(e).slice(0, 500))); p.on("console", (m: any) => { if (m.type() === "error") console.error("[page]", m.text().slice(0, 300)); }); await p.goto(`${URL}?render&${query}`); await p.waitForFunction("window.__ready === true", null, { timeout: 120000 }); return [b, p]; };
const shot = async (p: Page, f: number) => { await p.evaluate((i: number) => window.renderFrame(i), f); return p.screenshot({ type: "png", clip: { x: 0, y: 0, width: 1080, height: 1920 } }); };
declare global { interface Window { renderFrame: (i: number) => number; probe: (i: number) => Record<string, unknown> } }

const sheet = async (frames: number[], q: number, out: string, cols: number, text = true) => {
  mkdirSync("work/stills", { recursive: true }); const [b, p] = await open(`q=${q}${text ? "" : "&text=0"}`), files: string[] = [];
  for (const f of frames) { const file = `work/stills/f${String(f).padStart(4, "0")}.png`; writeFileSync(file, await shot(p, f)); files.push(file); }
  await b.close(); const w = Math.round(1080 * Math.min(1, Math.max(q, 0.2))), rows = Math.ceil(frames.length / cols);
  const inputs = files.flatMap((f) => ["-i", f]), label = frames.map((f, i) => `[${i}:v]scale=${w}:-1,drawtext=text='${f}':x=6:y=6:fontsize=${Math.max(12, Math.round(w / 14))}:fontcolor=white:box=1:boxcolor=red@0.8[v${i}]`).join(";");
  spawnSync("ffmpeg", ["-loglevel", "error", "-y", ...inputs, "-filter_complex", `${label};${frames.map((_, i) => `[v${i}]`).join("")}xstack=inputs=${frames.length}:layout=${frames.map((_, i) => `${(i % cols) * (w + 4)}_${Math.floor(i / cols) * (Math.round(w * 16 / 9) + 4)}`).join("|")}:fill=0x202020[o]`, "-map", "[o]", "-frames:v", "1", out], { stdio: "inherit" });
  if (!has("--full")) files.forEach((f) => rmSync(f)); console.log(`${out}  (${frames.length} frames, ${cols} × ${rows})`);
};

const film = async (out: string, text: boolean) => {
  mkdirSync("work/parts", { recursive: true }); const parts: [number, number][] = []; for (let a = 0; a < TOTAL; a += PART) parts.push([a, Math.min(TOTAL, a + PART)]);
  // --parts 2,5 renders only those parts again (0-based) and keeps the others that are already on disk
  const only = arg("--parts")?.split(",").map(Number), todo = parts.filter((p, i) => !only || only.includes(i) || !existsSync(`work/parts/${text ? "t" : "n"}${String(p[0]).padStart(4, "0")}.mp4`)); let done = (parts.length - todo.length) * PART; const t0 = Date.now();
  const worker = async () => { for (;;) { const job = todo.shift(); if (!job) return; const [a, z] = job, file = `work/parts/${text ? "t" : "n"}${String(a).padStart(4, "0")}.mp4`;
    for (let attempt = 0; ; attempt++) { try {
      const [b, p] = await open(text ? "q=1" : "q=1&text=0"), ff = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-", "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-r", String(FPS), file], { stdio: ["pipe", "inherit", "inherit"] });
      for (let f = a; f < z; f++) { const png = await shot(p, f); if (!ff.stdin.write(png)) await new Promise((r) => ff.stdin.once("drain", r)); done++; if (done % 24 === 0) console.log(`  ${text ? "film" : "no-text"}  ${done}/${TOTAL}  ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
      ff.stdin.end(); await new Promise((r) => ff.on("close", r)); await b.close(); break;
    } catch (e) { done -= 0; console.error(`  part ${a} failed (${String(e).slice(0, 120)}), again`); if (attempt > 2) throw e; } } } };
  await Promise.all(Array.from({ length: WORKERS }, worker));
  writeFileSync("work/parts/list.txt", parts.map(([a]) => `file '${text ? "t" : "n"}${String(a).padStart(4, "0")}.mp4'`).join("\n") + "\n");
  const audio = existsSync("work/sound.wav") ? ["-i", "work/sound.wav", "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-ac", "2"] : ["-map", "0:v"];
  spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", "work/parts/list.txt", ...audio, "-c:v", "copy", "-t", "32", "-movflags", "+faststart", out], { stdio: "inherit" }); console.log(out);
};

(async () => {
  mkdirSync("output", { recursive: true }); mkdirSync("work", { recursive: true }); await serve();
  try {
    if (arg("--probe") !== undefined) { const [b, p] = await open("q=0.1"); for (const f of arg("--probe")!.split(",").map(Number)) console.log(JSON.stringify(await p.evaluate((i: number) => window.probe(i), f))); await b.close(); }
    else if (has("--stills")) {   // one full-size still per scene, the poster, and the eight of them on one sheet
      const picks = [54, 166, 300, 436, 566, 636, 770, 936], [b, p] = await open("q=1"); mkdirSync("output/stills", { recursive: true });
      for (const [i, f] of picks.entries()) { await p.evaluate((n: number) => window.renderFrame(n), f); writeFileSync(`output/stills/scene0${i + 1}_f${String(f).padStart(4, "0")}.jpg`, await p.screenshot({ type: "jpeg", quality: 95, clip: { x: 0, y: 0, width: 1080, height: 1920 } })); }
      writeFileSync("output/poster.png", await shot(p, picks[0])); await b.close();
      spawnSync("ffmpeg", ["-loglevel", "error", "-y", ...picks.flatMap((f, i) => ["-i", `output/stills/scene0${i + 1}_f${String(f).padStart(4, "0")}.jpg`]), "-filter_complex", `${picks.map((_, i) => `[${i}:v]scale=540:960[v${i}]`).join(";")};${picks.map((_, i) => `[v${i}]`).join("")}xstack=inputs=8:layout=${picks.map((_, i) => `${(i % 4) * 548}_${Math.floor(i / 4) * 968}`).join("|")}:fill=0x050506[o]`, "-map", "[o]", "-frames:v", "1", "output/storyboard-preview.png"], { stdio: "inherit" });
      console.log("output/stills/*.jpg, output/poster.png, output/storyboard-preview.png");
    }
    else if (arg("--frames") !== undefined) await sheet(arg("--frames")!.split(",").map(Number), Number(arg("--q") ?? 0.34), arg("--out") ?? "work/frames.png", Number(arg("--cols") ?? 8), !has("--notext"));
    else if (has("--preview")) await sheet(Array.from({ length: 80 }, (_, i) => i * 12 + 4), 0.25, "work/preview.png", 16);
    else { await film("output/leadership.mp4", true); if (has("--notext")) await film("output/leadership_notext.mp4", false); }
  } finally { vite?.kill(); }
})().catch((e) => { console.error(e); vite?.kill(); process.exit(1); });
