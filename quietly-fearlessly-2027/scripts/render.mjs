// Render 2027_Quietly_Fearlessly_Final.mp4 (H.264 yuv420p + AAC, 1080×1920, 60 fps, MP4 faststart) and 2027_Cover.png.
// The video is rendered muted, then the premixed track (public/audio/track.mp4) is copied in unchanged.
// Extra args go to `remotion render`, e.g.  npm run render -- --concurrency=4
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";

const ENTRY = "src/index.ts";
const OUT = "2027_Quietly_Fearlessly_Final.mp4";
const TMP = "output/.video-muted.mp4";
const TRACK = "public/audio/track.mp4";
const extra = process.argv.slice(2);
const npx = (args) => execFileSync("npx", args, { stdio: "inherit", shell: process.platform === "win32" });

if (!existsSync(TRACK)) {
  console.error(`${TRACK} is missing — run: npm run audio`);
  process.exit(1);
}
mkdirSync("output", { recursive: true });
npx(["remotion", "render", ENTRY, "Film", TMP, "--codec=h264", "--crf=16", "--pixel-format=yuv420p", "--color-space=bt709", "--muted", "--timeout=120000", ...extra]);
npx(["remotion", "ffmpeg", "-loglevel", "error", "-y", "-i", TMP, "-i", TRACK, "-map", "0:v:0", "-map", "1:a:0",
  "-c", "copy", "-movflags", "+faststart", OUT]); // no -shortest: the track is built to the exact length
rmSync(TMP, { force: true });
npx(["remotion", "still", ENTRY, "Cover", "2027_Cover.png", ...extra.filter((a) => a.startsWith("--browser-executable") || a.startsWith("--log"))]);
console.log(`\n✔ ${OUT} · 2027_Cover.png   (check with: npm run verify)`);
