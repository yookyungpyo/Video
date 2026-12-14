// Cut the finished film into previews: one per scene (9) and one of the whole film, 960×540, H.264 + AAC.
//   node scripts/previews.mjs        →  output/previews/SC01.mp4 … SC09.mp4, output/previews/full_preview.mp4
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";

const OUT = "woori_rm_agent_final.mp4";
const cuts = JSON.parse(readFileSync("src/data/timeline.json", "utf8"));
const ff = (args) => execFileSync("npx", ["remotion", "ffmpeg", "-loglevel", "error", "-y", ...args], { stdio: "inherit", shell: process.platform === "win32" });
const enc = ["-vf", "scale=960:540", "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart"];
mkdirSync("output/previews", { recursive: true });
const scenes = [...new Set(cuts.map((c) => c.scene))];
for (const s of scenes) {
  const mine = cuts.filter((c) => c.scene === s), from = mine[0].start_frame, frames = mine.reduce((n, c) => n + c.duration_frames, 0);
  ff(["-ss", (from / 30).toFixed(3), "-i", OUT, "-t", (frames / 30).toFixed(3), ...enc, `output/previews/${s}.mp4`]);
  console.log(`${s}  cuts ${mine[0].cut}–${mine[mine.length - 1].cut}  ${(frames / 30).toFixed(1)} s`);
}
ff(["-i", OUT, ...enc, "output/previews/full_preview.mp4"]);
console.log("full_preview.mp4  222.0 s");
