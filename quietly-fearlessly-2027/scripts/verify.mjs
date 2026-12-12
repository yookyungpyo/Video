// Check the film: 60 fps, 1320 frames (22 s), H.264 yuv420p + AAC, faststart —
// 1080×1920 for 2027_Quietly_Fearlessly_Final.mp4, 1920×1080 with --wide (2027_Quietly_Fearlessly_Final_16x9.mp4).
import { execFileSync } from "node:child_process";
import { closeSync, openSync, readSync } from "node:fs";

const wide = process.argv.includes("--wide");
const OUT = wide ? "2027_Quietly_Fearlessly_Final_16x9.mp4" : "2027_Quietly_Fearlessly_Final.mp4", FRAMES = 1320, FPS = 60;
const [WW, HH] = wide ? [1920, 1080] : [1080, 1920];
const run = (args) => execFileSync("npx", args, { encoding: "utf8", shell: process.platform === "win32" });
const probe = JSON.parse(run(["remotion", "ffprobe", "-v", "error", "-count_frames", "-show_entries",
  "stream=codec_type,codec_name,profile,pix_fmt,width,height,r_frame_rate,nb_read_frames,sample_rate,channels:format=duration", "-of", "json", OUT]));
const v = probe.streams.find((s) => s.codec_type === "video");
const a = probe.streams.find((s) => s.codec_type === "audio");
/** MP4 faststart: the index (moov) is stored before the media data (mdat) */
function faststart() {
  const fd = openSync(OUT, "r");
  const head = Buffer.alloc(1 << 20);
  readSync(fd, head, 0, head.length, 0);
  closeSync(fd);
  const moov = head.indexOf("moov"), mdat = head.indexOf("mdat");
  return moov > 0 && (mdat < 0 || moov < mdat);
}
const checks = [
  [`resolution ${WW}×${HH}`, v.width === WW && v.height === HH, `${v.width}×${v.height}`],
  ["60 fps", v.r_frame_rate === `${FPS}/1`, v.r_frame_rate],
  [`frames = ${FRAMES}`, Number(v.nb_read_frames) === FRAMES, v.nb_read_frames],
  ["video codec H.264", v.codec_name === "h264", `${v.codec_name} (${v.profile})`],
  ["pixel format yuv420p", v.pix_fmt === "yuv420p", v.pix_fmt],
  ["faststart (moov first)", faststart(), faststart() ? "moov before mdat" : "moov after mdat"],
  ["audio AAC", !!a && a.codec_name === "aac", a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels}ch` : "none"],
  ["duration 22 s", Math.abs(Number(probe.format.duration) - FRAMES / FPS) < 0.05, `${Number(probe.format.duration).toFixed(3)} s`],
];
let ok = true;
for (const [name, pass, got] of checks) { console.log(`${pass ? "✔" : "✘"} ${name.padEnd(22)} ${got}`); ok &&= pass; }
process.exit(ok ? 0 : 1);
