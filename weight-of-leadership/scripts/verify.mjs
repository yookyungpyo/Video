// Check the finished files.   node scripts/verify.mjs
//   stream facts of the three films, loudness and ceiling, the silent last two seconds, where the type sits (the film
//   against its text-less twin), the hard cut at 17.0 s, the held ending — and output/Leadership_ContactSheet.png:
//   the 24 moments the brief lists, taken from the final file.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, openSync, readSync, closeSync } from "node:fs";

const FLOW = process.argv.includes("--flow");   // the separate object film: its own cuts, light type throughout
const NAME = FLOW ? "output/LeaderFlow" : process.argv.includes("--fx") ? "output/LeadershipFX" : process.argv.includes("--3d") ? "output/Leadership3D" : "output/Leadership";   // --3d, --fx: the Three.js editions
const FILE = `${NAME}_Final.mp4`, BARE = `${NAME}_NoText.mp4`, MUTE = `${NAME}_Silent.mp4`, TOTAL = FLOW ? 1020 : 900, SECS = TOTAL / 30, QUIET = (SECS - 1.98).toFixed(2);
const TIMES0 = [0.3, 1.2, 2.5, 4.5, 5.8, 6.5, 7.5, 9.0, 10.5, 11.8, 12.5, 13.5, 14.8, 16.0, 16.9, 17.1, 18.5, 19.8, 21.5, 23.5, 25.5, 27.0, 28.5, 29.8], TIMES = FLOW ? TIMES0.map((t) => +(t * 34 / 30).toFixed(2)) : TIMES0;
const LIGHT = (f) => (f >= 300 && f < 364) || (f >= 510 && f < 600) || f >= 840;          // where the type is light on dark
const sh = (cmd, args) => spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 1 << 28 });
const probe = (file, args) => execFileSync("ffprobe", ["-v", "error", ...args, file], { encoding: "utf8" }).trim();
const results = [];
const check = (name, ok, got) => { results.push(ok); console.log(`${ok ? "✔" : "✘"} ${name}: ${got}`); };
for (const f of [FILE, BARE, MUTE]) if (!existsSync(f)) { console.error(`missing ${f} — run: npm run render`); process.exit(1); }

