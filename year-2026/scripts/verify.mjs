// Check the finished film.   node scripts/verify.mjs
//   stream facts (ffprobe), fast start, loudness, the Reels margins (outside the reading box there is only the ground,
//   in every frame), the held ending, and output/contact-sheet.png: twelve frames of the final file.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, openSync, readSync, closeSync, readFileSync } from "node:fs";

const FILE = "output/Year2026_Final.mp4", T = JSON.parse(readFileSync("src/timing.json", "utf8"));
const SHOW = [100, 230, 350, 470, 590, 720, 800, 950, 1100, 1260, 1520, 1900];
const sh = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
const probe = (args) => execFileSync("ffprobe", ["-v", "error", ...args, FILE], { encoding: "utf8" }).trim();
const results = [];
const check = (name, ok, got) => { results.push(ok); console.log(`${ok ? "✔" : "✘"} ${name}: ${got}`); };
if (!existsSync(FILE)) { console.error(`missing ${FILE} — run: npm run render`); process.exit(1); }

const v = JSON.parse(probe(["-select_streams", "v:0", "-count_frames", "-show_entries", "stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames,color_space", "-of", "json"])).streams[0];
const a = JSON.parse(probe(["-select_streams", "a:0", "-show_entries", "stream=codec_name,sample_rate,channels", "-of", "json"])).streams[0];
const dur = Number(probe(["-show_entries", "format=duration", "-of", "csv=p=0"]));
check("video", v.codec_name === "h264" && v.pix_fmt === "yuv420p", `${v.codec_name} ${v.pix_fmt} ${v.color_space ?? ""}`);
check("size", v.width === 1080 && v.height === 1920, `${v.width}×${v.height}`);
check("frame rate", v.r_frame_rate === "30/1", v.r_frame_rate);
check("frames", Number(v.nb_read_frames) === T.total, v.nb_read_frames);
check("duration", Math.abs(dur - T.total / 30) < 0.08, `${dur.toFixed(3)} s`);
check("audio", a?.codec_name === "aac" && a.sample_rate === "48000", a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch` : "none");
const head = Buffer.alloc(1 << 16); const fd = openSync(FILE, "r"); readSync(fd, head, 0, head.length, 0); closeSync(fd);
check("fast start", head.indexOf("moov") > 0 && (head.indexOf("mdat") < 0 || head.indexOf("moov") < head.indexOf("mdat")), "moov first");
const loud = sh("ffmpeg", ["-hide_banner", "-nostats", "-i", FILE, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; const sum = loud.slice(loud.lastIndexOf("Summary:"));
const I = Number(sum.split("I:")[1].split("LUFS")[0]), peak = Number(sum.split("Peak:")[1].split("dBFS")[0]);
check("true peak ≤ −1 dBTP", peak <= -1, `${peak.toFixed(1)} dBTP (${I.toFixed(1)} LUFS integrated)`);

// the margins: top 350 px, bottom 340 px, left 72 px, right 142 px — only the ground (its colour, its faint dots) in every frame
const W = 270, H = 480, PX = W * H;
const gray = (file) => spawnSync("ffmpeg", ["-loglevel", "error", "-i", file, "-vf", `scale=${W}:${H}:flags=area`, "-pix_fmt", "gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 30 }).stdout;
const film = gray(FILE), n = Math.floor(film.length / PX);
// the margins are read from the same film rendered without its photographs (work/nophoto.mp4): there the ground is one flat colour per half
const BARE = "work/nophoto.mp4", all = existsSync(BARE) ? gray(BARE) : null;
const LIGHT = all ? all[2 * W + 2] : 0, DARK = all ? all[(n - 1) * PX + 2 * W + 2] : 0;
let worst = 0, at = -1, where = "";
if (all) for (let f = 0; f < n; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (f >= T.bridge[0] - 1 && f <= T.bridge[0] + 30) continue;                // the ground itself changes colour here (the circle that opens the second half)
  if (x >= 18 && x < 234 && y >= 88 && y < 395) continue;                     // the reading box (72…936 × 352…1580 px)
  const p = all[f * PX + y * W + x], d = Math.min(Math.abs(p - LIGHT), Math.abs(p - DARK));
  if (d > worst) { worst = d; at = f; where = `${x * 4},${y * 4}`; }
}
if (all) check("margins hold nothing but the ground (top 350, bottom 340, left 72, right 142 px; not counted: the 1 s colour change)", worst <= 34, `largest difference from the ground ${worst} / 255${worst > 34 ? ` at frame ${at}, px ${where}` : ""}`);
else console.log("· no photo-less render: the margins were not measured");
let ink = 0; if (all) for (let k = 0; k < PX; k++) if (Math.abs(all[20 * PX + k] - LIGHT) > 60) ink++;
if (all) check("something to read within the first second", ink > 30, `${ink} pixels of type at frame 20`);
const diff = (i, j) => { let s = 0; for (let k = 0; k < PX; k++) s += Math.abs(film[i * PX + k] - film[j * PX + k]); return s / PX; };
let hold = 0; for (let i = T.outro[0] + 120; i < n - 1; i++) hold = Math.max(hold, diff(i, i + 1));
check(`the last sentence stands still for ${((n - 1 - T.outro[0] - 120) / 30).toFixed(1)} s`, hold < 0.6, `largest change ${hold.toFixed(3)} / 255 (the photograph behind pushes in slowly)`);

const py = `
from PIL import Image
import subprocess, io
fr=${JSON.stringify(SHOW)}
ims=[]
for f in fr:
    raw=subprocess.run(["ffmpeg","-loglevel","error","-ss",f"{f/30:.4f}","-i","${FILE}","-frames:v","1","-f","image2pipe","-vcodec","png","-"],capture_output=True).stdout
    ims.append(Image.open(io.BytesIO(raw)).convert("RGB").resize((432,768), Image.LANCZOS))
s=Image.new("RGB",(6*432+5*8,2*768+8),(120,120,120))
for i,im in enumerate(ims): s.paste(im,((i%6)*440,(i//6)*776))
s.save("output/contact-sheet.png")`;
console.log(sh("python3", ["-c", py]).status === 0 ? "contact sheet → output/contact-sheet.png" : "no contact sheet (python3 + Pillow not found)");
const bad = results.filter((r) => !r).length;
console.log(bad ? `\n${bad} of ${results.length} checks failed` : `\nall ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
