// Check the finished film against the brief.   node scripts/verify.mjs
//   container / stream facts (ffprobe), the silence before 2027, the impact at 62 s, the still ending,
//   and one review image per scene → review/sceneNN.png + review/contact-sheet.png (needs python3 + Pillow for the sheet)
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";

const FILE = "output/2027_REDESIGN_Brand_Film_v1.0.mp4", FPS = 60, TOTAL = 3900;
const SCENES = [[0, 300], [300, 600], [600, 900], [900, 1200], [1200, 1500], [1500, 1860], [1860, 2220], [2220, 2520], [2520, 2820], [2820, 3120], [3120, 3480], [3480, 3900]];
// the frame of each scene that shows what it is about
const SHOW = [250, 520, 760, 1085, 1440, 1740, 2110, 2330, 2742, 3060, 3360, 3800];
const sh = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
const probe = (args) => execFileSync("ffprobe", ["-v", "error", ...args, FILE], { encoding: "utf8" }).trim();
const results = [];
const check = (name, ok, got) => { results.push(ok); console.log(`${ok ? "✔" : "✘"} ${name}: ${got}`); };
if (!existsSync(FILE)) { console.error(`missing ${FILE} — run: npm run render`); process.exit(1); }

const v = JSON.parse(probe(["-select_streams", "v:0", "-count_frames", "-show_entries", "stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames", "-of", "json"])).streams[0];
const a = JSON.parse(probe(["-select_streams", "a:0", "-show_entries", "stream=codec_name,sample_rate,channels", "-of", "json"])).streams[0];
const dur = Number(probe(["-show_entries", "format=duration", "-of", "csv=p=0"]));
check("video", v.codec_name === "h264" && v.pix_fmt === "yuv420p", `${v.codec_name} ${v.pix_fmt}`);
check("size", v.width === 1920 && v.height === 1080, `${v.width}×${v.height}`);
check("frame rate", v.r_frame_rate === "60/1", v.r_frame_rate);
check("frames", Number(v.nb_read_frames) === TOTAL, v.nb_read_frames);
check("duration", Math.abs(dur - 65) < 0.06, `${dur.toFixed(3)} s`);
check("audio", a?.codec_name === "aac" && a.sample_rate === "48000" && a.channels === 2, a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch` : "none");

// sound: level of a stretch (RMS, dBFS)
const rms = (from, len) => { const out = sh("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(from), "-t", String(len), "-i", FILE, "-vn", "-af", "astats=measure_overall=RMS_level:measure_perchannel=none", "-f", "null", "-"]).stderr; const m = out.match(/RMS level dB:\s*(-?[\d.]+|-inf)/); return m ? (m[1] === "-inf" ? -120 : Number(m[1])) : NaN; };
const quiet = rms(31.22, 0.36), before = rms(28, 2), hit = rms(62.0, 0.4), pre = rms(61.0, 0.9), tail = rms(64.2, 0.6);
check("silence before 2027 (31.2–31.6 s)", quiet < -55, `${quiet.toFixed(1)} dBFS (the scene before: ${before.toFixed(1)})`);
check("impact on REDESIGN (62.0 s)", hit > pre + 3 && hit > -14, `${hit.toFixed(1)} dBFS, the second before ${pre.toFixed(1)}`);
check("the sound rings out, no hard cut", tail < hit - 12, `${tail.toFixed(1)} dBFS at 64.2 s`);
const loud = sh("ffmpeg", ["-hide_banner", "-nostats", "-i", FILE, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; const sum = loud.slice(loud.lastIndexOf("Summary:"));
const I = Number(sum.split("I:")[1].split("LUFS")[0]), peak = Number(sum.split("Peak:")[1].split("dBFS")[0]);
check("loudness", I > -19 && I < -13 && peak <= -1, `${I.toFixed(1)} LUFS, true peak ${peak.toFixed(1)} dBFS`);

// picture: grey frames, small, straight from the decoder
const W = 320, H = 180;
const grey = (from, n) => { const r = spawnSync("ffmpeg", ["-loglevel", "error", "-ss", (from / FPS).toFixed(4), "-i", FILE, "-frames:v", String(n), "-vf", `scale=${W}:${H}`, "-pix_fmt", "gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 28 }); return r.stdout; };
const diff = (buf, i, j) => { let s = 0; for (let k = 0; k < W * H; k++) s += Math.abs(buf[i * W * H + k] - buf[j * W * H + k]); return s / (W * H); };
const first = grey(0, 4), white = first.subarray(0, W * H).reduce((n, x) => n + x, 0) / (W * H);
check("opens on white", white > 250, `mean ${white.toFixed(1)} / 255`);
const end = grey(3722, 178);                                  // from just after the hit to the last frame
let worst = 0; for (let i = 20; i < 177; i++) worst = Math.max(worst, diff(end, i, i + 1));
const ink = (buf, i) => { let n = 0; for (let k = 0; k < W * H; k++) if (buf[i * W * H + k] < 128) n++; return n / (W * H); };
check("the last three seconds only hold the type", worst < 0.6, `largest change between two frames ${worst.toFixed(3)} / 255`);
check("the type stands to the last frame", ink(end, 177) > 0.03 && ink(end, 177) < 0.2, `${(ink(end, 177) * 100).toFixed(1)} % of the frame is ink`);
// nothing jumps: no change between two frames that is far above what happens around it (the hit at 62 s is meant)
const all = grey(0, TOTAL); const d = []; for (let i = 0; i + 1 < TOTAL; i++) d.push(diff(all, i, i + 1));
const pops = []; for (let i = 0; i < d.length; i++) { const w = d.slice(Math.max(0, i - 6), i + 7).sort((x, y) => x - y), med = w[w.length >> 1]; if (d[i] > 2.6 * med + 0.6 && !(i >= 3718 && i <= 3728)) pops.push(`${i + 1} (${d[i].toFixed(2)} vs ${med.toFixed(2)})`); }
check("no jump cuts inside the movement", pops.length <= 3, pops.length ? `larger steps at frame ${pops.join(", ")}` : "none");
let frozen = 0, run = 0; for (let i = 20; i < 3700; i++) { run = d[i] < 0.0015 ? run + 1 : 0; frozen = Math.max(frozen, run); }
check("the picture never stands still before the ending", frozen < 12, `longest still stretch ${frozen} frames`);

mkdirSync("review", { recursive: true });
SHOW.forEach((f, i) => sh("ffmpeg", ["-loglevel", "error", "-y", "-ss", (f / FPS).toFixed(4), "-i", FILE, "-frames:v", "1", "-vf", "scale=1280:720", `review/scene${String(i + 1).padStart(2, "0")}.png`]));
const py = `
from PIL import Image, ImageDraw
ims=[Image.open(f"review/scene{i:02d}.png").convert("RGB").resize((640,360)) for i in range(1,13)]
s=Image.new("RGB",(4*640+3*6,3*360+2*6),(210,210,210))
for i,im in enumerate(ims):
    ImageDraw.Draw(im).text((8,6),f"S{i+1:02d}",fill=(200,0,0)); s.paste(im,((i%4)*646,(i//4)*366))
s.save("review/contact-sheet.png")`;
const sheet = sh("python3", ["-c", py]);
console.log(sheet.status === 0 ? "review images → review/scene01…12.png, review/contact-sheet.png" : "review images → review/scene01…12.png (no contact sheet: python3 + Pillow not found)");
void SCENES;
const bad = results.filter((r) => !r).length;
console.log(bad ? `\n${bad} of ${results.length} checks failed` : `\nall ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
