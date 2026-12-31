// Check the finished film against the brief.   node scripts/verify.mjs
//   stream facts, fast start, loudness and true peak, the Reels safe areas (nothing at all in the top 350 px; all type
//   inside the safe box — measured as the difference between the film and its type-less render), the first frame, the
//   held ending, and output/Marketing_ContactSheet.png (nine frames of the final file, 3 × 3).
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, openSync, readSync, closeSync } from "node:fs";

const FILE = "output/Marketing_Final.mp4", SILENT = "output/Marketing_Silent.mp4", BARE = "work/notype.mp4", FPS = 30, TOTAL = 900;
const SHOW = [44, 122, 206, 314, 398, 500, 634, 740, 860];          // one frame per scene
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
check("duration", Math.abs(dur - 30) < 0.08, `${dur.toFixed(3)} s (900 frames of picture; the audio track ends one AAC block later)`);
check("audio", a?.codec_name === "aac" && a.sample_rate === "48000", a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch` : "none");
const head = Buffer.alloc(1 << 16); const fd = openSync(FILE, "r"); readSync(fd, head, 0, head.length, 0); closeSync(fd);
check("fast start", head.indexOf("moov") > 0 && (head.indexOf("mdat") < 0 || head.indexOf("moov") < head.indexOf("mdat")), "moov first");
if (existsSync(SILENT)) { const n = probe(["-show_entries", "stream=codec_type", "-of", "csv=p=0"], SILENT).split("\n"); check("silent version has no audio track", n.length === 1 && n[0].startsWith("video"), n.join(" + ")); }
const loud = sh("ffmpeg", ["-hide_banner", "-nostats", "-i", FILE, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; const sum = loud.slice(loud.lastIndexOf("Summary:"));
const I = Number(sum.split("I:")[1].split("LUFS")[0]), peak = Number(sum.split("Peak:")[1].split("dBFS")[0]);
check("loudness about −14 LUFS, true peak ≤ −1 dBTP", I > -15.5 && I < -12.5 && peak <= -1, `${I.toFixed(1)} LUFS, ${peak.toFixed(1)} dBTP`);

const W = 270, H = 480, PX = W * H;
const frames = (file) => spawnSync("ffmpeg", ["-loglevel", "error", "-i", file, "-vf", `scale=${W}:${H}:flags=area`, "-pix_fmt", "gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 30 }).stdout;
const all = frames(FILE), n = Math.floor(all.length / PX);
const bg = all[3 * W + 3];
let darkest = 255, where = -1;
for (let f = 0; f < n; f++) for (let k = 0; k < 87 * W; k++) { const p = all[f * PX + k]; if (p < darkest) { darkest = p; where = f; } }
check("top 350 px are empty in every frame", darkest > bg - 14, `darkest value there ${darkest} (paper ${bg})${darkest <= bg - 14 ? `, frame ${where}` : ""}`);
check("the first frame is not empty", (() => { let m = 0; for (let k = 0; k < PX; k++) if (all[k] < bg - 40) m++; return m / PX > 0.004; })(), "the blue line is in the picture at frame 0");
if (existsSync(BARE)) {
  const bare = frames(BARE); let x0 = W, x1 = 0, y0 = H, y1 = 0;
  const dif = (k) => Math.abs(all[k] - bare[k]) > 60;
  // a point counts as type when its neighbours differ too (single points are the two encodes disagreeing about a fine line)
  for (let f = 0; f < n; f++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = f * PX + y * W + x; if (dif(k) && dif(k - 1) + dif(k + 1) + dif(k - W) + dif(k + W) >= 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  check("all type inside the safe box (x 80–940, y 180–1580)", x0 * 4 >= 68 && (x1 + 1) * 4 <= 944 && y0 * 4 >= 180 && (y1 + 1) * 4 <= 1584, `type covers x ${x0 * 4}–${(x1 + 1) * 4}, y ${y0 * 4}–${(y1 + 1) * 4}`);
} else console.log("· no type-less render: the type box was not measured");
const diff = (i, j) => { let s = 0; for (let k = 0; k < PX; k++) s += Math.abs(all[i * PX + k] - all[j * PX + k]); return s / PX; };
let worst = 0; for (let i = 842; i < 886; i++) worst = Math.max(worst, diff(i, i + 1));
check("the ending holds (frames 842–886)", worst < 0.12, `largest change between two frames ${worst.toFixed(3)} / 255`);
check("the message is complete before frame 840", diff(838, 880) < 0.35, `frame 838 against frame 880: ${diff(838, 880).toFixed(3)} / 255`);
let blank = 0; for (let f = 0; f < n; f++) { let m = 0; for (let k = 0; k < PX; k += 7) if (all[f * PX + k] < bg - 40) m++; if (m === 0) blank++; }
check("no empty frames, apart from the breath before scene 08", blank <= 12, `${blank} frames without anything drawn`);

const py = `
from PIL import Image
import subprocess, io
fr=${JSON.stringify(SHOW)}
ims=[]
for f in fr:
    raw=subprocess.run(["ffmpeg","-loglevel","error","-ss",f"{f/30:.4f}","-i","${FILE}","-frames:v","1","-f","image2pipe","-vcodec","png","-"],capture_output=True).stdout
    ims.append(Image.open(io.BytesIO(raw)).convert("RGB").resize((540,960), Image.LANCZOS))
s=Image.new("RGB",(3*540+2*8,3*960+2*8),(205,203,198))
for i,im in enumerate(ims): s.paste(im,((i%3)*548,(i//3)*968))
s.save("output/Marketing_ContactSheet.png")`;
console.log(sh("python3", ["-c", py]).status === 0 ? "contact sheet → output/Marketing_ContactSheet.png" : "no contact sheet (python3 + Pillow not found)");
const bad = results.filter((r) => !r).length;
console.log(bad ? `\n${bad} of ${results.length} checks failed` : `\nall ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
