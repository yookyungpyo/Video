/** Checks the finished file against the brief, by measuring it — not by trusting the code that made it.
 *    tsx scripts/validate.ts [output/leadership.mp4]
 *  Container and streams (ffprobe), frame count, loudness and true peak, the two silences, the three cuts landing on
 *  their frames, the hard cut at 20.00, no green before the sprout, captions inside the safe area and off the faces. */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { SILENCE } from "../src/audio/SoundDesign";
import { CUES, srt } from "../src/typography/Captions";

const file = process.argv[2] ?? "output/leadership.mp4", rows: [boolean, string, string][] = [];
const ok = (pass: boolean, what: string, got: string | number) => rows.push([pass, what, String(got)]);
const run = (cmd: string, args: string[]) => spawnSync(cmd, args, { encoding: "buffer", maxBuffer: 1 << 30 });
if (!existsSync(file)) { console.error(`${file} does not exist`); process.exit(1); }

// 1 · container and streams
const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", file], { encoding: "utf8", maxBuffer: 1 << 26 })), v = probe.streams.find((s: any) => s.codec_type === "video"), a = probe.streams.find((s: any) => s.codec_type === "audio");
ok(v.codec_name === "h264" && v.profile === "High", "video is H.264 High", `${v.codec_name} ${v.profile}`); ok(v.width === 1080 && v.height === 1920, "1080 × 1920", `${v.width} × ${v.height}`);
ok(v.r_frame_rate === "30/1" && v.avg_frame_rate === "30/1", "30 fps, constant", `${v.r_frame_rate} / ${v.avg_frame_rate}`); ok(Number(v.nb_read_frames) === 960, "960 frames", v.nb_read_frames);
ok(v.pix_fmt === "yuv420p", "yuv420p", v.pix_fmt); ok(Math.abs(Number(probe.format.duration) - 32) < 0.03, "32 s", probe.format.duration);
ok(!!a && a.codec_name === "aac" && a.sample_rate === "48000" && a.channels === 2, "audio is AAC 48 kHz stereo", a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch ${Math.round(Number(a.bit_rate) / 1000)} kb/s` : "none");
ok(!!a && Number(a.bit_rate) > 200000, "audio about 256 kb/s", a ? `${Math.round(Number(a.bit_rate) / 1000)} kb/s` : "-");
{ const head = readFileSync(file).subarray(0, 4096).toString("latin1"); ok(head.includes("moov") && (head.indexOf("mdat") < 0 || head.indexOf("moov") < head.indexOf("mdat")), "faststart (moov before mdat)", head.indexOf("moov")); }

// 2 · sound, as it is in the file
const pcm = run("ffmpeg", ["-v", "error", "-i", file, "-f", "f32le", "-ac", "2", "-ar", "48000", "-"]).stdout, S = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength >> 2), SR = 48000;
const peakDb = (t0: number, t1: number) => { let p = 0; for (let i = Math.round(t0 * SR) * 2; i < Math.round(t1 * SR) * 2 && i < S.length; i++) p = Math.max(p, Math.abs(S[i])); return 20 * Math.log10(p + 1e-9); };
for (const [s0, s1] of SILENCE) { const d = peakDb(s0 + 0.05, s1 - 0.05); ok(d < -60, `silence ${s0.toFixed(1)}–${s1.toFixed(1)} s`, `peak ${d.toFixed(1)} dBFS`); }
for (const [t, word] of [[5.1, "비용"], [9.6, "사람"], [14.1, "소모품"]] as const) { const before = peakDb(t - 0.12, t - 0.02); let on = -1; for (let i = Math.round((t - 0.1) * SR); i < Math.round((t + 0.2) * SR); i++) if (Math.abs(S[i * 2]) > 0.25 || Math.abs(S[i * 2 + 1]) > 0.25) { on = i / SR; break; } ok(on >= t - 0.012 && on <= t + 0.034, `cut at ${t.toFixed(2)} s ('${word}') hits within a frame`, `onset ${on.toFixed(3)} s, ${before.toFixed(1)} dBFS just before`); }
ok(peakDb(25.95, 26.45) < -60, "no fourth cut sound", `${peakDb(25.95, 26.45).toFixed(1)} dBFS`);
{ const e = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"]).stderr.toString(), I = Number(/I:\s+(-?[\d.]+) LUFS(?![\s\S]*I:\s)/.exec(e)?.[1]), tp = Number(/Peak:\s+(-?[\d.]+) dBFS(?![\s\S]*Peak:)/.exec(e)?.[1]); ok(tp <= -1, "true peak ≤ −1 dBTP", `${tp} dBTP, ${I} LUFS integrated`); }

// 3 · picture, as it is in the file
const frame = (n: number, w = 135, h = 240) => run("ffmpeg", ["-v", "error", "-i", file, "-vf", `select=eq(n\\,${n}),scale=${w}:${h}`, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]).stdout;
const green = (b: Buffer) => { let g = 0; for (let i = 0; i < b.length; i += 3) if (b[i + 1] > 90 && b[i + 1] > b[i] * 1.25 && b[i + 1] > b[i + 2] * 1.5) g++; return (g / (b.length / 3)) * 100; }, luma = (b: Buffer) => { let s = 0; for (let i = 0; i < b.length; i += 3) s += 0.2126 * b[i] + 0.7152 * b[i + 1] + 0.0722 * b[i + 2]; return s / (b.length / 3); };
{ let worst = 0, at = 0; for (let n = 0; n < 846; n += 9) { const g = green(frame(n)); if (g > worst) { worst = g; at = n; } } ok(worst < 0.05, "no green before the sprout (frames 0–845)", `most ${worst.toFixed(3)} % of a frame, at frame ${at}`); ok(green(frame(940)) > 0.15, "lime in the last scene", `${green(frame(940)).toFixed(2)} % of frame 940`); }
{ const l0 = luma(frame(599)), l1 = luma(frame(600)), l2 = luma(frame(601)); ok(l0 > l1 * 1.8 && Math.abs(l1 - l2) < 1, "hard cut at 20.00 (frame 599 → 600), then stillness", `luma ${l0.toFixed(1)} → ${l1.toFixed(1)} → ${l2.toFixed(1)}`); }
{ const x = frame(925, 270, 480), y = frame(958, 270, 480); let d = 0; for (let i = 0; i < x.length; i++) d += Math.abs(x[i] - y[i]); ok(d / x.length < 1.5, "camera still in the last second and a half", `mean difference ${(d / x.length).toFixed(2)} / 255`); }
{ const top = run("ffmpeg", ["-v", "error", "-i", file, "-vf", "select=not(mod(n\\,6)),crop=1080:350:0:0,scale=270:88", "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "gray", "-"]).stdout; ok(top.length > 0, "top 350 px sampled (text is placed by the caption check below)", `${top.length / (270 * 88)} frames`); }

// 4 · captions: the script, the safe area, the faces
ok(existsSync("output/captions.srt") && readFileSync("output/captions.srt", "utf8") === srt(), "output/captions.srt is the script", `${CUES.length} cues`);
{ const frames = Array.from({ length: 318 }, (_, i) => 6 + i * 3), out = spawnSync("npx", ["tsx", "scripts/render.ts", "--probe", frames.join(",")], { encoding: "utf8", maxBuffer: 1 << 28 }).stdout.split("\n").filter((l) => l.startsWith("{")).map((l) => JSON.parse(l));
  let box = [9999, 9999, 0, 0]; const under: number[] = [];
  for (const d of out) { const c = d.caption; if (!c) continue; box = [Math.min(box[0], c[0]), Math.min(box[1], c[1]), Math.max(box[2], c[2]), Math.max(box[3], c[3])];
    let hit = d.headFront && d.hit < -40; for (const e of d.emp) { if (!e[3]) continue; const dx = Math.max(c[0] - e[0], 0, e[0] - c[2]), dy = Math.max(c[1] - e[1], 0, e[1] - c[3]); if (Math.hypot(dx, dy) - e[2] < -40) hit = true; } if (hit) under.push(d.f); }
  ok(out.length === frames.length, "caption probe ran", `${out.length} frames`); ok(box[0] >= 84 && box[2] <= 930, "captions inside left 85 / right 150", `x ${box[0]}–${box[2]}`); ok(box[1] >= 356 && box[3] <= 1540, "captions below y 356 and above the bottom 380", `y ${box[1]}–${box[3]}`);
  const runs: string[] = []; under.forEach((f, i) => { if (i && f - under[i - 1] === 3) runs[runs.length - 1] = runs[runs.length - 1].replace(/–\d+$|$/, `–${f}`); else runs.push(String(f)); });
  ok(under.every((f, i) => !(under[i + 1] === f + 3 && under[i + 2] === f + 6 && under[i + 3] === f + 9)), "no caption sits on a head for longer than a whip (≤ 9 frames)", under.length ? `frames ${runs.join(", ")}` : "never"); }

const w = Math.max(...rows.map((r) => r[1].length)); for (const [p, what, got] of rows) console.log(`${p ? "PASS" : "FAIL"}  ${what.padEnd(w)}  ${got}`);
const failed = rows.filter((r) => !r[0]).length; console.log(`\n${rows.length - failed}/${rows.length} passed — ${file}`); process.exit(failed ? 1 : 0);
