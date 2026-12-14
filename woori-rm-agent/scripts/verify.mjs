// Check woori_rm_agent_final.mp4: 1920×1080, 30 fps, 6660 frames (= timeline.json), H.264 yuv420p + AAC, faststart,
// and save one frame from the middle of each of the 42 cuts to output/stills/ for a visual check.
import { execFileSync } from "node:child_process";
import { closeSync, mkdirSync, openSync, readFileSync, readSync } from "node:fs";

const OUT = "woori_rm_agent_final.mp4";
const cuts = JSON.parse(readFileSync("src/data/timeline.json", "utf8"));
const timing = { totalFrames: Math.max(...cuts.map((c) => c.start_frame + c.duration_frames)) };
const run = (args) => execFileSync("npx", args, { encoding: "utf8", shell: process.platform === "win32" });
const probe = JSON.parse(run(["remotion", "ffprobe", "-v", "error", "-count_frames", "-show_entries",
  "stream=codec_type,codec_name,profile,pix_fmt,width,height,r_frame_rate,nb_read_frames,sample_rate,channels:format=duration", "-of", "json", OUT]));
const v = probe.streams.find((s) => s.codec_type === "video");
const a = probe.streams.find((s) => s.codec_type === "audio");
/** MP4 faststart: the index (moov) is stored before the media data (mdat), so playback can start while loading */
function faststart() {
  const fd = openSync(OUT, "r");
  const head = Buffer.alloc(1 << 20);
  readSync(fd, head, 0, head.length, 0);
  closeSync(fd);
  const moov = head.indexOf("moov"), mdat = head.indexOf("mdat");
  return moov > 0 && (mdat < 0 || moov < mdat);
}
const checks = [
  ["resolution 1920×1080", v.width === 1920 && v.height === 1080, `${v.width}×${v.height}`],
  ["30 fps", v.r_frame_rate === "30/1", v.r_frame_rate],
  [`frames = ${timing.totalFrames}`, Number(v.nb_read_frames) === timing.totalFrames, v.nb_read_frames],
  ["video codec H.264", v.codec_name === "h264", `${v.codec_name} (${v.profile})`],
  ["pixel format yuv420p", v.pix_fmt === "yuv420p", v.pix_fmt],
  ["faststart (moov first)", faststart(), faststart() ? "moov before mdat" : "moov after mdat"],
  ["audio AAC", !!a && a.codec_name === "aac", a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels}ch` : "none"],
  ["duration", Math.abs(Number(probe.format.duration) - timing.totalFrames / 30) < 0.05, `${Number(probe.format.duration).toFixed(3)} s`],
];
let ok = true;
for (const [name, pass, got] of checks) {
  console.log(`${pass ? "✔" : "✘"} ${name.padEnd(22)} ${got}`);
  ok &&= pass;
}
mkdirSync("output/stills", { recursive: true });
for (const c of cuts) {
  const t = ((c.start_frame + Math.round(c.duration_frames * 0.6)) / 30).toFixed(3);
  run(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-ss", t, "-i", OUT, "-frames:v", "1", "-vf", "scale=960:540", `output/stills/cut_${String(c.cut).padStart(2, "0")}.png`]);
}
console.log(`stills → output/stills/cut_01.png … cut_${cuts.length}.png`);
