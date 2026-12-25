// Check the rendered films: size, 30 fps, 1200 frames, H.264 yuv420p + AAC 48 kHz, faststart — and save one frame from
// the middle of every scene to output/stills/.   node scripts/verify.mjs
import { execFileSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readSync } from "node:fs";

const FRAMES = 1200, FPS = 30;
const SCENES = [[0, 165], [165, 285], [285, 405], [405, 510], [510, 630], [630, 735], [735, 840], [840, 945], [945, 1065], [1065, 1200]];   // in frames of the finished film
const run = (args) => execFileSync("npx", args, { encoding: "utf8", shell: process.platform === "win32" });
function faststart(file) {
  const fd = openSync(file, "r"), head = Buffer.alloc(1 << 20);
  readSync(fd, head, 0, head.length, 0);
  closeSync(fd);
  const moov = head.indexOf("moov"), mdat = head.indexOf("mdat");
  return moov > 0 && (mdat < 0 || moov < mdat);
}
let ok = true;
for (const [file, w, h] of [["output/ai-competency-matrix-final.mp4", 1080, 1920], ["output/ai-competency-matrix-preview.mp4", 540, 960]]) {
  if (!existsSync(file)) { console.log(`– ${file} (not rendered)`); continue; }
  const probe = JSON.parse(run(["remotion", "ffprobe", "-v", "error", "-count_frames", "-show_entries", "stream=codec_type,codec_name,profile,pix_fmt,width,height,r_frame_rate,nb_read_frames,sample_rate,channels:format=duration", "-of", "json", file]));
  const v = probe.streams.find((s) => s.codec_type === "video"), a = probe.streams.find((s) => s.codec_type === "audio");
  const checks = [
    [`resolution ${w}×${h}`, v.width === w && v.height === h, `${v.width}×${v.height}`],
    ["30 fps", v.r_frame_rate === "30/1", v.r_frame_rate],
    [`frames = ${FRAMES}`, Number(v.nb_read_frames) === FRAMES, v.nb_read_frames],
    ["video codec H.264", v.codec_name === "h264", `${v.codec_name} (${v.profile})`],
    ["pixel format yuv420p", v.pix_fmt === "yuv420p", v.pix_fmt],
    ["faststart (moov first)", faststart(file), faststart(file) ? "moov before mdat" : "moov after mdat"],
    ["audio AAC 48 kHz", !!a && a.codec_name === "aac" && a.sample_rate === "48000", a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels}ch` : "none"],
    ["duration 40 s", Math.abs(Number(probe.format.duration) - FRAMES / FPS) < 0.08, `${Number(probe.format.duration).toFixed(3)} s`],
  ];
  console.log(file);
  for (const [name, pass, got] of checks) { console.log(`  ${pass ? "✔" : "✘"} ${name.padEnd(24)} ${got}`); ok &&= pass; }
}
if (existsSync("output/ai-competency-matrix-final.mp4")) {
  mkdirSync("output/stills", { recursive: true });
  SCENES.forEach(([a, b], i) => run(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-ss", ((a + b) / 2 / FPS).toFixed(3), "-i", "output/ai-competency-matrix-final.mp4", "-frames:v", "1", `output/stills/scene_${String(i + 1).padStart(2, "0")}.png`]));
  console.log("stills → output/stills/scene_01.png … scene_10.png");
}
process.exit(ok ? 0 : 1);
