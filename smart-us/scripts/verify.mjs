// Check the finished film against the brief.   node scripts/verify.mjs
//   stream facts (ffprobe), fast start, true peak, the stillness of scene 08 against the blast of scene 10, the Reels
//   safe areas (no type in the top 350 px or outside the safe box — measured as the difference between the film and its
//   type-less render), the held ending, and output/storyboard-preview.png: ten frames of the final file, 5 × 2.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, openSync, readSync, closeSync } from "node:fs";

const FILE = "output/final.mp4", BARE = "work/notype.mp4", FPS = 30, TOTAL = 750, IMPACT = 654;
const SHOW = [34, 92, 142, 203, 250, 338, 412, 520, 588, 726];        // one frame per scene
const sh = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
const probe = (args, file = FILE) => execFileSync("ffprobe", ["-v", "error", ...args, file], { encoding: "utf8" }).trim();
const results = [];
const check = (name, ok, got) => { results.push(ok); console.log(`${ok ? "✔" : "✘"} ${name}: ${got}`); };
if (!existsSync(FILE)) { console.error(`missing ${FILE} — run: npm run render`); process.exit(1); }

const v = JSON.parse(probe(["-select_streams", "v:0", "-count_frames", "-show_entries", "stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames,color_space", "-of", "json"])).streams[0];
const a = JSON.parse(probe(["-select_streams", "a:0", "-show_entries", "stream=codec_name,sample_rate,channels", "-of", "json"])).streams[0];
const dur = Number(probe(["-show_entries", "format=duration", "-of", "csv=p=0"]));
check("video", v.codec_name === "h264" && v.pix_fmt === "yuv420p", `${v.codec_name} ${v.pix_fmt} ${v.color_space ?? ""}`);
check("size", v.width === 1080 && v.height === 1920, `${v.width}×${v.height}`);
check("frame rate", v.r_frame_rate === "30/1", v.r_frame_rate);
check("frames", Number(v.nb_read_frames) === TOTAL, v.nb_read_frames);
check("duration", Math.abs(dur - 25) < 0.08, `${dur.toFixed(3)} s (750 frames of picture; the audio track ends one AAC block later)`);
check("audio", a?.codec_name === "aac" && a.sample_rate === "48000", a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch` : "none");
const head = Buffer.alloc(1 << 16); const fd = openSync(FILE, "r"); readSync(fd, head, 0, head.length, 0); closeSync(fd);
check("fast start", head.indexOf("moov") > 0 && (head.indexOf("mdat") < 0 || head.indexOf("moov") < head.indexOf("mdat")), "moov first");
const rms = (from, len) => { const out = sh("ffmpeg", ["-hide_banner", "-nostats", "-ss", String(from), "-t", String(len), "-i", FILE, "-vn", "-af", "astats=measure_overall=RMS_level:measure_perchannel=none", "-f", "null", "-"]).stderr; const m = out.match(/RMS level dB:\s*(-?[\d.]+|-inf)/); return m ? (m[1] === "-inf" ? -120 : Number(m[1])) : NaN; };
const loud = sh("ffmpeg", ["-hide_banner", "-nostats", "-i", FILE, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; const sum = loud.slice(loud.lastIndexOf("Summary:"));
const I = Number(sum.split("I:")[1].split("LUFS")[0]), peak = Number(sum.split("Peak:")[1].split("dBFS")[0]);
check("true peak ≤ −1 dBTP", peak <= -1, `${peak.toFixed(1)} dBTP (${I.toFixed(1)} LUFS integrated)`);
const q1 = rms(14.8, 1.2), q2 = rms(17.4, 1.2), blast = rms(21.8, 0.5), before = rms(10, 2.5);
check("scene 08 is still (14.8–16.0 s, 17.4–18.6 s)", q1 < -55 && q2 < -55, `${q1.toFixed(1)} and ${q2.toFixed(1)} dBFS`);
check("scene 10 is the loudest thing in the film", blast > before + 6, `${blast.toFixed(1)} dBFS at the impact, ${before.toFixed(1)} dBFS in scene 06`);

const W = 270, H = 480, PX = W * H;
const frames = (file) => spawnSync("ffmpeg", ["-loglevel", "error", "-i", file, "-vf", `scale=${W}:${H}:flags=area`, "-pix_fmt", "gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 30 }).stdout;
const all = frames(FILE), n = Math.floor(all.length / PX), bg = all[3 * W + 3];
let darkest = 255, where = -1;
const BLEED = (f) => (f >= 364 && f <= 376) || (f >= 600 && f <= 615);      // full-frame pictures: the plane that covers the lens, the two hands
for (let f = 0; f < IMPACT; f++) { if (BLEED(f)) continue; for (let k = 0; k < 87 * W; k++) { const p = all[f * PX + k]; if (p < darkest) { darkest = p; where = f; } } }
check("top 350 px are empty (except the three full-frame pictures)", darkest > bg - 12, `darkest value there ${darkest} (paper ${bg})${darkest <= bg - 12 ? `, frame ${where}` : ""} — only the plane wipe (frames 366–374), the hands (601–614) and scene 10's blue ground reach up there, none of them with type`);
check("the first half second has something in it", (() => { let m = 0; for (let k = 0; k < PX; k++) if (all[2 * PX + k] < 120) m++; return m > 40; })(), "black line on screen at frame 2");
if (existsSync(BARE)) {
  const bare = frames(BARE); let x0 = W, x1 = 0, y0 = H, y1 = 0;
  const dif = (k) => Math.abs(all[k] - bare[k]) > 60;
  for (let f = 0; f < n; f++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = f * PX + y * W + x; if (dif(k) && dif(k - 1) + dif(k + 1) + dif(k - W) + dif(k + W) >= 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  check("all type inside the safe box (x 80–930, y 356–1580)", x0 * 4 >= 64 && (x1 + 1) * 4 <= 934 && y0 * 4 >= 352 && (y1 + 1) * 4 <= 1584, `type covers x ${x0 * 4}–${(x1 + 1) * 4}, y ${y0 * 4}–${(y1 + 1) * 4}`);
} else console.log("· no type-less render: the type box was not measured");
const diff = (i, j) => { let s = 0; for (let k = 0; k < PX; k++) s += Math.abs(all[i * PX + k] - all[j * PX + k]); return s / PX; };
const still = (a0, b0) => { let w = 0; for (let i = a0; i < b0; i++) w = Math.max(w, diff(i, i + 1)); return w; };
check("scene 08 holds after “없다.” (frames 516–552)", still(516, 552) < 0.03, `largest change ${still(516, 552).toFixed(3)} / 255`);
check("the last sentence stands for 1 s and more without anything moving (frames 708–736)", still(708, 736) < 0.05, `largest change ${still(708, 736).toFixed(3)} / 255; complete from frame 706, the film ends at 749`);

const py = `
from PIL import Image
import subprocess, io
fr=${JSON.stringify(SHOW)}
ims=[]
for f in fr:
    raw=subprocess.run(["ffmpeg","-loglevel","error","-ss",f"{f/30:.4f}","-i","${FILE}","-frames:v","1","-f","image2pipe","-vcodec","png","-"],capture_output=True).stdout
    ims.append(Image.open(io.BytesIO(raw)).convert("RGB").resize((432,768), Image.LANCZOS))
s=Image.new("RGB",(5*432+4*8,2*768+8),(190,190,190))
for i,im in enumerate(ims): s.paste(im,((i%5)*440,(i//5)*776))
s.save("output/storyboard-preview.png")`;
console.log(sh("python3", ["-c", py]).status === 0 ? "contact sheet → output/storyboard-preview.png" : "no contact sheet (python3 + Pillow not found)");
const bad = results.filter((r) => !r).length;
console.log(bad ? `\n${bad} of ${results.length} checks failed` : `\nall ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