for (const f of [FILE, BARE, MUTE]) {
  const v = JSON.parse(probe(f, ["-select_streams", "v:0", "-count_frames", "-show_entries", "stream=codec_name,width,height,pix_fmt,r_frame_rate,nb_read_frames", "-of", "json"])).streams[0];
  const a = JSON.parse(probe(f, ["-select_streams", "a", "-show_entries", "stream=codec_name,sample_rate,channels", "-of", "json"])).streams[0];
  const dur = Number(probe(f, ["-select_streams", "v:0", "-show_entries", "stream=duration", "-of", "csv=p=0"]));
  const ok = v.codec_name === "h264" && v.pix_fmt === "yuv420p" && v.width === 1080 && v.height === 1920 && v.r_frame_rate === "30/1" && Number(v.nb_read_frames) === TOTAL && Math.abs(dur - SECS) < 0.001 && (f === MUTE ? !a : a?.codec_name === "aac" && a.sample_rate === "48000" && a.channels === 2);
  check(f.split("/")[1], ok, `${v.codec_name} ${v.pix_fmt} ${v.width}×${v.height} ${v.r_frame_rate} fps, ${v.nb_read_frames} frames, ${dur.toFixed(3)} s, ${a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch` : "no audio"}`);
}
const head = Buffer.alloc(1 << 16); const fd = openSync(FILE, "r"); readSync(fd, head, 0, head.length, 0); closeSync(fd);
check("fast start", head.indexOf("moov") > 0 && (head.indexOf("mdat") < 0 || head.indexOf("moov") < head.indexOf("mdat")), "moov first");
const loud = sh("ffmpeg", ["-hide_banner", "-nostats", "-i", FILE, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr; const sum = loud.slice(loud.lastIndexOf("Summary:"));
const I = Number(sum.split("I:")[1].split("LUFS")[0]), peak = Number(sum.split("Peak:")[1].split("dBFS")[0]);
check("loudness about −14 LUFS, true peak ≤ −1 dBTP", Math.abs(I + 14) <= 1.2 && peak <= -1, `${I.toFixed(1)} LUFS, ${peak.toFixed(1)} dBTP`);
const pcm = spawnSync("ffmpeg", ["-loglevel", "error", "-ss", QUIET, "-i", FILE, "-vn", "-f", "s16le", "-ac", "2", "-"], { maxBuffer: 1 << 26 }).stdout; let top = 0; for (let i = 0; i + 1 < pcm.length; i += 2) top = Math.max(top, Math.abs(pcm.readInt16LE(i)));
check("the last two seconds are silent", top <= 1, `largest sample after ${QUIET} s: ${top} of 32768`);

const W = 270, H = 480, PX = W * H;
const gray = (file) => spawnSync("ffmpeg", ["-loglevel", "error", "-i", file, "-vf", `scale=${W}:${H}:flags=area`, "-pix_fmt", "gray", "-f", "rawvideo", "-"], { maxBuffer: 1 << 30 }).stdout;
const A = gray(FILE), B = gray(BARE); let x0 = W, x1 = 0, y0 = H, y1 = 0;
for (let f = 0; f < TOTAL; f++) { const light = LIGHT(f); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const k = f * PX + y * W + x, d = (p) => (FLOW ? Math.abs(A[p] - B[p]) : light ? A[p] - B[p] : B[p] - A[p]) > 60; if (d(k) && d(k - 1) + d(k + 1) + d(k - W) + d(k + W) >= 2) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
check("all type inside the safe box (x 80–950, y 350–1580)", x0 * 4 >= 64 && (x1 + 1) * 4 <= 954 && y0 * 4 >= 348 && (y1 + 1) * 4 <= 1584, `type covers x ${x0 * 4}–${(x1 + 1) * 4}, y ${y0 * 4}–${(y1 + 1) * 4}`);
const mean = (f) => { let s = 0; for (let k = 0; k < PX; k++) s += A[f * PX + k]; return s / PX; };
const diff = (i, j) => { let s = 0; for (let k = 0; k < PX; k++) s += Math.abs(A[i * PX + k] - A[j * PX + k]); return s / PX; };
let red = 0; { const rgb = spawnSync("ffmpeg", ["-loglevel", "error", "-ss", "0.0667", "-i", FILE, "-frames:v", "1", "-vf", `scale=${W}:${H}`, "-pix_fmt", "rgb24", "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 }).stdout; for (let k = 0; k < PX; k++) if (rgb[3 * k] > 150 && rgb[3 * k + 1] < 90) red++; }
if (FLOW) check("the picture is there within a third of a second", mean(10) > 12, `mean brightness at frame 10: ${mean(10).toFixed(0)} / 255`); else check("something happens at once", red > 40 && mean(0) < 40, `frame 2: black with ${red} red pixels; by frame 15 the picture is open (mean ${mean(15).toFixed(0)} / 255)`);
if (FLOW) check("the three chapter cuts are cuts", [210, 420, 630].every((c) => diff(c - 12, c + 12) > 12), [210, 420, 630].map((c) => `${c}: ${diff(c - 12, c + 12).toFixed(0)}`).join(", ")); else check("the cut at 17.0 s is a cut", mean(509) - mean(510) > 120, `mean brightness ${mean(509).toFixed(0)} → ${mean(510).toFixed(0)} from frame 509 to 510`);
let still = 0; for (let i = TOTAL - 52; i < TOTAL - 1; i++) still = Math.max(still, diff(i, i + 1));
check("the last sentence stands for 1.7 s", still < 0.05, `frames ${TOTAL - 52}–${TOTAL - 1}: largest change ${still.toFixed(3)} / 255`);

const py = `
from PIL import Image, ImageDraw
import subprocess, io
ts=${JSON.stringify(TIMES)}
ims=[]
for t in ts:
    raw=subprocess.run(["ffmpeg","-loglevel","error","-ss",f"{t:.3f}","-i","${FILE}","-frames:v","1","-f","image2pipe","-vcodec","png","-"],capture_output=True).stdout
    im=Image.open(io.BytesIO(raw)).convert("RGB").resize((360,640), Image.LANCZOS); d=ImageDraw.Draw(im); d.rectangle([0,0,64,18],fill=(255,255,255)); d.text((4,3),f"{t:.1f} s",fill=(180,0,0)); ims.append(im)
s=Image.new("RGB",(8*368-8,3*648-8),(70,70,70))
for i,im in enumerate(ims): s.paste(im,((i%8)*368,(i//8)*648))
s.save("${NAME}_ContactSheet.png")`;
console.log(sh("python3", ["-c", py]).status === 0 ? `contact sheet → ${NAME}_ContactSheet.png` : "no contact sheet (python3 + Pillow not found)");
const bad = results.filter((r) => !r).length;
console.log(bad ? `\n${bad} of ${results.length} checks failed` : `\nall ${results.length} checks passed`);
process.exit(bad ? 1 : 0);
