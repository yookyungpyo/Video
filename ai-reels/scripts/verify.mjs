// Check the finished film against the brief.   node scripts/verify.mjs
//   stream facts, fast start, loudness and true peak, the silences, the Reels safe areas (the top 350 px empty in every
//   frame; all type inside the safe box — measured as the difference between the film and its caption-free version),
//   and the review sheets: review/contact-sheet.png (ten frames, 5 × 2) and review/compare.png (storyboard above, film below).
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, openSync, readSync, closeSync } from "node:fs";

const FILE = "out/AI_Reels_Final.mp4", CLEAN = "out/AI_Reels_Clean.mp4", FPS = 30, TOTAL = 990;
const SHOW = [44, 105, 160, 290, 396, 530, 610, 655, 798, 960];     // one frame per scene
const sh = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
const probe = (args, file = FILE) => execFileSync("ffprobe", ["-v", "error", ...args, file], { encoding: "utf8" }).trim();
const results = [];
const check = (name, ok, got) => { results.push(ok); console.log(`${ok ? "✔" : "✘"} ${name}: ${got}`); };
if (!existsSync(FILE)) { console.error(`missing ${FILE} — run: npm run render`); process.exit(1); }

const v = JSON.parse(probe(["-select_streams", "v:0", "-count_frames", "-show_entries", "stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames,color_space,color_transfer,color_primaries", "-of", "json"])).streams[0];
const a = JSON.parse(probe(["-select_streams", "a:0", "-show_entries", "stream=codec_name,sample_rate,channels", "-of", "json"])).streams[0];
const dur = Number(probe(["-show_entries", "format=duration", "-of", "csv=p=0"]));
check("video", v.codec_name === "h264" && v.pix_fmt === "yuv420p", `${v.codec_name} ${v.pix_fmt}`);
check("colour", v.color_space === "bt709" && v.color_primaries === "bt709" && v.color_transfer === "bt709", `${v.color_space} / ${v.color_primaries} / ${v.color_transfer}`);
check("size", v.width === 1080 && v.height === 1920, `${v.width}×${v.height}`);
check("frame rate", v.r_frame_rate === "30/1", v.r_frame_rate);
check("frames", Number(v.nb_read_frames) === TOTAL, v.nb_read_frames);
check("duration", Math.abs(dur - 33) < 0.08, `${dur.toFixed(3)} s`);
check("audio", a?.codec_name === "aac" && a.sample_rate === "48000", a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch` : "none");
// fast start: the index (moov) comes before the media (mdat)
const head = Buffer.alloc(1 << 16); const fd = openSync(FILE, "r"); readSync(fd, head, 0, head.length, 0); closeSync(fd);
check("fast start", head.indexOf("moov") > 0 && (head.indexOf("mdat") < 0 || head.indexOf("moov") < head.indexOf("mdat")), head.indexOf("moov") > 0 ? "moov first" : "moov not at the start");

const rms = (from, len) => { const out = sh("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(from), "-t", String(len), "-i", FILE, "-vn", "-af", "astats=measure_overall=RMS_level:measure_perchannel=none", "-f", "null", "-"]).stderr; const m = out.match(/RMS level dB:\s*(-?[\d.]+|-inf)/); return m ? (m[1] === "-inf" ? -120 : Number(m[1])) : NaN; };
const loud = sh("ffmpeg", ["-hide_banner", "-nostats", "-i", FILE, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; const sum = loud.slice(loud.lastIndexOf("Summary:"));
const I = Number(sum.split("I:")[1].split("LUFS")[0]), peak = Number(sum.split("Peak:")[1].split("dBFS")[0]);
check("true peak ≤ −1 dBTP", peak <= -1, `${peak.toFixed(1)} dBTP (${I.toFixed(1)} LUFS integrated)`);
for (const [name, from, len] of [["scene 02 begins in silence", 2.43, 0.1], ["after the question", 17.8, 0.9], ["before “응.”", 18.62, 0.18], ["the realisation", 22.15, 0.38], ["the last half second of scene 09", 26.7, 0.45], ["under the final question", 31.1, 1.85]]) {
  const r = rms(from, len); check(`silence — ${name}`, r < -55, `${r.toFixed(1)} dBFS`);
}

// picture: grey frames at a quarter of the size
const W = 270, H = 480, PX = W * H;
const frames = (file) => spawnSync("ffmpeg", ["-loglevel", "error", "-i", file, "-vf", `scale=${W}:${H}:flags=area`, "-pix_fmt", "gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 30 }).stdout;
const all = frames(FILE), n = Math.floor(all.length / PX);
let darkest = 255, where = -1;
for (let f = 0; f < n; f++) for (let k = 0; k < 87 * W; k++) { const p = all[f * PX + k]; if (p < darkest) { darkest = p; where = f; } }
check("top 350 px are empty in every frame", darkest > 244, `darkest value there ${darkest} / 255${where >= 0 && darkest <= 244 ? ` (frame ${where})` : ""}`);
check("the first frame is not empty", (() => { let m = 0; for (let k = 0; k < PX; k++) if (all[k] < 200) m++; return m / PX > 0.04; })(), "the star and the planner are there at frame 0");
if (existsSync(CLEAN)) {
  const bare = frames(CLEAN); let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let f = 0; f < n; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const k = f * PX + y * W + x; if (Math.abs(all[k] - bare[k]) > 48) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  check("all type inside the safe box (x 80–930, y 356–1520)", x0 * 4 >= 68 && (x1 + 1) * 4 <= 940 && y0 * 4 >= 352 && (y1 + 1) * 4 <= 1524, `type covers x ${x0 * 4}–${(x1 + 1) * 4}, y ${y0 * 4}–${(y1 + 1) * 4}`);
} else console.log("· no clean version: the type box was not measured");
const diff = (i, j) => { let s = 0; for (let k = 0; k < PX; k++) s += Math.abs(all[i * PX + k] - all[j * PX + k]); return s / PX; };
const still = (a0, b0) => { let w = 0; for (let i = a0; i < b0; i++) w = Math.max(w, diff(i, i + 1)); return w; };
check("scene 03 stops dead (frames 187–193)", still(187, 193) < 0.02, `largest change ${still(187, 193).toFixed(3)} / 255`);
check("scene 06 holds its last 0.3 s (frames 549–557)", still(549, 557) < 0.02, `largest change ${still(549, 557).toFixed(3)} / 255`);
check("scene 07 begins still (frames 558–563)", still(558, 563) < 0.02, `largest change ${still(558, 563).toFixed(3)} / 255`);

mkdirSync("review", { recursive: true });
SHOW.forEach((f, i) => sh("ffmpeg", ["-loglevel", "error", "-y", "-ss", (f / FPS).toFixed(4), "-i", FILE, "-frames:v", "1", "-vf", "scale=540:960", `review/scene${String(i + 1).padStart(2, "0")}.png`]));
const py = `
from PIL import Image
ims=[Image.open(f"review/scene{i:02d}.png").convert("RGB").resize((360,640)) for i in range(1,11)]
s=Image.new("RGB",(5*360+4*6,2*640+6),(190,190,190))
for i,im in enumerate(ims): s.paste(im,((i%5)*366,(i//5)*646))
s.save("review/contact-sheet.png")
b=Image.open("public/assets/storyboard.png").convert("RGB"); b=b.resize((s.width, round(b.height*s.width/b.width)))
c=Image.new("RGB",(s.width, b.height+s.height+12),(190,190,190)); c.paste(b,(0,0)); c.paste(s,(0,b.height+12)); c.save("review/compare.png")`;
const sheet = sh("python3", ["-c", py]);
console.log(sheet.status === 0 ? "review → review/scene01…10.png, contact-sheet.png, compare.png" : "review → review/scene01…10.png (no sheets: python3 + Pillow not found)");
const bad = results.filter((r) => !r).length;
console.log(bad ? `\n${bad} of ${results.length} checks failed` : `\nall ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
