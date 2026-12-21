// Check the rendered films: 1080×1920, 30 fps, frame count = timeline, H.264 yuv420p + AAC, faststart — and save one
// frame from the middle of every scene to output/stills/ for a look.   node scripts/verify.mjs
import { execFileSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readSync } from "node:fs";

const tl = JSON.parse(readFileSync("src/config/timeline.json", "utf8"));
const frames = Math.round(tl.scenes[tl.scenes.length - 1].to * tl.fps);
const run = (args) => execFileSync("npx", args, { encoding: "utf8", shell: process.platform === "win32" });
function faststart(file) {
  const fd = openSync(file, "r"), head = Buffer.alloc(1 << 20);
  readSync(fd, head, 0, head.length, 0);
  closeSync(fd);
  const moov = head.indexOf("moov"), mdat = head.indexOf("mdat");
  return moov > 0 && (mdat < 0 || moov < mdat);
}
let ok = true;
for (const [file, w, h] of [["output/quiet_quitting_final.mp4", 1080, 1920], ["output/quiet_quitting_no_bgm.mp4", 1080, 1920], ["output/quiet_quitting_preview.mp4", 540, 960]]) {
  if (!existsSync(file)) { console.log(`– ${file} (not rendered)`); continue; }
  const probe = JSON.parse(run(["remotion", "ffprobe", "-v", "error", "-count_frames", "-show_entries", "stream=codec_type,codec_name,profile,pix_fmt,width,height,r_frame_rate,nb_read_frames,sample_rate,channels:format=duration", "-of", "json", file]));
  const v = probe.streams.find((s) => s.codec_type === "video"), a = probe.streams.find((s) => s.codec_type === "audio");
  const checks = [
    [`resolution ${w}×${h}`, v.width === w && v.height === h, `${v.width}×${v.height}`],
    ["30 fps", v.r_frame_rate === "30/1", v.r_frame_rate],
    [`frames = ${frames}`, Number(v.nb_read_frames) === frames, v.nb_read_frames],
    ["video codec H.264", v.codec_name === "h264", `${v.codec_name} (${v.profile})`],
    ["pixel format yuv420p", v.pix_fmt === "yuv420p", v.pix_fmt],
    ["faststart (moov first)", faststart(file), faststart(file) ? "moov before mdat" : "moov after mdat"],
    ["audio AAC", !!a && a.codec_name === "aac", a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels}ch` : "none"],
    ["duration", Math.abs(Number(probe.format.duration) - frames / tl.fps) < 0.08, `${Number(probe.format.duration).toFixed(3)} s`],
  ];
  console.log(file);
  for (const [name, pass, got] of checks) { console.log(`  ${pass ? "✔" : "✘"} ${name.padEnd(24)} ${got}`); ok &&= pass; }
}
if (existsSync("output/quiet_quitting_final.mp4")) {
  mkdirSync("output/stills", { recursive: true });
  for (const s of tl.scenes) run(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-ss", ((s.from + s.to) / 2).toFixed(3), "-i", "output/quiet_quitting_final.mp4", "-frames:v", "1", `output/stills/scene_${String(s.n).padStart(2, "0")}.png`]);
  console.log(`stills → output/stills/scene_01.png … scene_${String(tl.scenes.length).padStart(2, "0")}.png`);
}
process.exit(ok ? 0 : 1);
