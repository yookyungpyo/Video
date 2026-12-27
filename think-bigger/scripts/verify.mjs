// Check the finished film against the brief.   node scripts/verify.mjs
//   stream facts (ffprobe), the Reels safe area (nothing at all in the top 350 px), the stop at 00:08.8, the hit on BIGGER,
//   the still ending, and review images → review/sceneNN.png + review/contact-sheet.png (the sheet needs python3 + Pillow)
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";

const FILE = "output/THINK_BIGGER_v1.0.mp4", FPS = 60, TOTAL = 1800;
// the frame of each scene that shows what it is about (scene 08 twice: 100× and 1,000×), and the end
const SHOW = [["01", 122], ["02", 262], ["03", 396], ["04", 508], ["05", 632], ["06", 826], ["07", 996], ["08a", 1140], ["08b", 1186], ["09", 1330], ["10", 1492], ["end", 1740]];
const sh = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
const probe = (args) => execFileSync("ffprobe", ["-v", "error", ...args, FILE], { encoding: "utf8" }).trim();
const results = [];
const check = (name, ok, got) => { results.push(ok); console.log(`${ok ? "✔" : "✘"} ${name}: ${got}`); };
if (!existsSync(FILE)) { console.error(`missing ${FILE} — run: npm run render`); process.exit(1); }

const v = JSON.parse(probe(["-select_streams", "v:0", "-count_frames", "-show_entries", "stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames", "-of", "json"])).streams[0];
const a = JSON.parse(probe(["-select_streams", "a:0", "-show_entries", "stream=codec_name,sample_rate,channels", "-of", "json"])).streams[0];
const dur = Number(probe(["-show_entries", "format=duration", "-of", "csv=p=0"]));
check("video", v.codec_name === "h264" && v.pix_fmt === "yuv420p", `${v.codec_name} ${v.pix_fmt}`);
check("size", v.width === 1080 && v.height === 1920, `${v.width}×${v.height}`);
check("frame rate", v.r_frame_rate === "60/1", v.r_frame_rate);
check("frames", Number(v.nb_read_frames) === TOTAL, v.nb_read_frames);
check("duration", Math.abs(dur - 30) < 0.06, `${dur.toFixed(3)} s`);
check("audio", a?.codec_name === "aac" && a.sample_rate === "48000" && a.channels === 2, a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch` : "none");

const rms = (from, len) => { const out = sh("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(from), "-t", String(len), "-i", FILE, "-vn", "-af", "astats=measure_overall=RMS_level:measure_perchannel=none", "-f", "null", "-"]).stderr; const m = out.match(/RMS level dB:\s*(-?[\d.]+|-inf)/); return m ? (m[1] === "-inf" ? -120 : Number(m[1])) : NaN; };
const quiet = rms(8.84, 0.09), before = rms(7, 1.7), hit = rms(26.667, 0.4), pre = rms(25.9, 0.7), tail = rms(29.3, 0.6);
check("the stop (00:08.84–00:08.93)", quiet < -55, `${quiet.toFixed(1)} dBFS (the scene before: ${before.toFixed(1)})`);
check("the hit on BIGGER (00:26.67)", hit > pre + 3 && hit > -14, `${hit.toFixed(1)} dBFS, just before ${pre.toFixed(1)}`);
check("it rings out", tail < hit - 12, `${tail.toFixed(1)} dBFS at 00:29.3`);
const loud = sh("ffmpeg", ["-hide_banner", "-nostats", "-i", FILE, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; const sum = loud.slice(loud.lastIndexOf("Summary:"));
const I = Number(sum.split("I:")[1].split("LUFS")[0]), peak = Number(sum.split("Peak:")[1].split("dBFS")[0]);
check("loudness", I > -19 && I < -13 && peak <= -1, `${I.toFixed(1)} LUFS, true peak ${peak.toFixed(1)} dBFS`);

// picture: grey frames, a quarter of the size, straight from the decoder
const W = 270, H = 480, PX = W * H;
const all = spawnSync("ffmpeg", ["-loglevel", "error", "-i", FILE, "-vf", `scale=${W}:${H}:flags=area`, "-pix_fmt", "gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 30 }).stdout;
const n = Math.floor(all.length / PX);
// Reels safe area: the top 350 px (87 rows here) must be background in every frame
let darkest = 255, where = -1;
for (let f = 0; f < n; f++) for (let k = 0; k < 87 * W; k++) { const p = all[f * PX + k]; if (p < darkest) { darkest = p; where = f; } }
check("top 350 px are empty in every frame", darkest > 244, `darkest value there ${darkest} / 255 (frame ${where})`);
// … and in the band where the captions stand (y 356 – 624; the picture begins at 641, its lines are 11 px wide), nothing is right of x = 936
let rightDark = 255, rightAt = -1;
for (let f = 0; f < n; f++) for (let y = 89; y < 156; y++) for (let x = 234; x < W; x++) { const p = all[f * PX + y * W + x]; if (p < rightDark) { rightDark = p; rightAt = f; } }
check("no type in the right 150 px of the caption band", rightDark > 200, `darkest value there ${rightDark} / 255 (frame ${rightAt})`);
const diff = (i, j) => { let s = 0; for (let k = 0; k < PX; k++) s += Math.abs(all[i * PX + k] - all[j * PX + k]); return s / PX; };
const white = all.subarray(0, PX).reduce((m, x) => m + x, 0) / PX;
check("opens on white", white > 250, `mean ${white.toFixed(1)} / 255`);
let worst = 0; for (let i = 1680; i < n - 1; i++) worst = Math.max(worst, diff(i, i + 1));
check("the last two seconds stand still", worst < 0.05, `largest change between two frames ${worst.toFixed(3)} / 255`);
const ink = (i) => { let m = 0; for (let k = 0; k < PX; k++) if (all[i * PX + k] < 128) m++; return m / PX; };
check("THINK BIGGER stands to the last frame", ink(n - 1) > 0.02 && ink(n - 1) < 0.2, `${(ink(n - 1) * 100).toFixed(1)} % of the frame is ink`);
let frozen = 0, run = 0; for (let i = 6; i < 1630; i++) { run = diff(i, i + 1) < 0.002 ? run + 1 : 0; frozen = Math.max(frozen, run); }
check("no dead stretch before the ending", frozen < 14, `longest still stretch ${frozen} frames`);

mkdirSync("review", { recursive: true });
for (const [name, f] of SHOW) sh("ffmpeg", ["-loglevel", "error", "-y", "-ss", (f / FPS).toFixed(4), "-i", FILE, "-frames:v", "1", "-vf", "scale=540:960", `review/scene${name}.png`]);
const py = `
from PIL import Image, ImageDraw
names=${JSON.stringify(SHOW.map((s) => s[0]))}
ims=[Image.open(f"review/scene{n}.png").convert("RGB").resize((360,640)) for n in names]
s=Image.new("RGB",(6*360+5*6,2*640+6),(210,210,210))
for i,im in enumerate(ims):
    ImageDraw.Draw(im).text((8,6),"S"+names[i],fill=(200,0,0)); s.paste(im,((i%6)*366,(i//6)*646))
s.save("review/contact-sheet.png")`;
const sheet = sh("python3", ["-c", py]);
console.log(sheet.status === 0 ? "review images → review/scene*.png, review/contact-sheet.png" : "review images → review/scene*.png (no contact sheet: python3 + Pillow not found)");
const bad = results.filter((r) => !r).length;
console.log(bad ? `\n${bad} of ${results.length} checks failed` : `\nall ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
